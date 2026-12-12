const crypto = require('crypto');
const mongoose = require('mongoose');
const Project = require('../models/Project.js');
const Invitation = require('../models/Invitation.js');
const ProjectAccess = require('../models/ProjectAccess.js');
const {
  EmailDeliveryError,
  sendInvitationEmail,
} = require('../utils/email.js');

async function createInvitation(req, res) {
  let invitation;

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

    invitation = await Invitation.create({
      projectId: project._id,
      invitedBy: req.user._id,
      email: normalizedEmail,
      tokenHash,
      expiresAt,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const inviteUrl = `${clientUrl}/invite/${rawToken}`;

    await sendInvitationEmail({
      to: normalizedEmail,
      inviteUrl,
      projectTitle: project.title,
    });

    return res.status(201).json({
      message: 'Invitation created and emailed successfully.',
      invitation: {
        id: invitation._id,
        email: invitation.email,
        expiresAt: invitation.expiresAt,
      },
    });
  } catch (error) {
    if (invitation) {
      await Invitation.deleteOne({ _id: invitation._id });
    }

    if (error instanceof EmailDeliveryError) {
      return res.status(503).json({
        message: 'Invitation email delivery is temporarily unavailable.',
      });
    }

    console.error('Create invitation error:', error);

    return res.status(500).json({
      message: 'Could not create invitation.',
    });
  }
}

async function revokeInvitation(req, res) {
  try {
    const { projectId, invitationId } = req.params;

    if (
      !mongoose.isValidObjectId(projectId) ||
      !mongoose.isValidObjectId(invitationId)
    ) {
      return res.status(404).json({
        message: 'Invitation not found.',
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

    const revokedInvitation = await Invitation.findOneAndUpdate(
      {
        _id: invitationId,
        projectId,
        acceptedAt: null,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!revokedInvitation) {
      return res.status(404).json({
        message: 'Invitation not found or no longer pending.',
      });
    }

    return res.status(200).json({
      message: 'Invitation revoked successfully.',
    });
  } catch (error) {
    console.error('Revoke invitation error:', error);

    return res.status(500).json({
      message: 'Could not revoke invitation.',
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
      { returnDocument: 'after' }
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
        returnDocument: 'after',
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
  revokeInvitation,
  acceptInvitation,
};
