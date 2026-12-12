const mongoose = require('mongoose');
const dns = require('node:dns');
const http = require('node:http');
const https = require('node:https');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const ipaddr = require('ipaddr.js');
const Project = require('../models/Project.js');
const ProjectAccess = require('../models/ProjectAccess.js');
const Milestone = require('../models/Milestone.js');
const Deliverable = require('../models/Deliverable.js');
const Activity = require('../models/Activity.js');

function getAllowedDeliverableFileHosts() {
  const configuredHosts = process.env.ALLOWED_DELIVERABLE_FILE_HOSTS;

  if (!configuredHosts) return null;

  return new Set(
    configuredHosts
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean)
  );
}

function parseAllowedDeliverableFileUrl(fileUrl) {
  try {
    const url = new URL(fileUrl);

    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url;
  } catch {
    return null;
  }
}

function isPublicIp(address) {
  try {
    let parsed = ipaddr.parse(address);

    if (
      parsed.kind() === 'ipv6' &&
      parsed.isIPv4MappedAddress()
    ) {
      parsed = parsed.toIPv4Address();
    }

    return parsed.range() === 'unicast';
  } catch {
    return false;
  }
}

function allowPrivateDeliverableFileHosts() {
  return process.env.ALLOW_PRIVATE_DELIVERABLE_FILE_HOSTS === 'true';
}

async function resolvePublicAddresses(hostname) {
  const addresses = await dns.promises.lookup(hostname, {
    all: true,
    verbatim: true,
  });

  const publicAddresses = addresses.filter((address) =>
    isPublicIp(address.address)
  );

  if (
    !allowPrivateDeliverableFileHosts() &&
    publicAddresses.length !== addresses.length
  ) {
    throw new Error('Private or internal destination address.');
  }

  const resolvedAddresses =
    allowPrivateDeliverableFileHosts() ? addresses : publicAddresses;

  if (!resolvedAddresses.length) {
    throw new Error('No resolvable destination address.');
  }

  return resolvedAddresses;
}

function createPinnedLookup(resolvedAddresses) {
  return (hostname, options, callback) => {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }

    const addresses = resolvedAddresses.map((address) => ({
      address: address.address,
      family: address.family,
    }));

    if (options?.all) {
      callback(null, addresses);
      return;
    }

    callback(null, addresses[0].address, addresses[0].family);
  };
}

function getMaxDeliverableFileBytes() {
  const configured = Number(
    process.env.MAX_DELIVERABLE_FILE_BYTES || 50 * 1024 * 1024
  );

  return Number.isInteger(configured) && configured > 0
    ? configured
    : 50 * 1024 * 1024;
}

function createFileSizeLimiter(maxBytes) {
  let bytes = 0;

  return new Transform({
    transform(chunk, encoding, callback) {
      bytes += chunk.length;

      if (bytes > maxBytes) {
        callback(new Error('Deliverable file exceeds size limit.'));
        return;
      }

      callback(null, chunk);
    },
  });
}

async function fetchDeliverableFile(fileUrl) {
  const resolvedAddresses = await resolvePublicAddresses(fileUrl.hostname);
  const lookup = createPinnedLookup(resolvedAddresses);
  const transport = fileUrl.protocol === 'https:' ? https : http;
  const agent = new transport.Agent({
    keepAlive: false,
    lookup,
  });

  return new Promise((resolve, reject) => {
    const request = transport.request(
      fileUrl,
      {
        method: 'GET',
        agent,
        servername:
          fileUrl.protocol === 'https:' ? fileUrl.hostname : undefined,
      },
      (response) => {
        resolve({ request, response });
      }
    );

    request.setTimeout(15000, () => {
      request.destroy(new Error('Deliverable file request timed out.'));
    });
    request.once('error', reject);
    request.end();
  });
}

async function getClientProjects(req, res) {
  try {
    const accesses = await ProjectAccess.find({
      email: req.client.email,
      status: 'Active',
      acceptedAt: { $ne: null },
    })
      .populate({
        path: 'projectId',
        select: 'title description clientName status startDate dueDate',
      })
      .sort({ updatedAt: -1 });

    const projects = accesses
      .filter((access) => access.projectId)
      .map((access) => ({
        accessId: access._id,
        project: access.projectId,
      }));

    return res.status(200).json({
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error('Get client projects error:', error);

    return res.status(500).json({
      message: 'Could not load client projects.',
    });
  }
}

async function getClientProjectDetails(req, res) {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      });
    }

    const access = await ProjectAccess.findOne({
      projectId,
      email: req.client.email,
      status: 'Active',
      acceptedAt: { $ne: null },
    });

    if (!access) {
      return res.status(404).json({
        message: 'Project not found.',
      });
    }

    const project = await Project.findById(projectId).select(
      'title description clientName status startDate dueDate createdAt updatedAt'
    );

    if (!project) {
      return res.status(404).json({
        message: 'Project not found.',
      });
    }

    return res.status(200).json({
      project: {
        id: project._id,
        title: project.title,
        description: project.description,
        clientName: project.clientName,
        status: project.status,
        startDate: project.startDate,
        dueDate: project.dueDate,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
      },
    });
  } catch (error) {
    console.error('Get client project details error:', error);

    return res.status(500).json({
      message: 'Could not load project details.',
    });
  }
}

async function getClientProjectMilestones(req, res) {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      });
    }

    const access = await ProjectAccess.findOne({
      projectId,
      email: req.client.email,
      status: 'Active',
      acceptedAt: { $ne: null },
    });

    if (!access) {
      return res.status(404).json({
        message: 'Project not found.',
      });
    }

    const milestones = await Milestone.find({
      projectId,
    })
      .select('title description dueDate status order createdAt updatedAt')
      .sort({ order: 1, createdAt: 1 });

    return res.status(200).json({
      count: milestones.length,
      milestones,
    });
  } catch (error) {
    console.error('Get client milestones error:', error);

    return res.status(500).json({
      message: 'Could not load project milestones.',
    });
  }
}

async function getClientProjectDeliverables(req, res) {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      });
    }

    const access = await ProjectAccess.findOne({
      projectId,
      email: req.client.email,
      status: 'Active',
      acceptedAt: { $ne: null },
    });

    if (!access) {
      return res.status(404).json({
        message: 'Project not found.',
      });
    }

    const deliverables = await Deliverable.find({
      projectId,
    })
      .select(
        'title description fileUrl version status feedback createdAt updatedAt'
      )
      .sort({ createdAt: -1 });

    const visibleDeliverables = deliverables.map((deliverable) => {
      const visibleDeliverable = deliverable.toObject();
      const hasFile = Boolean(visibleDeliverable.fileUrl);

      delete visibleDeliverable.fileUrl;
      visibleDeliverable.fileAvailable = hasFile;

      return visibleDeliverable;
    });

    return res.status(200).json({
      count: visibleDeliverables.length,
      deliverables: visibleDeliverables,
    });
  } catch (error) {
    console.error('Get client deliverables error:', error);

    return res.status(500).json({
      message: 'Could not load project deliverables.',
    });
  }
}

async function getClientDeliverableFile(req, res) {
  try {
    const { projectId, deliverableId } = req.params;

    if (
      !mongoose.isValidObjectId(projectId) ||
      !mongoose.isValidObjectId(deliverableId)
    ) {
      return res.status(400).json({
        message: 'Invalid project or deliverable ID.',
      });
    }

    const access = await ProjectAccess.findOne({
      projectId,
      email: req.client.email,
      status: 'Active',
      acceptedAt: { $ne: null },
    });

    if (!access) {
      return res.status(404).json({
        message: 'Project not found.',
      });
    }

    const deliverable = await Deliverable.findOne({
      _id: deliverableId,
      projectId,
    }).select('fileUrl');

    if (!deliverable?.fileUrl) {
      return res.status(404).json({
        message: 'Deliverable file not found.',
      });
    }

    const allowedHosts = getAllowedDeliverableFileHosts();

    if (!allowedHosts) {
      return res.status(503).json({
        message: 'Deliverable file delivery is not configured.',
      });
    }

    const fileUrl = parseAllowedDeliverableFileUrl(deliverable.fileUrl);

    if (!fileUrl) {
      return res.status(400).json({
        message: 'Deliverable file URL is invalid.',
      });
    }

    if (!allowedHosts.has(fileUrl.hostname.toLowerCase())) {
      return res.status(403).json({
        message: 'Deliverable file host is not allowed.',
      });
    }

    let upstream;

    try {
      upstream = await fetchDeliverableFile(fileUrl);
    } catch (error) {
      if (error.message === 'Deliverable file request timed out.') {
        return res.status(504).json({
          message: 'Deliverable file request timed out.',
        });
      }

      if (
        error.message === 'Private or internal destination address.' ||
        error.message === 'No resolvable destination address.'
      ) {
        return res.status(403).json({
          message: 'Deliverable file host is not allowed.',
        });
      }

      throw error;
    }

    const { response: upstreamResponse } = upstream;

    if (
      upstreamResponse.statusCode >= 300 &&
      upstreamResponse.statusCode < 400
    ) {
      upstreamResponse.resume();
      return res.status(502).json({
        message: 'Could not retrieve deliverable file.',
      });
    }

    if (
      upstreamResponse.statusCode < 200 ||
      upstreamResponse.statusCode >= 300
    ) {
      upstreamResponse.resume();
      return res.status(502).json({
        message: 'Could not retrieve deliverable file.',
      });
    }

    const maxBytes = getMaxDeliverableFileBytes();
    const contentLength = Number(
      upstreamResponse.headers['content-length']
    );

    if (
      Number.isFinite(contentLength) &&
      contentLength > maxBytes
    ) {
      upstreamResponse.resume();
      return res.status(413).json({
        message: 'Deliverable file exceeds size limit.',
      });
    }

    res.set({
      'Cache-Control': 'private, no-store',
      'Content-Disposition': 'attachment',
      'Content-Type': 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });

    upstreamResponse.setTimeout(15000, () => {
      upstreamResponse.destroy(
        new Error('Deliverable file stream timed out.')
      );
    });

    await pipeline(
      upstreamResponse,
      createFileSizeLimiter(maxBytes),
      res
    );
  } catch (error) {
    console.error('Get client deliverable file error:', error);

    if (!res.headersSent) {
      return res.status(502).json({
        message: 'Could not retrieve deliverable file.',
      });
    }

    return res.destroy(error);
  }
}

async function getClientProjectActivities(req, res) {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      });
    }

    const access = await ProjectAccess.findOne({
      projectId,
      email: req.client.email,
      status: 'Active',
      acceptedAt: { $ne: null },
    });

    if (!access) {
      return res.status(404).json({
        message: 'Project not found.',
      });
    }

    const activities = await Activity.find({ projectId })
      .select(
        'type message actorId clientActorId actorType createdAt'
      )
      .populate([
        {
          path: 'actorId',
          select: 'name',
        },
        {
          path: 'clientActorId',
          select: 'name',
        },
      ])
      .sort({ createdAt: -1 })
      .limit(100);

    const visibleActivities = activities.map((activity) => {
      const actor =
        activity.actorType === 'Client'
          ? activity.clientActorId?.name
          : activity.actorId?.name;

      return {
        type: activity.type,
        message: activity.message,
        actor: actor || 'Workspace member',
        createdAt: activity.createdAt,
      };
    });

    return res.status(200).json({
      count: visibleActivities.length,
      activities: visibleActivities,
    });
  } catch (error) {
    console.error('Get client activities error:', error);

    return res.status(500).json({
      message: 'Could not load project activity.',
    });
  }
}

module.exports = {
  getClientProjects,
  getClientProjectDetails,
  getClientProjectMilestones,
  getClientProjectDeliverables,
  getClientDeliverableFile,
  getClientProjectActivities,
};
