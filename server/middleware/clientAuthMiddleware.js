const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Client = require('../models/Client.js');

async function protectClient(req, res, next) {
  try {
    const token = req.cookies?.clientmirror_client_token;

    if (!token) {
      return res.status(401).json({
        message: 'Client authentication required.',
      });
    }

    if (!process.env.CLIENT_JWT_SECRET) {
      return res.status(500).json({
        message: 'Client authentication is not configured.',
      });
    }

    const decoded = jwt.verify(token, process.env.CLIENT_JWT_SECRET);

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      decoded.role !== 'client' ||
      typeof decoded.clientId !== 'string' ||
      !mongoose.isValidObjectId(decoded.clientId)
    ) {
      return res.status(401).json({
        message: 'Invalid client session.',
      });
    }

    const client = await Client.findOne({
      _id: decoded.clientId,
      emailVerified: true,
    });

    if (!client) {
      return res.status(401).json({
        message: 'Client account is unavailable or unverified.',
      });
    }

    req.client = client;
    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: 'Client session is invalid or expired.',
      });
    }

    console.error('Client authentication error:', error);

    return res.status(500).json({
      message: 'Client authentication failed.',
    });
  }
}

module.exports = {
  protectClient,
};
