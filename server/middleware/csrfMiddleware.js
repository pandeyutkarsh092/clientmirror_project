const crypto = require('node:crypto');

const CSRF_COOKIE = 'clientmirror_csrf_token';
const CSRF_HEADER = 'x-csrf-token';

function getConfiguredOrigin() {
  const configuredOrigin =
    process.env.CLIENT_URL || 'http://localhost:5173';

  try {
    return new URL(configuredOrigin).origin;
  } catch {
    return null;
  }
}

function safeEqual(left, right) {
  if (
    typeof left !== 'string' ||
    typeof right !== 'string' ||
    left.length !== right.length
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(left),
    Buffer.from(right)
  );
}

function issueCsrfToken(req, res) {
  const token = crypto.randomBytes(32).toString('hex');

  res.cookie(CSRF_COOKIE, token, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });

  return res.status(200).json({ csrfToken: token });
}

function csrfProtection(req, res, next) {
  if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
    return next();
  }

  const configuredOrigin = getConfiguredOrigin();
  const origin = req.get('origin');

  if (origin) {
    if (!configuredOrigin || origin !== configuredOrigin) {
      return res.status(403).json({
        message: 'Request origin is not allowed.',
      });
    }
  }

  const fetchSite = req.get('sec-fetch-site');

  if (fetchSite === 'cross-site') {
    return res.status(403).json({
      message: 'Cross-site requests are not allowed.',
    });
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get(CSRF_HEADER);

  if (!safeEqual(cookieToken, headerToken)) {
    return res.status(403).json({
      message: 'Invalid CSRF token.',
    });
  }

  return next();
}

module.exports = {
  CSRF_COOKIE,
  issueCsrfToken,
  csrfProtection,
};
