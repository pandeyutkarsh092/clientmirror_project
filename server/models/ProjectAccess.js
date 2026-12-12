const mongoose = require('mongoose');

const projectAccessSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    invitationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invitation',
      required: true,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['Active', 'Revoked'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

projectAccessSchema.index({ projectId: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('ProjectAccess', projectAccessSchema);
