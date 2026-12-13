# ClientMirror

### One workspace. Clear progress. Happier clients.

ClientMirror is a client communication workspace designed for freelancers and agencies. It helps freelancers manage projects, share deliverables, track milestones, and collaborate with clients through a dedicated client portal.

Instead of scattered messages and confusing project updates, ClientMirror gives freelancers and clients one organized workspace.

---

## Features

### Freelancer Workspace
- Freelancer registration and login.
- Create, update and delete projects.
- Track project status.
- Manage project milestones.
- Upload and manage deliverable links.
- Monitor project activity.

### Client Portal
- Secure client registration and email verification.
- Invitation-based project access.
- Dedicated client dashboard.
- View project progress and milestones.
- Review project deliverables.
- Approve deliverables or request changes.
- View project activity.

### Security
- Password hashing.
- JWT-based authentication using HTTP-only cookies.
- Role-separated freelancer and client authentication.
- Project-level authorization.
- Invitation expiration and revocation.
- Client access revocation.
- Authenticated deliverable file proxy.
- Email verification.
- CSRF protection middleware (under review).

---

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, JavaScript, CSS |
| Build Tool | Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Email | Nodemailer |
| Security | Helmet, CORS, Express Rate Limit |
| UI | Lucide React, Framer Motion, Three.js |

---

## Project Structure

```text
clientmirror/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
└── README.md
```

---

## Getting Started

### Prerequisites

Install the following:

- Node.js
- npm
- MongoDB database
- Git

### 1. Clone the repository

```bash
git clone https://github.com/pandeyutkarsh092/clientmirror_project.git
cd clientmirror_project
```

### 2. Install frontend dependencies

```bash
cd client
npm install
```

### 3. Configure frontend environment

Create a `.env` file inside the `client` folder.

```env
VITE_API_URL=http://localhost:5000
```

### 4. Install backend dependencies

Open another terminal:

```bash
cd server
npm install
```

### 5. Configure backend environment

Create a `.env` file inside the `server` folder.

Use `server/.env.example` as your configuration reference.

Configure your MongoDB connection, JWT secrets, frontend URL and SMTP credentials.

Never commit your `.env` file or expose your credentials.

### 6. Start the backend

Use the development command defined in `server/package.json`.

### 7. Start the frontend

Use the development command defined in `client/package.json`.

The frontend and backend should now run locally.

---

## Testing

Run the backend test suite using the test script defined in `server/package.json`.

Frontend linting and production build commands are available in `client/package.json`.

---

## Security Notes

- Keep all environment secrets private.
- Use HTTPS in production.
- Configure a real SMTP provider.
- Keep underlying file storage private.
- Configure trusted frontend origins.
- Review production cookie, CSRF and rate-limit settings before deployment.

---

## Project Status

**Development: MVP implementation and production-readiness hardening in progress.**

Some deployment requirements, including real SMTP configuration and private storage provider configuration, must be completed before production launch.

---

## Vision

ClientMirror aims to make freelancer-client collaboration simpler, clearer and more professional.

**Build better relationships. Deliver better projects.**

---

## Author

Developed as an independent software project.

GitHub: https://github.com/pandeyutkarsh092 
