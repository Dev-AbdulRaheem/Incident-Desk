# IncidentDesk

IncidentDesk is a lightweight, internal incident tracking system for Engineering and DevOps teams. It provides a central place to report production issues, track their resolution through a formal status lifecycle, and maintain a timeline of updates.

## Features

- **Dashboard**: High-level view of incident counts by severity and average resolution time.
- **Incident Queue**: Filterable list of all incidents with server-side search and sorting.
- **Detailed Timeline**: Every status change and comment is recorded with a timestamp and author.
- **Strict Lifecycle**: Managed status transitions (e.g., you can't Close an incident without Resolving it first).
- **Auto-ID**: Incidents are automatically assigned human-readable IDs like `INC-42`.
- **Responsive UI**: Clean, modern interface designed for both desktop monitoring and mobile quick-checks.

## Tech Stack

- **Frontend**: React 18, Vite, React Router 6, Axios.
- **Backend**: Node.js, Express, MongoDB with Mongoose.
- **Validation**: Zod (Backend), Custom validation logic (Frontend).
- **Testing**: Jest, Supertest, MongoDB Memory Server for integration tests.

## Architecture

```text
client/ (Vite + React)
  |-- src/api/         # Axios instance and API call definitions
  |-- src/components/  # Reusable UI components (Badges, Fields, Layout)
  |-- src/pages/       # View components (Dashboard, List, Detail, New)
  |-- src/utils/       # Constants, formatting, and client-side validation

server/ (Node + Express)
  |-- src/models/      # Mongoose schemas (Incident, Counter)
  |-- src/routes/      # Express route definitions
  |-- src/controllers/ # Request handlers and business logic
  |-- src/middleware/  # Auth (stubs), error handling, and Zod validation
  |-- src/seed/        # Database seeding script
```

## Setup

### Environment Variables

1. Create `server/.env` based on `server/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/incidentdesk
   CLIENT_ORIGIN=http://localhost:5173
   ```
2. Create `client/.env` based on `client/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

### Installation & Run

1. **Install dependencies**:
   ```bash
   # In root
   cd server && npm install
   cd ../client && npm install
   ```
2. **Seed the database** (optional):
   ```bash
   cd server
   npm run seed
   ```
3. **Start the development servers**:
   - Terminal 1 (Server): `cd server && npm run dev`
   - Terminal 2 (Client): `cd client && npm run dev`

### Testing

Run the server integration tests:
```bash
cd server
npm test
```

## API Table

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/incidents` | List incidents (supports ?status, ?severity, ?search, etc.) |
| `POST` | `/api/incidents` | Create a new incident |
| `GET` | `/api/incidents/stats` | Get dashboard statistics |
| `GET` | `/api/incidents/:id` | Get incident details with timeline |
| `PATCH` | `/api/incidents/:id` | Update incident fields (title, description, etc.) |
| `PATCH` | `/api/incidents/:id/status` | Advance incident status |
| `POST` | `/api/incidents/:id/updates` | Add a comment to the timeline |
| `DELETE` | `/api/incidents/:id` | Remove an incident |

## Known Limitations

- **Authentication**: Currently lacks a login system; "Author" is prompted as a text field.
- **File Uploads**: No support for attaching logs or screenshots yet.
- **Notifications**: No email or Slack integration.

## Screenshots

*(Placeholder for UI screenshots)*

## AI Development Experience (Code0)

*(Placeholder for AI agent workflow insights)*

## Code0 Tasks

*(Placeholder for future automated tasks)*
