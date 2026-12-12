const mongoose = require('mongoose');
const Project = require('../models/Project.js');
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

module.exports = {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
};
