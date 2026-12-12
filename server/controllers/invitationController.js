const crypto = require('crypto');
const mongoose = require('mongoose');
const Project = require('../models/Project.js');
const Invitation = require('../models/Invitation.js');
const ProjectAccess = require('../models/ProjectAccess.js');

async function createInvitation(req, res) {
  try {
    const { projectId } = req.params;
    const { email } = req.body ?? {};

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      });
    }

    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        message: 'Please provide a valid client email.',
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

    const normalizedEmail = email.trim().toLowerCase();
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invitation = await Invitation.create({
      projectId: project._id,
      invitedBy: req.user._id,
      email: normalizedEmail,
      tokenHash,
      expiresAt,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const inviteUrl = `${clientUrl}/invite/${rawToken}`;

    return res.status(201).json({
      message: 'Invitation created successfully.',
      invitation: {
        id: invitation._id,
        email: invitation.email,
        expiresAt: invitation.expiresAt,
        inviteUrl,
      },
    });
  } catch (error) {
    console.error('Create invitation error:', error);

    return res.status(500).json({
      message: 'Could not create invitation.',
    });
  }
}

async function acceptInvitation(req, res) {
  let acceptedInvitation = null;

  try {
    const { token } = req.body ?? {};

    if (!req.client || !req.client.emailVerified) {
      return res.status(401).json({
        message: 'Verified client login required.',
      });
    }

    if (!mongoose.isValidObjectId(req.params.projectId)) {
      return res.status(400).json({
        message: 'Invalid project ID.',
      });
    }

    if (typeof token !== 'string' || !token) {
      return res.status(400).json({
        message: 'Invitation token is required.',
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');
    const acceptedAt = new Date();

    acceptedInvitation = await Invitation.findOneAndUpdate(
      {
        tokenHash,
        projectId: req.params.projectId,
        email: req.client.email,
        expiresAt: { $gt: acceptedAt },
        acceptedAt: null,
        revokedAt: null,
      },
      { $set: { acceptedAt } },
      { new: true }
    );

    if (!acceptedInvitation) {
      return res.status(400).json({
        message: 'Invalid, expired, revoked, or already used invitation.',
      });
    }

    const access = await ProjectAccess.findOneAndUpdate(
      {
        projectId: acceptedInvitation.projectId,
        email: req.client.email,
      },
      {
        $set: {
          invitationId: acceptedInvitation._id,
          acceptedAt,
          status: 'Active',
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json({
      message: 'Invitation accepted successfully.',
      accessId: access._id,
    });
  } catch (error) {
    if (acceptedInvitation) {
      try {
        await Invitation.updateOne(
          {
            _id: acceptedInvitation._id,
            acceptedAt: acceptedInvitation.acceptedAt,
          },
          {
            $set: { acceptedAt: null },
          }
        );
      } catch (rollbackError) {
        console.error('Invitation rollback error:', rollbackError);
      }
    }

    console.error('Accept invitation error:', error);

    return res.status(500).json({
      message: 'Could not accept invitation.',
    });
  }
}

module.exports = {
  createInvitation,
  acceptInvitation,
};
