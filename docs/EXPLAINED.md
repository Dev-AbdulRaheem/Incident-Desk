# IncidentDesk: Under the Hood

This document provides a detailed walkthrough of how IncidentDesk works, from the frontend interactions to the database storage.

## Request Flow: The Journey of an Incident

When a user interacts with IncidentDesk, data follows a predictable path:

1.  **React (Client)**: A user fills out a form (e.g., `NewIncident.jsx`). The component validates the input locally using `validateIncident.js`.
2.  **Axios (API)**: If valid, the component calls a function in `api/incidents.js`, which uses a pre-configured `client.js` instance to send an HTTP request (e.g., `POST /api/incidents`) to the server.
3.  **Express (Server)**:
    -   The request hits `server.js`, which uses `app.js` to route it.
    -   `incidentRoutes.js` matches the path and method.
    -   `validate.js` middleware runs the request body against a **Zod schema** in `incidentValidators.js`.
    -   If valid, `incidentController.js` takes over.
4.  **Business Logic & MongoDB**:
    -   The controller talks to `models/Incident.js` (Mongoose).
    -   For new incidents, it uses `utils/incidentId.js` to increment a counter in the database and generate a human-readable ID (e.g., `INC-10`).
    -   The record is saved to MongoDB.
5.  **Response**: The server sends the new incident JSON back to the client. React updates its state and navigates the user to the detail page.

## Key Design Decisions

### 1. State Machine for Statuses
Incidents can't just jump to any status. We use a "Next Legal Step" approach defined in `statusTransitions.js`. For example, an incident must be `acknowledged` before it can be `resolved`. This prevents data inconsistency and ensures a formal workflow.

### 2. The Timeline Pattern
Instead of just updating the status, we record every change as an "Update" in an array inside the Incident document. This provides an audit trail of who did what and when.

### 3. Zod for Schema Validation
We use Zod on the server to ensure that the data entering our database is exactly what we expect. This acts as a powerful type-safe guardrail, preventing malformed requests from causing server crashes or data corruption.

### 4. Separate "Counter" Collection
MongoDB doesn't have auto-incrementing IDs like SQL. We maintain a separate `Counter` collection to safely generate sequential incident numbers even under high concurrency.

---

## Technical Interview Q&A

**1. How do you handle database connectivity in this app?**
We use Mongoose in `config/db.js` to connect to MongoDB. It uses a singleton pattern where the connection is established once when the server starts.

**2. What is the benefit of using Vite over Create React App?**
Vite uses ES modules for extremely fast development startups (HMR) and optimized Rollup builds for production, whereas CRA is slower and now deprecated.

**3. How is error handling centralized on the server?**
We use an `errorHandler.js` middleware at the end of the Express stack. Any error caught in a controller is passed to `next(err)`, where this middleware formats it and sends a consistent JSON response.

**4. Why use a separate `api/client.js` for Axios?**
It allows us to set a `baseURL` and interceptors in one place, making it easier to handle global errors or inject headers (like auth tokens) in the future.

**5. How does the app prevent "Illegal Status Transitions"?**
The `validateStatusTransition` utility checks the current status against allowed next statuses. This is enforced both on the UI (hiding buttons) and the server (rejecting invalid updates).

**6. What is the role of the `Counter` model?**
It stores a single integer that we increment using `findOneAndUpdate` with `$inc`. This ensures we get a unique, sequential number for every incident without collisions.

**7. How do you handle CORS in a MERN stack?**
We use the `cors` middleware in `app.js`, configured to only allow requests from our frontend's origin (defined in `.env`).

**8. Why use `Zod` instead of just Mongoose validation?**
Zod validates the *request body* before it even touches our logic. Mongoose validates the *document* before it touches the database. Zod provides better error messages for API consumers.

**9. How are React routes managed?**
We use `react-router-dom` in `App.jsx` with a central `Layout` component that uses `<Outlet />` to render child pages.

**10. How does the "Search" feature work?**
The server uses a Case-Insensitive Regex (safely escaped) to search both the `title` and `description` fields in the MongoDB collection.

**11. What is the purpose of `seed.js`?**
It's a utility script that wipes the database and inserts mock data, allowing developers to start with a populated UI immediately.

**12. How do you ensure the UI is responsive?**
We use CSS Grid and Flexbox with media queries in `index.css`. For example, the incident list switches from a grid layout to a single column on mobile.

**13. How are dates handled for the timeline?**
Mongoose automatically adds `createdAt` and `updatedAt` timestamps. On the client, we use `Intl.DateTimeFormat` in `utils/format.js` to display them in a human-readable way.

**14. What happens if the MongoDB connection fails?**
The server will log the error and process will exit (or fail to start), as the app cannot function without its primary data store.

**15. How would you add Authentication to this project?**
I would add a `User` model, an `/api/auth` route for login, and a middleware to verify JWT tokens on protected incident routes.
