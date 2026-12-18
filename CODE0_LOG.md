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
**Outcome:** I can now explain the request flow from React to MongoDB and why the app has two IDs. Side findings: the README lists `PATCH /api/incidents/:id`, but the route is actually `PUT`, and `docs/EXPLAINED.md` shows the ID format as `INC-10` instead of `INC-0001`. I'll fix these in Task 2.