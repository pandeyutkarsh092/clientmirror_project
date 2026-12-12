const mongoose = require('mongoose');

const Deliverable = require('../models/Deliverable');
const ProjectAccess = require('../models/ProjectAccess');
const Activity = require('../models/Activity');

async function reviewClientDeliverable(req, res) {
  try {
    const { projectId, deliverableId } = req.params;
    const { status, feedback = '' } = req.body;

    // Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(projectId) ||
      !mongoose.Types.ObjectId.isValid(deliverableId)
    ) {
      return res.status(400).json({
        message: 'Invalid project or deliverable ID.',
      });
    }

    // Validate review status
    if (!['Approved', 'Changes Requested'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid review status.',
      });
    }

    // Validate feedback
    if (
      typeof feedback !== 'string' ||
      feedback.length > 2000
    ) {
      return res.status(400).json({
        message: 'Feedback must be a string under 2000 characters.',
      });
    }

    // Verify active client access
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

    // Find deliverable inside authorized project
    const deliverable = await Deliverable.findOne({
      _id: deliverableId,
      projectId,
    });

    if (!deliverable) {
      return res.status(404).json({
        message: 'Deliverable not found.',
      });
    }

    // Update review
    deliverable.status = status;
    deliverable.feedback = feedback.trim();

    await deliverable.save();

    // Record client activity
    await Activity.create({
      projectId,
      clientActorId: req.client._id,
      actorType: 'Client',
      type: 'DELIVERABLE_REVIEWED',
      message:
        status === 'Approved'
          ? `Client approved "${deliverable.title}".`
          : `Client requested changes to "${deliverable.title}".`,
      metadata: {
        deliverableId: deliverable._id,
        status,
      },
    });

    return res.status(200).json({
      message: 'Deliverable review submitted successfully.',
      deliverable: {
        id: deliverable._id,
        title: deliverable.title,
        status: deliverable.status,
        feedback: deliverable.feedback,
        updatedAt: deliverable.updatedAt,
      },
    });
  } catch (error) {
    console.error('Client deliverable review error:', error);

    return res.status(500).json({
      message: 'Could not submit deliverable review.',
    });
  }
}

module.exports = {
  reviewClientDeliverable,
};
