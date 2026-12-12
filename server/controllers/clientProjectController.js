const mongoose = require('mongoose');
const Project = require('../models/Project.js');
const ProjectAccess = require('../models/ProjectAccess.js');
const Milestone = require('../models/Milestone.js');
const Deliverable = require('../models/Deliverable.js');
const Activity = require('../models/Activity.js');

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

    return res.status(200).json({
      count: deliverables.length,
      deliverables,
    });
  } catch (error) {
    console.error('Get client deliverables error:', error);

    return res.status(500).json({
      message: 'Could not load project deliverables.',
    });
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
      .select('type message actorId createdAt')
      .populate({
        path: 'actorId',
        select: 'name',
      })
      .sort({ createdAt: -1 })
      .limit(100);

    const visibleActivities = activities.map((activity) => ({
      type: activity.type,
      message: activity.message,
      actor: activity.actorId?.name || 'Workspace member',
      createdAt: activity.createdAt,
    }));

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
  getClientProjectActivities,
};
