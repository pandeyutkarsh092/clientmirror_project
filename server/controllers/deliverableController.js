const mongoose = require('mongoose');
const Project = require('../models/Project.js');
const Deliverable = require('../models/Deliverable.js');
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

async function getDeliverables(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  const deliverables = await Deliverable.find({
    projectId: project._id,
  }).sort({ createdAt: -1 });

  return res.json({ deliverables });
}

async function createDeliverable(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  const { title, description, fileUrl } = req.body ?? {};

  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({
      message: 'Deliverable title is required.',
    });
  }

  const deliverable = await Deliverable.create({
    projectId: project._id,
    title: title.trim(),
    description,
    fileUrl,
    uploadedBy: req.user._id,
  });

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type: 'DELIVERABLE_CREATED',
    message: `Added deliverable "${deliverable.title}"`,
  });

  return res.status(201).json({
    message: 'Deliverable created successfully.',
    deliverable,
  });
}

async function updateDeliverable(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  if (!mongoose.isValidObjectId(req.params.deliverableId)) {
    return res.status(404).json({ message: 'Deliverable not found.' });
  }

  const deliverable = await Deliverable.findOne({
    _id: req.params.deliverableId,
    projectId: project._id,
  });

  if (!deliverable) {
    return res.status(404).json({ message: 'Deliverable not found.' });
  }

  const body = req.body ?? {};
  const allowedFields = ['title', 'description', 'fileUrl'];

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      deliverable[field] = body[field];
    }
  }

  if (typeof deliverable.title !== 'string' || !deliverable.title.trim()) {
    return res.status(400).json({
      message: 'Deliverable title is required.',
    });
  }

  deliverable.title = deliverable.title.trim();
  await deliverable.save();

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type: 'DELIVERABLE_UPDATED',
    message: `Updated deliverable "${deliverable.title}"`,
  });

  return res.json({
    message: 'Deliverable updated successfully.',
    deliverable,
  });
}

async function reviewDeliverable(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  if (!mongoose.isValidObjectId(req.params.deliverableId)) {
    return res.status(404).json({ message: 'Deliverable not found.' });
  }

  const { status, feedback } = req.body ?? {};
  const allowedStatuses = [
    'Pending Review',
    'Approved',
    'Changes Requested',
  ];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid review status.' });
  }

  const deliverable = await Deliverable.findOne({
    _id: req.params.deliverableId,
    projectId: project._id,
  });

  if (!deliverable) {
    return res.status(404).json({ message: 'Deliverable not found.' });
  }

  deliverable.status = status;
  deliverable.feedback = feedback || '';

  await deliverable.save();

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type: 'DELIVERABLE_REVIEWED',
    message: `Updated review status for "${deliverable.title}" to ${deliverable.status}`,
  });

  return res.json({
    message: 'Review updated successfully.',
    deliverable,
  });
}

async function deleteDeliverable(req, res) {
  const project = await findOwnedProject(req.params.projectId, req.user._id);

  if (!project) {
    return res.status(404).json({ message: 'Project not found.' });
  }

  if (!mongoose.isValidObjectId(req.params.deliverableId)) {
    return res.status(404).json({ message: 'Deliverable not found.' });
  }

  const deliverable = await Deliverable.findOneAndDelete({
    _id: req.params.deliverableId,
    projectId: project._id,
  });

  if (!deliverable) {
    return res.status(404).json({ message: 'Deliverable not found.' });
  }

  const deliverableTitle = deliverable.title;

  await logActivity({
    projectId: project._id,
    actorId: req.user._id,
    type: 'DELIVERABLE_DELETED',
    message: `Deleted deliverable "${deliverableTitle}"`,
  });

  return res.json({ message: 'Deliverable deleted successfully.' });
}

module.exports = {
  getDeliverables,
  createDeliverable,
  updateDeliverable,
  reviewDeliverable,
  deleteDeliverable,
};
