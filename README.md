# AI Job Application Tracker

Full-stack app: application tracking dashboard + AI-generated cover letters /
follow-up emails + scheduled nudges via Twilio, with a bulk-import pipeline
for job postings and drafts.

## Stack
- Backend: Node.js, Express, Prisma, PostgreSQL
- Queue/scheduling: Redis + BullMQ
- Notifications: Twilio
- AI: Anthropic, OpenAI, or Google Cloud Vertex AI (swappable, see `backend/src/services/aiService.js`)
- Frontend: React + Vite + Tailwind

## Prerequisites
- Node.js 18+
- A PostgreSQL database (local, Docker, or Cloud SQL)
- A Redis instance (local, Docker, or Memorystore)
- A Twilio account (Account SID, Auth Token, a sending number)
- An Anthropic or OpenAI API key (or Google Cloud account for Vertex AI)
- **For Vertex AI**: a Google Cloud service account with the Vertex AI User role enabled, and the Vertex AI API enabled in the Google Cloud project

## 1. Backend setup

```bash
cd backend
cp .env.example .env
# edit .env: DATABASE_URL, JWT_SECRET, REDIS_URL, TWILIO_*, AI_PROVIDER + key

npm install
npx prisma migrate dev --name init   # creates tables
npm run seed                          # optional: loads demo data
npm run dev                           # starts API on http://localhost:4000
```

In a **second terminal**, start the nudge worker (must run as a separate process):

```bash
cd backend
npm run worker
```

For local testing, set `NUDGE_DELAY_MS=30000` in `.env` (30s) instead of the
default 7 days, so you can see a nudge fire without waiting a week.

### Vertex AI (Google Cloud) setup

If you set `AI_PROVIDER=vertex` in `.env`, additional configuration is required:

1. **Create a service account** in Cloud Console:
   - Go to **IAM & Admin → Service Accounts → Create Service Account**.
   - Name it something like `job-tracker-ai`.
   - Grant it the role **Vertex AI User**.
   - Open the new service account → **Keys** tab → **Add Key → Create new key → JSON** → this downloads a `.json` file.

2. **Place the key file** in the backend directory:
   - Move the downloaded JSON file into `backend/` as `service-account-key.json`.
   - **Add `service-account-key.json` to `.gitignore`** (already included — this must never be committed).

3. **Enable the Vertex AI API**:
   - Go to **API Library** in Cloud Console.
   - Search for **Vertex AI API** and click **Enable**.

4. **Configure** `.env` with the following variables (already added to `.env.example`):

   ```
   AI_PROVIDER="vertex"
   GCP_PROJECT_ID="your-gcp-project-id"
   GCP_LOCATION="us-central1"
   GOOGLE_APPLICATION_CREDENTIALS="./service-account-key.json"
   VERTEX_MODEL="gemini-2.0-flash-001"
   ```

5. **Verify** the SDK can resolve credentials:
   - The `@google-cloud/vertexai` SDK uses **Application Default Credentials (ADC)**.
   - If `GOOGLE_APPLICATION_CREDENTIALS` is set, it will use that file.
   - If not set, it will fall back to the compute engine/default service account —
     which will fail in a local sandbox unless those credentials are explicitly granted.
   - The `backend/src/server.js` file includes a startup check that logs a clear warning
     if the credential path or project ID is missing, so you'll see the warning at
     `console.log` time if something is misconfigured.

## 2. Frontend setup

```bash
cd frontend
cp .env.example .env   # set VITE_API_BASE_URL if not http://localhost:5173
npm install
npm run dev             # starts on http://localhost:5173
```

Demo login (if you ran `npm run seed`): `demo@example.com` / `password123`

## 3. Local Postgres + Redis via Docker (optional, quickest path)

```bash
docker run -d --name jobtracker-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=ai_job_tracker -p 5432:5432 postgres:16
docker run -d --name jobtracker-redis -p 6379:6379 redis:7
```

Then set `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_job_tracker"`.

## API overview

| Method | Path | Description |
|---|---|---|
| POST | /auth/register | Create a user |
| POST | /auth/login | Get a JWT |
| GET | /applications | List current user's applications |
| POST | /applications | Create an application (schedules nudge) |
| GET | /applications/:id | Full detail incl. status history + drafts |
| PATCH | /applications/:id/status | Transition status (writes StatusHistory) |
| DELETE | /applications/:id | Delete an application |
| POST | /applications/:id/drafts | Generate an AI draft (cover_letter / follow_up_email) |
| PATCH | /applications/:id/drafts/:draftId/sent | Mark a draft as sent |
| POST | /import/postings | Bulk import job postings (`<id>,<from>,<to>,<type>,<description>` schema) |
| POST | /import/drafts | Bulk import drafts (`<id>,<jobId>,<type>,<contents>,<status>` schema) |

All routes except `/auth/*` and `/health` require `Authorization: Bearer <token>`.

### Example bulk import payload

```json
POST /import/postings
{
  "postings": [
    { "id": 1, "from": "2026-06-01", "to": "2026-06-30", "type": "full-time", "description": "Senior Backend Engineer - Python, Bengaluru" },
    { "id": 2, "from": "2026-06-10", "to": "2026-07-10", "type": "contract", "description": "Data Platform Engineer - streaming pipelines" }
  ]
}
```

```json
POST /import/drafts
{
  "drafts": [
    { "id": 1, "jobId": 1, "type": "cover_letter", "contents": "Dear Hiring Manager - I'm applying for...", "status": "draft" },
    { "id": 2, "jobId": 1, "type": "follow_up_email", "contents": "Following up on my application from June 12...", "status": "sent" }
  ]
}
```

See `ARCHITECTURE.md` for design decisions on status history and the import pipeline.