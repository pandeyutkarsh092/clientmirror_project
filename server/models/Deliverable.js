const mongoose = require('mongoose');

const deliverableSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: '',
    },
    fileUrl: {
      type: String,
      trim: true,
      default: '',
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
    },
    status: {
      type: String,
      enum: ['Pending Review', 'Approved', 'Changes Requested'],
      default: 'Pending Review',
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
  },
  { timestamps: true }
);

deliverableSchema.index({ projectId: 1, createdAt: -1 });

module.exports = mongoose.model('Deliverable', deliverableSchema);
