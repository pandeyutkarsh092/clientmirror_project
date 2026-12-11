const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User.js');

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

const createToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const sendUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
});

const duplicateEmailResponse = (res) =>
  res.status(409).json({
    message: 'An account with this email already exists.',
  });

async function register(req, res) {
  const { name, email, password } = req.body ?? {};

  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: 'Please fill in all fields.',
    });
  }

  if (name.trim().length > 60) {
    return res.status(400).json({
      message: 'Name must be 60 characters or fewer.',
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
      message: 'Password must be at least 8 characters.',
    });
  }

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    return duplicateEmailResponse(res);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  let user;

  try {
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return duplicateEmailResponse(res);
    }

    throw error;
  }

  const token = createToken(user._id);
  res.cookie('clientmirror_token', token, cookieOptions);

  return res.status(201).json({
    message: 'Account created successfully.',
    user: sendUser(user),
  });
}

async function login(req, res) {
  const { email, password } = req.body ?? {};

  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      message: 'Please enter your email and password.',
    });
  }

  const user = await User.findOne({
    email: email.trim().toLowerCase(),
  }).select('+passwordHash');

  if (!user) {
    return res.status(401).json({
      message: 'Invalid email or password.',
    });
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    return res.status(401).json({
      message: 'Invalid email or password.',
    });
  }

  const token = createToken(user._id);
  res.cookie('clientmirror_token', token, cookieOptions);

  return res.json({
    message: 'Login successful.',
    user: sendUser(user),
  });
}

function logout(req, res) {
  res.clearCookie('clientmirror_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });

  return res.json({
    message: 'Logged out successfully.',
  });
}

function getMe(req, res) {
  return res.json({
    user: sendUser(req.user),
  });
}

module.exports = {
  register,
  login,
  logout,
  getMe,
};
