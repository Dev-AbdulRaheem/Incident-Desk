# IncidentDesk

A MERN-stack incident tracker for engineering and DevOps teams. Report production issues, move them through a defined status lifecycle, and keep a timeline of every update in one place.

## The problem

When something breaks in production, reports end up scattered across chats and emails, and nobody knows what is urgent, who owns it or whether it is fixed. IncidentDesk gives a team one place to log incidents, set severity, assign an owner, track progress and see an overview.

## Features

- **Dashboard**: totals, counts by status and severity, open critical incidents and mean time to resolve.
- **Incident list**: filter by status, severity and service, search by title or description, sort, and paginate. All done on the server.
- **Incident details**: full information plus a timeline of comments and status changes, each with author and time.
- **Status lifecycle enforced on the server**: `open → investigating → resolved`, and a resolved incident can be reopened (`resolved → open`). Skipping a step (for example `open → resolved`) is rejected with a 400 error and a clear message.
- **Readable IDs**: every incident gets an ID like `INC-0001`, generated with an atomic counter in MongoDB.
- **Validation and error handling**: client-side checks, Zod validation on the server and one consistent JSON error format.
- **Create, edit and delete** incidents, and add comments to the timeline.
- **Responsive UI** for desktop and mobile.

## Tech stack

- **Frontend:** React 18, Vite, React Router, Axios
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB
- **Validation:** Zod (server), custom validation (client)
- **Testing:** Jest, Supertest, mongodb-memory-server

## Architecture

```text
client/ (Vite + React)
  src/api/          Axios instance and API call functions
  src/components/   Reusable UI pieces (Badge, Field, Layout)
  src/pages/        Dashboard, IncidentList, NewIncident, IncidentDetail
  src/utils/        Constants, formatting, client-side validation

server/ (Node + Express)
  app.js            Express app (routes, CORS, middleware)
  server.js         Connects to MongoDB and starts the server
  src/models/       Mongoose schemas: Incident, Counter
  src/routes/       Route definitions
  src/controllers/  Request handlers and business logic
  src/validators/   Zod schemas
  src/middleware/   Zod validation, 404 handler and error handler
  src/utils/        Status transition rules, ID generator, constants
  src/seed/         Sample data script
  tests/            Jest + Supertest tests
```

Request flow: React form → Axios → Express route → Zod validation middleware → controller → Mongoose model → MongoDB. A deeper walkthrough is in [docs/EXPLAINED.md](docs/EXPLAINED.md).

## Setup

Prerequisites: a recent Node.js (18 or newer) and MongoDB running locally (or a MongoDB Atlas connection string).

### 1. Environment variables

Create `server/.env` from the example (`copy server\.env.example server\.env` on Windows, `cp server/.env.example server/.env` on macOS/Linux):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/incidentdesk
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```

Create `client/.env` from its example:

```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Install

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Seed sample data (optional but recommended)

```bash
cd server
npm run seed
```

## Run the application

Use two terminals.

```bash
# Terminal 1: API on http://localhost:5000
cd server
npm run dev

# Terminal 2: web app on http://localhost:5173
cd client
npm run dev
```

## Run the tests

```bash
cd server
npm test
```

Tests use an in-memory MongoDB, so they do not touch your real data.

## API

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/incidents` | List incidents (`status`, `severity`, `service`, `search`, `sort`, `page`, `limit`) |
| `POST` | `/api/incidents` | Create an incident |
| `GET` | `/api/incidents/stats` | Dashboard statistics |
| `GET` | `/api/incidents/:id` | Get one incident with its timeline |
| `PUT` | `/api/incidents/:id` | Edit title, description, service, severity, assignee |
| `PATCH` | `/api/incidents/:id/status` | Change status (only valid transitions allowed) |
| `POST` | `/api/incidents/:id/updates` | Add a comment to the timeline |
| `DELETE` | `/api/incidents/:id` | Delete an incident |

Errors use one format: `{ "message": "...", "errors": [{ "field": "...", "message": "..." }] }`.

## Screenshots

### Dashboard
![Dashboard](.screenshots/dashboard.png)

### Incident list with filters
![Incident list](.screenshots/list.png)

### Report a new incident
![Report incident form](.screenshots/incident_report.png)

### Incident details
![Incident details](.screenshots/incident.png)

### Incident timeline
![Incident timeline](.screenshots/incident_timeline.png)

## AI Development Experience

I used **Code0** (VS Code extension) for understanding and reviewing the codebase, with OpenRouter as its AI provider. Code0 reads the repository before answering, which made it useful for tracing how features work and for auditing my docs against the code. I checked everything it told me against the source files myself. The full log, with prompts, what Code0 did and what I verified, is in [CODE0_LOG.md](CODE0_LOG.md).

Other AI tools: the initial project scaffold was generated with Cursor and the UI redesign with Trae. I ran the app, tested it and reviewed the code afterward.

### Code0 tasks

1. **Understanding the create-incident flow.** Asked Code0 to trace a new incident from the React form to MongoDB. Verified its claims in the route, controller and ID generator, and in the running app (readable `INC-0011` vs the MongoDB id in the URL).
2. **Documentation audit.** Asked Code0 to compare this README against the code. It found four mismatches (a non-existent "Close" status, "Auth (stubs)", `PATCH` instead of `PUT`, and the ID format). I confirmed each in the source and fixed them.
3. **Plan, then build tests.** Had Code0 plan and write Jest/Supertest tests for `PUT /api/incidents/:id` (success, 404, validation error). It fixed three of its own first-run failures; I tightened a weak assertion, added a database check and ran the full suite.
<!-- Add Tasks 3-5 here as you complete them -->

## Known limitations

- No authentication: the "author" of a comment or status change is typed in manually.
- No file attachments, and no email or Slack notifications.
- Automated tests cover the API only; the React UI is tested manually.
- Deleting an incident is permanent (no soft delete).