const mongoose = require('mongoose');
const Project = require('../models/Project.js');
const Milestone = require('../models/Milestone.js');
const logActivity = require('../utils/logActivity.js');

async function findOwnedProject(projectId, userId) {
  if (!mongoose.isValidObjectId(projectId)) {
    return null;
  }

  return Project.findOne({
    _id: projectId,
    ownerId: userId,
  });
}

async function getMilestones(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  const milestones = await Milestone.find({
    projectId: project._id,
  }).sort({ order: 1, createdAt: 1 });

  return res.json({ milestones });
}

async function createMilestone(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  const { title, description, dueDate } = req.body ?? {};

  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({
      message: 'Milestone title is required.',
    });
  }

  const lastMilestone = await Milestone.findOne({
    projectId: project._id,
  }).sort({ order: -1 });

  const milestone = await Milestone.create({
    projectId: project._id,
    title: title.trim(),
    description,
    dueDate: dueDate || null,
    order: lastMilestone ? lastMilestone.order + 1 : 0,
  });

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type: 'MILESTONE_CREATED',
    message: `Added milestone "${milestone.title}"`,
  });

  return res.status(201).json({
    message: 'Milestone created successfully.',
    milestone,
  });
}

async function updateMilestone(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  if (!mongoose.isValidObjectId(req.params.milestoneId)) {
    return res.status(404).json({ message: 'Milestone not found.' });
  }

  const milestone = await Milestone.findOne({
    _id: req.params.milestoneId,
    projectId: project._id,
  });

  if (!milestone) {
    return res.status(404).json({ message: 'Milestone not found.' });
  }

  const body = req.body ?? {};
  const allowedFields = [
    'title',
    'description',
    'dueDate',
    'status',
    'order',
  ];

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      milestone[field] = body[field];
    }
  }

  if (typeof milestone.title !== 'string' || !milestone.title.trim()) {
    return res.status(400).json({
      message: 'Milestone title is required.',
    });
  }

  milestone.title = milestone.title.trim();
  await milestone.save();

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type:
      milestone.status === 'Completed'
        ? 'MILESTONE_COMPLETED'
        : 'MILESTONE_UPDATED',
    message:
      milestone.status === 'Completed'
        ? `Completed milestone "${milestone.title}"`
        : `Updated milestone "${milestone.title}"`,
  });

  return res.json({
    message: 'Milestone updated successfully.',
    milestone,
  });
}

async function deleteMilestone(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  if (!mongoose.isValidObjectId(req.params.milestoneId)) {
    return res.status(404).json({ message: 'Milestone not found.' });
  }

  const milestone = await Milestone.findOneAndDelete({
    _id: req.params.milestoneId,
    projectId: project._id,
  });

  if (!milestone) {
    return res.status(404).json({ message: 'Milestone not found.' });
  }

  const milestoneTitle = milestone.title;

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type: 'MILESTONE_DELETED',
    message: `Deleted milestone "${milestoneTitle}"`,
  });

  return res.json({ message: 'Milestone deleted successfully.' });
}

module.exports = {
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
};
