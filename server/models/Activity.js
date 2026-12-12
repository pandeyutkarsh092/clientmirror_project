const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },

    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    clientActorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Client',
      default: null,
    },

    actorType: {
      type: String,
      enum: ['User', 'Client'],
      default: 'User',
    },

    type: {
      type: String,
      enum: [
        'PROJECT_CREATED',
        'PROJECT_UPDATED',
        'PROJECT_DELETED',
        'MILESTONE_CREATED',
        'MILESTONE_UPDATED',
        'MILESTONE_COMPLETED',
        'MILESTONE_DELETED',
        'DELIVERABLE_CREATED',
        'DELIVERABLE_UPDATED',
        'DELIVERABLE_REVIEWED',
        'DELIVERABLE_DELETED',
      ],
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

activitySchema.index({ projectId: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
