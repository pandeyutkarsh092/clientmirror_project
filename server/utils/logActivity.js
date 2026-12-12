const Activity = require('../models/Activity.js');

async function logActivity({
  projectId,
  actorId,
  type,
  message,
  metadata = {},
}) {
  try {
    await Activity.create({
      projectId,
      actorId,
      type,
      message,
      metadata,
    });
  } catch (error) {
    console.error('Activity logging failed:', error.message);
  }
}

module.exports = logActivity;
