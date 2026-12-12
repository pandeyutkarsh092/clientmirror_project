require('dotenv').config();

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const app = require('../server');
const Project = require('../models/Project');
const Client = require('../models/Client');
const User = require('../models/User');
const Invitation = require('../models/Invitation');
const EmailVerification = require('../models/EmailVerification');
const {
  EmailDeliveryError,
  sendVerificationEmail,
  sendInvitationEmail,
} = require('../utils/email');
const ProjectAccess = require('../models/ProjectAccess');
const Deliverable = require('../models/Deliverable');
const Activity = require('../models/Activity');

const PORT = 5101;
const BASE_URL = `http://127.0.0.1:${PORT}`;

let server;
let fileServer;
let fileServerPort;
let originalAllowedFileHosts;
let originalAllowPrivateFileHosts;
let originalMaxFileBytes;
let originalEmailTransport;
let originalEmailFrom;
let originalNodeEnv;
let freelancer;
let otherFreelancer;
let client;
let project;
let deliverable;
let revokedProject;
let revokedDeliverable;
let noAccessProject;
let noAccessDeliverable;
let revocationProject;
let revocationDeliverable;
let revocationAccess;
let otherProject;
let otherAccess;
let concurrentProject;
let concurrentAccess;
let cookie;
let ownerCookie;
let otherOwnerCookie;
let csrfCookie;
let csrfToken;
let originalFetch;

const testEmail = `review-test-${new mongoose.Types.ObjectId()}@example.test`;

async function createInvitation({
  projectId = project._id,
  email = testEmail,
  acceptedAt = null,
  revokedAt = null,
  expiresAt = new Date(Date.now() + 60 * 60 * 1000),
} = {}) {
  const rawToken = new mongoose.Types.ObjectId().toString();

  const invitation = await Invitation.create({
    projectId,
    invitedBy: freelancer._id,
    email,
    tokenHash: crypto.createHash('sha256').update(rawToken).digest('hex'),
    expiresAt,
    acceptedAt,
    revokedAt,
  });

  return { invitation, rawToken };
}

test.before(async () => {
  assert.ok(
    process.env.TEST_MONGODB_URI,
    'TEST_MONGODB_URI is missing'
  );
  assert.ok(process.env.CLIENT_JWT_SECRET, 'CLIENT_JWT_SECRET is missing');
  assert.ok(process.env.JWT_SECRET, 'JWT_SECRET is missing');

  await mongoose.connect(process.env.TEST_MONGODB_URI);

  originalAllowedFileHosts =
    process.env.ALLOWED_DELIVERABLE_FILE_HOSTS;
  originalAllowPrivateFileHosts =
    process.env.ALLOW_PRIVATE_DELIVERABLE_FILE_HOSTS;
  originalMaxFileBytes =
    process.env.MAX_DELIVERABLE_FILE_BYTES;
  originalEmailTransport = process.env.EMAIL_TRANSPORT;
  originalEmailFrom = process.env.EMAIL_FROM;
  originalNodeEnv = process.env.NODE_ENV;
  process.env.ALLOWED_DELIVERABLE_FILE_HOSTS = '127.0.0.1';
  process.env.ALLOW_PRIVATE_DELIVERABLE_FILE_HOSTS = 'true';
  process.env.MAX_DELIVERABLE_FILE_BYTES = '52428800';
  process.env.EMAIL_TRANSPORT = 'json';
  process.env.EMAIL_FROM = 'ClientMirror <no-reply@example.test>';
  process.env.NODE_ENV = 'test';

  fileServer = http.createServer((request, response) => {
    const fileContent = 'Temporary private file content.';

    response.writeHead(200, {
      'Content-Type': 'text/plain',
      'Content-Length': Buffer.byteLength(fileContent),
    });
    response.end(fileContent);
  });

  await new Promise((resolve, reject) => {
    fileServer.once('error', reject);
    fileServer.listen(0, '127.0.0.1', resolve);
  });

  fileServerPort = fileServer.address().port;

  freelancer = await User.create({
    name: 'Temporary Activity Freelancer',
    email: `activity-freelancer-${new mongoose.Types.ObjectId()}@example.test`,
    passwordHash: 'temporary-test-hash',
  });

  const ownerId = freelancer._id;

  otherFreelancer = await User.create({
    name: 'Other Temporary Freelancer',
    email: `other-freelancer-${new mongoose.Types.ObjectId()}@example.test`,
    passwordHash: 'temporary-test-hash',
  });

  client = await Client.create({
    name: 'Temporary Review Tester',
    email: testEmail,
    passwordHash: 'temporary-test-hash',
    emailVerified: true,
  });

  project = await Project.create({
    ownerId,
    title: 'Temporary Review Test Project',
    status: 'In Progress',
  });

  deliverable = await Deliverable.create({
    projectId: project._id,
    title: 'Temporary Review Deliverable',
    uploadedBy: ownerId,
    fileUrl: `http://127.0.0.1:${fileServerPort}/test-file`,
  });

  await ProjectAccess.create({
    projectId: project._id,
    email: client.email,
    invitationId: new mongoose.Types.ObjectId(),
    acceptedAt: new Date(),
    status: 'Active',
  });

  revokedProject = await Project.create({
    ownerId,
    title: 'Temporary Revoked Project',
  });

  revokedDeliverable = await Deliverable.create({
    projectId: revokedProject._id,
    title: 'Revoked Test Deliverable',
    uploadedBy: ownerId,
  });

  await ProjectAccess.create({
    projectId: revokedProject._id,
    email: client.email,
    invitationId: new mongoose.Types.ObjectId(),
    acceptedAt: new Date(),
    status: 'Revoked',
  });

  noAccessProject = await Project.create({
    ownerId,
    title: 'Temporary No Access Project',
  });

  noAccessDeliverable = await Deliverable.create({
    projectId: noAccessProject._id,
    title: 'No Access Test Deliverable',
    uploadedBy: ownerId,
    fileUrl: `http://127.0.0.1:${fileServerPort}/no-access-file`,
  });

  revocationProject = await Project.create({
    ownerId,
    title: 'Temporary Access Revocation Project',
  });

  revocationDeliverable = await Deliverable.create({
    projectId: revocationProject._id,
    title: 'Revocation Test Deliverable',
    uploadedBy: ownerId,
    fileUrl: `http://127.0.0.1:${fileServerPort}/revocation-file`,
  });

  revocationAccess = await ProjectAccess.create({
    projectId: revocationProject._id,
    email: client.email,
    invitationId: new mongoose.Types.ObjectId(),
    acceptedAt: new Date(),
    status: 'Active',
  });

  otherProject = await Project.create({
    ownerId,
    title: 'Temporary Other Active Project',
  });

  otherAccess = await ProjectAccess.create({
    projectId: otherProject._id,
    email: client.email,
    invitationId: new mongoose.Types.ObjectId(),
    acceptedAt: new Date(),
    status: 'Active',
  });

  concurrentProject = await Project.create({
    ownerId,
    title: 'Temporary Concurrent Access Project',
  });

  concurrentAccess = await ProjectAccess.create({
    projectId: concurrentProject._id,
    email: client.email,
    invitationId: new mongoose.Types.ObjectId(),
    acceptedAt: new Date(),
    status: 'Active',
  });

  const token = jwt.sign(
    {
      clientId: client._id.toString(),
      role: 'client',
    },
    process.env.CLIENT_JWT_SECRET,
    { expiresIn: '10m' }
  );

  cookie = `clientmirror_client_token=${token}`;

  const csrfResponse = await fetch(`${BASE_URL}/api/csrf-token`);
  assert.equal(csrfResponse.status, 200);

  const csrfData = await csrfResponse.json();
  csrfToken = csrfData.csrfToken;
  csrfCookie = csrfResponse.headers
    .get('set-cookie')
    .split(';')[0];

  originalFetch = global.fetch;
  global.fetch = (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();

    if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) {
      return originalFetch(url, options);
    }

    const headers = new Headers(options.headers || {});
    headers.set('X-CSRF-Token', csrfToken);

    const existingCookie = headers.get('Cookie');
    headers.set(
      'Cookie',
      existingCookie
        ? `${existingCookie}; ${csrfCookie}`
        : csrfCookie
    );

    return originalFetch(url, {
      ...options,
      headers,
    });
  };

  const ownerToken = jwt.sign(
    {
      userId: freelancer._id.toString(),
    },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }
  );

  const otherOwnerToken = jwt.sign(
    {
      userId: otherFreelancer._id.toString(),
    },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }
  );

  ownerCookie = `clientmirror_token=${ownerToken}`;
  otherOwnerCookie = `clientmirror_token=${otherOwnerToken}`;

  server = app.listen(PORT);

  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
});

test('authenticated client can approve a deliverable', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/review`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        status: 'Approved',
        feedback: 'Approved in automated test.',
      }),
    }
  );

  assert.equal(response.status, 200);

  const body = await response.json();

  assert.equal(body.deliverable.status, 'Approved');
  assert.equal(
    body.deliverable.feedback,
    'Approved in automated test.'
  );
  assert.equal(body.deliverable.title, 'Temporary Review Deliverable');
  assert.equal(body.deliverable.fileUrl, undefined);
  assert.equal(body.deliverable.uploadedBy, undefined);
});

test('client deliverable list hides direct file URL', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/deliverables`,
    {
      headers: {
        Cookie: cookie,
      },
    }
  );

  assert.equal(response.status, 200);

  const body = await response.json();
  const listedDeliverable = body.deliverables.find(
    (item) => item._id === deliverable._id.toString()
  );

  assert.equal(listedDeliverable.fileUrl, undefined);
  assert.equal(listedDeliverable.fileAvailable, true);
});

test('authenticated client can retrieve deliverable file through proxy', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/file`,
    {
      headers: {
        Cookie: cookie,
      },
    }
  );

  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get('content-disposition'),
    'attachment'
  );
  assert.equal(
    response.headers.get('cache-control'),
    'private, no-store'
  );
  assert.equal(
    await response.text(),
    'Temporary private file content.'
  );
});

test('unauthenticated client cannot retrieve deliverable file', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/file`
  );

  assert.equal(response.status, 401);
});

test('client without project access cannot retrieve deliverable file', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${noAccessProject._id}/deliverables/${noAccessDeliverable._id}/file`,
    {
      headers: {
        Cookie: cookie,
      },
    }
  );

  assert.equal(response.status, 404);
});

test('client file proxy rejects a non-allowlisted host', async () => {
  process.env.ALLOWED_DELIVERABLE_FILE_HOSTS = 'example.com';

  try {
    const response = await fetch(
      `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/file`,
      {
        headers: {
          Cookie: cookie,
        },
      }
    );

    assert.equal(response.status, 403);
  } finally {
    process.env.ALLOWED_DELIVERABLE_FILE_HOSTS = '127.0.0.1';
  }
});

test('client file proxy rejects private destination addresses by default', async () => {
  process.env.ALLOW_PRIVATE_DELIVERABLE_FILE_HOSTS = 'false';

  try {
    const response = await fetch(
      `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/file`,
      {
        headers: {
          Cookie: cookie,
        },
      }
    );

    assert.equal(response.status, 403);
  } finally {
    process.env.ALLOW_PRIVATE_DELIVERABLE_FILE_HOSTS = 'true';
  }
});

test('client file proxy rejects files over the configured size limit', async () => {
  process.env.MAX_DELIVERABLE_FILE_BYTES = '5';

  try {
    const response = await fetch(
      `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/file`,
      {
        headers: {
          Cookie: cookie,
        },
      }
    );

    assert.equal(response.status, 413);
  } finally {
    process.env.MAX_DELIVERABLE_FILE_BYTES = '52428800';
  }
});

test('authenticated client can request changes', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/review`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        status: 'Changes Requested',
        feedback: 'Please revise the heading.',
      }),
    }
  );

  assert.equal(response.status, 200);

  const body = await response.json();

  assert.equal(body.deliverable.status, 'Changes Requested');
  assert.equal(
    body.deliverable.feedback,
    'Please revise the heading.'
  );
});

test('unauthenticated client is rejected', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/review`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Approved' }),
    }
  );

  assert.equal(response.status, 401);
});

test('client without project access is rejected', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${noAccessProject._id}/deliverables/${noAccessDeliverable._id}/review`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ status: 'Approved' }),
    }
  );

  assert.equal(response.status, 404);
});

test('client with revoked access is rejected', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${revokedProject._id}/deliverables/${revokedDeliverable._id}/review`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ status: 'Approved' }),
    }
  );

  assert.equal(response.status, 404);
});

test('invalid project ID is rejected', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/invalid/deliverables/${deliverable._id}/review`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ status: 'Approved' }),
    }
  );

  assert.equal(response.status, 400);
});

test('invalid deliverable ID is rejected', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/deliverables/invalid/review`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ status: 'Approved' }),
    }
  );

  assert.equal(response.status, 400);
});

test('invalid review status is rejected', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/deliverables/${deliverable._id}/review`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ status: 'Deleted' }),
    }
  );

  assert.equal(response.status, 400);
});

test('client review activity is recorded', async () => {
  const activity = await Activity.findOne({
    projectId: project._id,
    clientActorId: client._id,
    actorType: 'Client',
    type: 'DELIVERABLE_REVIEWED',
  });

  test('CSRF protection rejects mismatched origin', async () => {
    const response = await originalFetch(
      `${BASE_URL}/api/client/logout`,
      {
        method: 'POST',
        headers: {
          Origin: 'https://attacker.example',
          'X-CSRF-Token': csrfToken,
          Cookie: csrfCookie,
        },
      }
    );

    assert.equal(response.status, 403);
  });

  test('CSRF protection rejects missing token', async () => {
    const response = await originalFetch(
      `${BASE_URL}/api/client/logout`,
      {
        method: 'POST',
        headers: {
          Cookie: csrfCookie,
        },
      }
    );

    assert.equal(response.status, 403);
  });

  test('CSRF protection rejects mismatched token', async () => {
    const response = await originalFetch(
      `${BASE_URL}/api/client/logout`,
      {
        method: 'POST',
        headers: {
          'X-CSRF-Token': 'not-the-csrf-token',
          Cookie: csrfCookie,
        },
      }
    );

    assert.equal(response.status, 403);
  });

  assert.ok(activity, 'Client review activity was not created');
  assert.ok(activity.message.includes('Temporary Review Deliverable'));
});

test('project owner can revoke a pending invitation', async () => {
  const { invitation } = await createInvitation();

  const response = await fetch(
    `${BASE_URL}/api/projects/${project._id}/invitations/${invitation._id}`,
    {
      method: 'DELETE',
      headers: {
        Cookie: ownerCookie,
      },
    }
  );

  assert.equal(response.status, 200);

  const updated = await Invitation.findById(invitation._id);
  assert.ok(updated.revokedAt);
});

test('unauthenticated freelancer cannot revoke a pending invitation', async () => {
  const { invitation } = await createInvitation();

  const response = await fetch(
    `${BASE_URL}/api/projects/${project._id}/invitations/${invitation._id}`,
    {
      method: 'DELETE',
    }
  );

  assert.equal(response.status, 401);
});

test('another freelancer cannot revoke a pending invitation', async () => {
  const { invitation } = await createInvitation();

  const response = await fetch(
    `${BASE_URL}/api/projects/${project._id}/invitations/${invitation._id}`,
    {
      method: 'DELETE',
      headers: {
        Cookie: otherOwnerCookie,
      },
    }
  );

  assert.equal(response.status, 404);
});

test('accepted, expired, and already revoked invitations cannot be revoked', async () => {
  const accepted = await createInvitation({
    acceptedAt: new Date(),
  });
  const expired = await createInvitation({
    expiresAt: new Date(Date.now() - 1000),
  });
  const revoked = await createInvitation({
    revokedAt: new Date(),
  });

  for (const invitation of [
    accepted.invitation,
    expired.invitation,
    revoked.invitation,
  ]) {
    const response = await fetch(
      `${BASE_URL}/api/projects/${project._id}/invitations/${invitation._id}`,
      {
        method: 'DELETE',
        headers: {
          Cookie: ownerCookie,
        },
      }
    );

    assert.equal(response.status, 404);
  }
});

test('revoked invitation cannot subsequently be accepted', async () => {
  const { invitation, rawToken } = await createInvitation();

  const revokeResponse = await fetch(
    `${BASE_URL}/api/projects/${project._id}/invitations/${invitation._id}`,
    {
      method: 'DELETE',
      headers: {
        Cookie: ownerCookie,
      },
    }
  );

  assert.equal(revokeResponse.status, 200);

  const acceptResponse = await fetch(
    `${BASE_URL}/api/projects/${project._id}/invitations/accept`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ token: rawToken }),
    }
  );

  assert.equal(acceptResponse.status, 400);
});

test('concurrent invitation acceptance and revocation has one winner', async () => {
  const { invitation, rawToken } = await createInvitation();

  const acceptPromise = fetch(
    `${BASE_URL}/api/projects/${project._id}/invitations/accept`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({ token: rawToken }),
    }
  );

  const revokePromise = fetch(
    `${BASE_URL}/api/projects/${project._id}/invitations/${invitation._id}`,
    {
      method: 'DELETE',
      headers: {
        Cookie: ownerCookie,
      },
    }
  );

  const [acceptResponse, revokeResponse] = await Promise.all([
    acceptPromise,
    revokePromise,
  ]);

  assert.equal(
    [acceptResponse.status, revokeResponse.status].filter(
      (status) => status === 200
    ).length,
    1
  );
  assert.ok(
    [acceptResponse.status, revokeResponse.status].includes(400) ||
      [acceptResponse.status, revokeResponse.status].includes(404)
  );
});

test('project owner can revoke active access and another freelancer cannot', async () => {
  const otherFreelancerResponse = await fetch(
    `${BASE_URL}/api/projects/${revocationProject._id}/access/${revocationAccess._id}`,
    {
      method: 'DELETE',
      headers: {
        Cookie: otherOwnerCookie,
      },
    }
  );

  assert.equal(otherFreelancerResponse.status, 404);

  const ownerResponse = await fetch(
    `${BASE_URL}/api/projects/${revocationProject._id}/access/${revocationAccess._id}`,
    {
      method: 'DELETE',
      headers: {
        Cookie: ownerCookie,
      },
    }
  );

  assert.equal(ownerResponse.status, 200);

  const revokedAccess = await ProjectAccess.findById(revocationAccess._id);
  assert.equal(revokedAccess.status, 'Revoked');

  const repeatedResponse = await fetch(
    `${BASE_URL}/api/projects/${revocationProject._id}/access/${revocationAccess._id}`,
    {
      method: 'DELETE',
      headers: {
        Cookie: ownerCookie,
      },
    }
  );

  assert.equal(repeatedResponse.status, 404);
});

test('unauthenticated freelancer cannot revoke active access', async () => {
  const response = await fetch(
    `${BASE_URL}/api/projects/${otherProject._id}/access/${otherAccess._id}`,
    {
      method: 'DELETE',
    }
  );

  assert.equal(response.status, 401);
});

test('revoked access denies all protected client endpoints', async () => {
  const projectEndpoints = [
    `/api/client/projects/${revocationProject._id}`,
    `/api/client/projects/${revocationProject._id}/milestones`,
    `/api/client/projects/${revocationProject._id}/deliverables`,
    `/api/client/projects/${revocationProject._id}/activities`,
    `/api/client/projects/${revocationProject._id}/deliverables/${revocationDeliverable._id}/file`,
  ];

  for (const endpoint of projectEndpoints) {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      headers: {
        Cookie: cookie,
      },
    });

    assert.equal(response.status, 404);
  }

  const reviewResponse = await fetch(
    `${BASE_URL}/api/client/projects/${revocationProject._id}/deliverables/${revocationDeliverable._id}/review`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        status: 'Approved',
        feedback: 'Denied after revocation.',
      }),
    }
  );

  assert.equal(reviewResponse.status, 404);

  const projectListResponse = await fetch(
    `${BASE_URL}/api/client/projects`,
    {
      headers: {
        Cookie: cookie,
      },
    }
  );

  assert.equal(projectListResponse.status, 200);

  const projectList = await projectListResponse.json();
  assert.ok(
    !projectList.projects.some(
      (item) =>
        item.project._id === revocationProject._id.toString()
    )
  );

  const otherProjectResponse = await fetch(
    `${BASE_URL}/api/client/projects/${otherProject._id}`,
    {
      headers: {
        Cookie: cookie,
      },
    }
  );

  assert.equal(otherProjectResponse.status, 200);
});

test('concurrent access revocation requests have one winner', async () => {
  const [firstResponse, secondResponse] = await Promise.all([
    fetch(
      `${BASE_URL}/api/projects/${concurrentProject._id}/access/${concurrentAccess._id}`,
      {
        method: 'DELETE',
        headers: {
          Cookie: ownerCookie,
        },
      }
    ),
    fetch(
      `${BASE_URL}/api/projects/${concurrentProject._id}/access/${concurrentAccess._id}`,
      {
        method: 'DELETE',
        headers: {
          Cookie: ownerCookie,
        },
      }
    ),
  ]);

  assert.equal(
    [firstResponse.status, secondResponse.status].filter(
      (status) => status === 200
    ).length,
    1
  );
});

test('client activity feed resolves freelancer and client names', async () => {
  await Activity.collection.insertOne({
    projectId: project._id,
    actorId: freelancer._id,
    type: 'PROJECT_UPDATED',
    message: 'Freelancer updated the project.',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await Activity.create([
    {
      projectId: project._id,
      clientActorId: client._id,
      actorType: 'Client',
      type: 'DELIVERABLE_REVIEWED',
      message: 'Client reviewed the deliverable.',
    },
    {
      projectId: project._id,
      actorId: new mongoose.Types.ObjectId(),
      actorType: 'User',
      type: 'PROJECT_UPDATED',
      message: 'Missing actor activity.',
    },
  ]);

  const response = await fetch(
    `${BASE_URL}/api/client/projects/${project._id}/activities`,
    {
      headers: {
        Cookie: cookie,
      },
    }
  );

  assert.equal(response.status, 200);

  const body = await response.json();
  const freelancerActivity = body.activities.find(
    (activity) => activity.message === 'Freelancer updated the project.'
  );
  const clientActivity = body.activities.find(
    (activity) => activity.message === 'Client reviewed the deliverable.'
  );
  const missingActorActivity = body.activities.find(
    (activity) => activity.message === 'Missing actor activity.'
  );

  assert.equal(freelancerActivity.actor, freelancer.name);
  assert.equal(clientActivity.actor, client.name);
  assert.equal(missingActorActivity.actor, 'Workspace member');
});

test('email utility sends verification and invitation messages', async () => {
  const verificationResult = await sendVerificationEmail({
    to: 'verification@example.test',
    verificationUrl: 'http://localhost:5173/verify-email?token=test',
  });
  const invitationResult = await sendInvitationEmail({
    to: 'invitation@example.test',
    inviteUrl: 'http://localhost:5173/invite/test',
    projectTitle: 'Test <Project>',
  });

  assert.match(verificationResult.message, /verification@example\.test/);
  assert.match(verificationResult.message, /verify-email/);
  assert.match(invitationResult.message, /invitation@example\.test/);
  assert.match(invitationResult.message, /Test &lt;Project&gt;/);
});

test('production SMTP configuration failure is explicit', async () => {
  process.env.EMAIL_TRANSPORT = 'smtp';
  process.env.NODE_ENV = 'production';
  delete process.env.SMTP_HOST;

  try {
    await assert.rejects(
      sendVerificationEmail({
        to: 'verification@example.test',
        verificationUrl: 'http://localhost:5173/verify-email?token=test',
      }),
      EmailDeliveryError
    );
  } finally {
    process.env.EMAIL_TRANSPORT = 'json';
    process.env.NODE_ENV = 'test';
  }
});

test('invitation API sends email and hides raw invite URL', async () => {
  const response = await fetch(
    `${BASE_URL}/api/projects/${project._id}/invitations`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: ownerCookie,
      },
      body: JSON.stringify({
        email: 'api-invite@example.test',
      }),
    }
  );

  assert.equal(response.status, 201);

  const body = await response.json();
  assert.equal(body.invitation.inviteUrl, undefined);
});

test('invitation email failure rolls back invitation', async () => {
  process.env.EMAIL_TRANSPORT = 'smtp';
  delete process.env.SMTP_HOST;

  try {
    const response = await fetch(
      `${BASE_URL}/api/projects/${project._id}/invitations`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: ownerCookie,
        },
        body: JSON.stringify({
          email: 'failed-invite@example.test',
        }),
      }
    );

    assert.equal(response.status, 503);

    const invitation = await Invitation.findOne({
      email: 'failed-invite@example.test',
    });

    assert.equal(invitation, null);
  } finally {
    process.env.EMAIL_TRANSPORT = 'json';
  }
});

test('registration email failure rolls back client and verification record', async () => {
  const email = 'failed-registration@example.test';
  const { rawToken } = await createInvitation({
    email,
  });

  process.env.EMAIL_TRANSPORT = 'smtp';
  delete process.env.SMTP_HOST;

  try {
    const response = await fetch(
      `${BASE_URL}/api/client/register`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Failed Registration',
          email,
          password: 'TemporaryPass123!',
          invitationToken: rawToken,
        }),
      }
    );

    assert.equal(response.status, 503);

    const clientRecord = await Client.findOne({ email });
    const verificationRecord = await EmailVerification.findOne({
      clientId: clientRecord?._id,
    });

    assert.equal(clientRecord, null);
    assert.equal(verificationRecord, null);
  } finally {
    process.env.EMAIL_TRANSPORT = 'json';
  }
});

test('client without project access cannot retrieve activities', async () => {
  const response = await fetch(
    `${BASE_URL}/api/client/projects/${noAccessProject._id}/activities`,
    {
      headers: {
        Cookie: cookie,
      },
    }
  );

  assert.equal(response.status, 404);
});

test.after(async () => {
  try {
    global.fetch = originalFetch;

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }

    if (mongoose.connection.readyState === 1) {
      await Promise.all([
        Client.deleteMany({ email: testEmail }),
        User.deleteMany({
          _id: {
            $in: [
              freelancer?._id,
              otherFreelancer?._id,
            ].filter(Boolean),
          },
        }),
        Project.deleteMany({
          _id: {
            $in: [
              project?._id,
              revokedProject?._id,
              noAccessProject?._id,
              revocationProject?._id,
              otherProject?._id,
              concurrentProject?._id,
            ].filter(Boolean),
          },
        }),
        Deliverable.deleteMany({
          _id: {
            $in: [
              deliverable?._id,
              revokedDeliverable?._id,
              noAccessDeliverable?._id,
              revocationDeliverable?._id,
            ].filter(Boolean),
          },
        }),
        ProjectAccess.deleteMany({
          email: testEmail,
        }),
        Invitation.deleteMany({
          projectId: {
            $in: [
              project?._id,
              revokedProject?._id,
              noAccessProject?._id,
              revocationProject?._id,
              otherProject?._id,
              concurrentProject?._id,
            ].filter(Boolean),
          },
        }),
        Activity.deleteMany({
          projectId: {
            $in: [
              project?._id,
              revokedProject?._id,
              noAccessProject?._id,
              revocationProject?._id,
              otherProject?._id,
              concurrentProject?._id,
            ].filter(Boolean),
          },
        }),
      ]);
    }
  } finally {
    if (fileServer) {
      await new Promise((resolve) => fileServer.close(resolve));
    }

    if (originalAllowedFileHosts === undefined) {
      delete process.env.ALLOWED_DELIVERABLE_FILE_HOSTS;
    } else {
      process.env.ALLOWED_DELIVERABLE_FILE_HOSTS =
        originalAllowedFileHosts;
    }

    if (originalAllowPrivateFileHosts === undefined) {
      delete process.env.ALLOW_PRIVATE_DELIVERABLE_FILE_HOSTS;
    } else {
      process.env.ALLOW_PRIVATE_DELIVERABLE_FILE_HOSTS =
        originalAllowPrivateFileHosts;
    }

    if (originalMaxFileBytes === undefined) {
      delete process.env.MAX_DELIVERABLE_FILE_BYTES;
    } else {
      process.env.MAX_DELIVERABLE_FILE_BYTES = originalMaxFileBytes;
    }

    if (originalEmailTransport === undefined) {
      delete process.env.EMAIL_TRANSPORT;
    } else {
      process.env.EMAIL_TRANSPORT = originalEmailTransport;
    }

    if (originalEmailFrom === undefined) {
      delete process.env.EMAIL_FROM;
    } else {
      process.env.EMAIL_FROM = originalEmailFrom;
    }

    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }

    await mongoose.disconnect();
  }
});
