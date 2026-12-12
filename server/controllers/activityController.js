const mongoose = require('mongoose');
const Project = require('../models/Project.js');
const Activity = require('../models/Activity.js');

async function getProjectActivities(req, res) {
  const { projectId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    return res.status(400).json({
      message: 'Invalid project ID.',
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

  const activities = await Activity.find({ projectId: project._id })
    .populate('actorId', 'name')
    .sort({ createdAt: -1 })
    .limit(100);

  return res.status(200).json({
    activities,
  });
}

module.exports = {
  getProjectActivities,
};
