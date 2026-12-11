const jwt = require('jsonwebtoken');
const User = require('../models/User.js');

async function protect(req, res, next) {
  const token = req.cookies?.clientmirror_token;

  if (!token) {
    return res.status(401).json({
      message: 'Please log in to continue.',
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: 'Your session is invalid or has expired.',
      });
    }

    throw error;
  }

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.userId !== 'string' ||
    !decoded.userId
  ) {
    return res.status(401).json({
      message: 'Your session is invalid or has expired.',
    });
  }

  const user = await User.findById(decoded.userId);

  if (!user) {
    return res.status(401).json({
      message: 'Account not found.',
    });
  }

  req.user = user;
  return next();
}

module.exports = protect;
