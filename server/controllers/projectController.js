const mongoose = require('mongoose');
const Project = require('../models/Project.js');
const ProjectAccess = require('../models/ProjectAccess.js');
const logActivity = require('../utils/logActivity.js');

async function getProjects(req, res) {
  const projects = await Project.find({
    ownerId: req.user._id,
  }).sort({ updatedAt: -1 });

  return res.json({ projects });
}

async function createProject(req, res) {
  const {
    title,
    description,
    clientName,
    clientEmail,
    dueDate,
  } = req.body ?? {};

  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ message: 'Project title is required.' });
  }

  const project = await Project.create({
    ownerId: req.user._id,
    title: title.trim(),
    description,
    clientName,
    clientEmail,
    dueDate: dueDate || null,
  });

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type: 'PROJECT_CREATED',
    message: `Created project "${project.title}"`,
  });

  return res.status(201).json({
    message: 'Project created successfully.',
    project,
  });
}

async function updateProject(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  const project = await Project.findOne({
    _id: req.params.id,
    ownerId: req.user._id,
  });

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  const body = req.body ?? {};
  const allowedFields = [
    'title',
    'description',
    'clientName',
    'clientEmail',
    'status',
    'startDate',
    'dueDate',
  ];

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      project[field] = body[field];
    }
  }

  if (typeof project.title !== 'string' || !project.title.trim()) {
    return res.status(400).json({ message: 'Project title is required.' });
  }

  project.title = project.title.trim();
  await project.save();

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type: 'PROJECT_UPDATED',
    message: `Updated project "${project.title}"`,
  });

  return res.json({
    message: 'Project updated successfully.',
    project,
  });
}

async function deleteProject(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  const project = await Project.findOneAndDelete({
    _id: req.params.id,
    ownerId: req.user._id,
  });

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  return res.json({ message: 'Project deleted successfully.' });
}

async function revokeProjectAccess(req, res) {
  try {
    const { projectId, accessId } = req.params;

    if (
      !mongoose.isValidObjectId(projectId) ||
      !mongoose.isValidObjectId(accessId)
    ) {
      return res.status(404).json({
        message: 'Project access not found.',
      });
    }

    const project = await Project.findOne({
      _id: projectId,
      ownerId: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        message: 'Project not found.',
      });
    }

    const revokedAccess = await ProjectAccess.findOneAndUpdate(
      {
        _id: accessId,
        projectId,
        status: 'Active',
      },
      {
        $set: {
          status: 'Revoked',
        },
      },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!revokedAccess) {
      return res.status(404).json({
        message: 'Project access not found or already revoked.',
      });
    }

    return res.status(200).json({
      message: 'Project access revoked successfully.',
    });
  } catch (error) {
    console.error('Revoke project access error:', error);

    return res.status(500).json({
      message: 'Could not revoke project access.',
    });
  }
}

module.exports = {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  revokeProjectAccess,
};
