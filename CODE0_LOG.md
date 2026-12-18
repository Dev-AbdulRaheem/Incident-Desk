# Code0 Development Log

## Task 1: Understanding the incident-creation flow
**Goal:** Understand the full path of "create incident" before changing anything.
**Prompt:** "Explain how creating a new incident works end to end, from the form in NewIncident.jsx through the API layer, route, validation middleware, controller and Mongoose model to the database. Mention the files involved and how the incident ID is generated." (Code0 Chat, OpenRouter free model)
**What Code0 did:** Searched the repo and read about 10 files (NewIncident.jsx, api/incidents.js, routes, validators, controller, incidentId.js, Incident and Counter models). It returned a file-by-file walkthrough and a flow summary, including that there are two IDs: the MongoDB `_id` and the human-readable `INC-0001`.
**What I verified myself:**
- Opened `incidentRoutes.js` and confirmed `POST /` runs `validate({ body: createSchema })` before `createIncident`.
- Opened `incidentController.js` and confirmed new incidents always start as `open`, get an initial "Incident reported." comment, and return 201.
- Opened `incidentId.js` and confirmed it uses `findOneAndUpdate` with `$inc` and `upsert`, pads the number to 4 digits, and retries after a duplicate-key error (code 11000).
- Found a small oversimplification: Code0 said it "retries", but the code retries only once; a second failure is passed to the error handler.
- Created a new incident in the running app. The page showed the readable ID `INC-0011`, while the browser URL used the MongoDB ObjectId (`/incidents/6b228fca04b1b95c96af211d`), which matches Code0's explanation of the two IDs.
**Outcome:** I can now explain the request flow from React to MongoDB and why the app has two IDs. Side findings: the README lists `PATCH /api/incidents/:id`, but the route is actually `PUT`, and `docs/EXPLAINED.md` shows the ID format as `INC-10` instead of `INC-0001`.
## Task 2: Documentation audit (README vs. code)
**Goal:** Find places where README.md didn't match the implementation.
**Prompt:** "Audit README.md only against the code in server/ and client/src. Do not run shell commands and do not edit files..." (Code0 Chat, OpenRouter free model, read-only)
**What Code0 did:** Compared the README with the code and reported four mismatches: a non-existent "Close" status in the lifecycle description, "Auth (stubs)" in the middleware list, `PATCH` instead of `PUT` for editing incidents, and the ID example `INC-42` instead of the zero-padded `INC-0001` format.
**What I verified myself:**
- Checked `incidentRoutes.js`: the edit route is `router.put('/:id')`, so the README's `PATCH` was wrong.
- Checked `incidentId.js`: IDs are padded to 4 digits with `padStart(4, '0')`.
- Checked `statusTransitions.js`: the statuses are open, investigating and resolved, with no "Close" status.
- Checked the `middleware/` folder: only errorHandler, notFound and validate exist, so no auth middleware.
- Noticed that Code0 quoted line numbers for files it had not opened in that run, so I treated the line numbers as unreliable and checked the files directly.
**Outcome:** All four findings were correct. I fixed them in README.md and also corrected two matching errors in docs/EXPLAINED.md (the "acknowledged" status and the ID format).