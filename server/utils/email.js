const nodemailer = require('nodemailer');

class EmailDeliveryError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = 'EmailDeliveryError';
  }
}

function getTransportType() {
  return (
    process.env.EMAIL_TRANSPORT ||
    (process.env.NODE_ENV === 'production' ? 'smtp' : 'json')
  ).toLowerCase();
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function createTransport() {
  const transportType = getTransportType();

  if (transportType === 'json') {
    if (process.env.NODE_ENV === 'production') {
      throw new EmailDeliveryError(
        'JSON email transport is not available in production.'
      );
    }

    return nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  if (transportType !== 'smtp') {
    throw new EmailDeliveryError('Unsupported email transport.');
  }

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const from = process.env.EMAIL_FROM;

  if (!host || !Number.isInteger(port) || port < 1 || !from) {
    throw new EmailDeliveryError('SMTP email delivery is not configured.');
  }

  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if ((user && !pass) || (!user && pass)) {
    throw new EmailDeliveryError('SMTP credentials are incomplete.');
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true',
    ...(user && pass
      ? {
          auth: {
            user,
            pass,
          },
        }
      : {}),
  });
}

async function sendEmail({ to, subject, text, html }) {
  try {
    const transport = createTransport();
    const transportType = getTransportType();
    const from =
      process.env.EMAIL_FROM ||
      (transportType === 'json'
        ? 'ClientMirror <no-reply@localhost>'
        : undefined);

    return await transport.sendMail({
      from,
      replyTo: process.env.EMAIL_REPLY_TO || undefined,
      to,
      subject,
      text,
      html,
    });
  } catch (error) {
    if (error instanceof EmailDeliveryError) {
      throw error;
    }

    throw new EmailDeliveryError('Email delivery failed.', {
      cause: error,
    });
  }
}

async function sendVerificationEmail({ to, verificationUrl }) {
  return sendEmail({
    to,
    subject: 'Verify your ClientMirror email',
    text: `Verify your email to continue: ${verificationUrl}`,
    html: `
      <p>Verify your email to continue with ClientMirror.</p>
      <p><a href="${verificationUrl}">Verify my email</a></p>
      <p>This link expires in 30 minutes.</p>
    `,
  });
}

async function sendInvitationEmail({
  to,
  inviteUrl,
  projectTitle,
}) {
  const projectName = projectTitle || 'your project';
  const safeProjectName = escapeHtml(projectName);
  const safeSubjectProjectName = projectName.replace(/[\r\n]+/g, ' ');

  return sendEmail({
    to,
    subject: `Invitation to ${safeSubjectProjectName}`,
    text: `You have been invited to ${projectName}: ${inviteUrl}`,
    html: `
      <p>You have been invited to join ${safeProjectName} on ClientMirror.</p>
      <p><a href="${inviteUrl}">Open project invitation</a></p>
      <p>This invitation expires in 7 days.</p>
    `,
  });
}

module.exports = {
  EmailDeliveryError,
  sendVerificationEmail,
  sendInvitationEmail,
};
