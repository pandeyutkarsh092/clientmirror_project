# ClientMirror

ClientMirror is a project and client management app with a React/Vite frontend and an Express/MongoDB API.

## Requirements

- Node.js and npm
- MongoDB running locally or a MongoDB connection URI

## Setup

Create local environment files from the examples:

```powershell
Copy-Item .\server\.env.example .\server\.env
Copy-Item .\client\.env.example .\client\.env
```

Set a private, sufficiently long value for `JWT_SECRET` in `server\.env`. Never commit `.env` files or share their values.

Install dependencies in each application directory:

```powershell
Set-Location .\server
npm install
Set-Location ..\client
npm install
```

Start the backend and frontend in separate terminals from the repository root:

```powershell
Set-Location .\server
npm run dev
```

```powershell
Set-Location .\client
npm run dev
```

The frontend runs at `http://localhost:5173` and the API at `http://localhost:5000`.

## API

Milestone endpoints are available under `/api/projects/:projectId/milestones`. All milestone routes require authentication and verify project ownership.
