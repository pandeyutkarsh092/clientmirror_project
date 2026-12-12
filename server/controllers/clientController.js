const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Client = require('../models/Client.js');
const Invitation = require('../models/Invitation.js');
const EmailVerification = require('../models/EmailVerification.js');
const {
  EmailDeliveryError,
  sendVerificationEmail,
} = require('../utils/email.js');

async function registerClient(req, res) {
  let client;

  try {
    const { name, email, password, invitationToken } = req.body ?? {};

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof invitationToken !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !invitationToken
    ) {
      return res.status(400).json({
        message: 'All fields are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Please enter a valid email address.',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters.',
      });
    }

    const invitationHash = crypto
      .createHash('sha256')
      .update(invitationToken)
      .digest('hex');

    const invitation = await Invitation.findOne({
      tokenHash: invitationHash,
      email: normalizedEmail,
      expiresAt: { $gt: new Date() },
      acceptedAt: null,
      revokedAt: null,
    }).select('+tokenHash');

    if (!invitation) {
      return res.status(400).json({
        message: 'Invalid or expired invitation.',
      });
    }

    const existingClient = await Client.findOne({
      email: normalizedEmail,
    });

    if (existingClient) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    client = await Client.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      emailVerified: false,
    });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await EmailVerification.create({
      clientId: client._id,
      tokenHash,
      expiresAt,
    });

    const clientUrl = (
      process.env.CLIENT_URL || 'http://localhost:5173'
    ).replace(/\/+$/, '');
    const verificationUrl = new URL('/verify-email', clientUrl);
    verificationUrl.searchParams.set('token', rawToken);
    verificationUrl.searchParams.set(
      'projectId',
      invitation.projectId.toString()
    );
    verificationUrl.searchParams.set(
      'invitationToken',
      invitationToken
    );

    await sendVerificationEmail({
      to: normalizedEmail,
      verificationUrl: verificationUrl.toString(),
    });

    return res.status(201).json({
      message: 'Account created. Please verify your email.',
      ...(process.env.NODE_ENV !== 'production' &&
      process.env.EMAIL_TRANSPORT === 'json'
        ? { verificationUrl: verificationUrl.toString() }
        : {}),
    });
  } catch (error) {
    if (client) {
      await EmailVerification.deleteMany({ clientId: client._id });
      await Client.deleteOne({ _id: client._id });
    }

    if (error?.code === 11000) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    if (error instanceof EmailDeliveryError) {
      return res.status(503).json({
        message: 'Email verification delivery is temporarily unavailable.',
      });
    }

    console.error('Client registration error:', error);

    return res.status(500).json({
      message: 'Could not register client.',
    });
  }
}

async function verifyClientEmail(req, res) {
  try {
    const { token } = req.body ?? {};

    if (typeof token !== 'string' || !token) {
      return res.status(400).json({
        message: 'Verification token is required.',
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');
    const usedAt = new Date();

    const verification = await EmailVerification.findOneAndUpdate(
      {
        tokenHash,
        expiresAt: { $gt: usedAt },
        usedAt: null,
      },
      { $set: { usedAt } },
      { new: true }
    );

    if (!verification) {
      return res.status(400).json({
        message: 'Invalid, expired, or already used verification link.',
      });
    }

    const client = await Client.findById(verification.clientId);

    if (!client) {
      return res.status(404).json({
        message: 'Client account not found.',
      });
    }

    if (client.emailVerified) {
      return res.status(400).json({
        message: 'Email is already verified.',
      });
    }

    client.emailVerified = true;

    try {
      await client.save();
    } catch (error) {
      await EmailVerification.updateOne(
        { _id: verification._id, usedAt },
        { $set: { usedAt: null } }
      );
      throw error;
    }

    return res.status(200).json({
      message: 'Email verified successfully. You can now accept your invitation.',
    });
  } catch (error) {
    console.error('Email verification error:', error);

    return res.status(500).json({
      message: 'Could not verify email.',
    });
  }
}

async function loginClient(req, res) {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const client = await Client.findOne({
      email: normalizedEmail,
    }).select('+passwordHash');

    if (!client) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      client.passwordHash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    if (!client.emailVerified) {
      return res.status(403).json({
        message: 'Please verify your email before logging in.',
      });
    }

    if (!process.env.CLIENT_JWT_SECRET) {
      return res.status(500).json({
        message: 'Client authentication is not configured.',
      });
    }

    const token = jwt.sign(
      {
        clientId: client._id.toString(),
        role: 'client',
      },
      process.env.CLIENT_JWT_SECRET,
      {
        expiresIn: '7d',
      }
    );

    res.cookie('clientmirror_client_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });

    return res.status(200).json({
      message: 'Client login successful.',
      client: {
        id: client._id,
        name: client.name,
        email: client.email,
      },
    });
  } catch (error) {
    console.error('Client login error:', error);

    return res.status(500).json({
      message: 'Could not log in.',
    });
  }
}

function logoutClient(req, res) {
  res.clearCookie('clientmirror_client_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });

  return res.status(200).json({
    message: 'Client logged out successfully.',
  });
}

module.exports = {
  registerClient,
  verifyClientEmail,
  loginClient,
  logoutClient,
};
