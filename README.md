# Get Idea frontend

The frontend is a separate Next.js App Router application. It reads and writes
only through the FastAPI backend; it does not fabricate analysis results or
persist authentication tokens in browser storage.

## Requirements

- Node.js 24+
- npm
- The Get Idea backend running and reachable from the browser

## Configure and run

From `frontend\` in PowerShell:

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

By default, the API client uses `http://localhost:8000`. Set
`NEXT_PUBLIC_API_BASE_URL` in `.env.local` if the backend uses another origin.
For local cookie authentication, open the frontend at `http://localhost:3000`
and keep the API host as `localhost` (do not mix `localhost` and
`127.0.0.1`). The backend must allow credentialed CORS requests from the
frontend origin.

Open `http://localhost:3000`. New users can register from the sign-in page.

## Checks

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

## API and data behavior

- Session cookies are sent with `credentials: "include"`; the application does
  not read or store the HttpOnly cookie.
- Mutating authenticated requests retrieve the backend CSRF token and send it
  as `X-CSRF-Token`.
- Analysis, SEO, content, and structure views use the backend's saved records.
  The "Analyze saved data" job does not initiate a crawl.
- Crawls are explicit user actions. Competitor profiles and comparisons do not
  automatically crawl competitor websites.
- The backend exposes job history per website, so the Jobs view asks for a
  website instead of implying that a global jobs feed exists.
- SEO values are Get Idea audit health measures, not Google/search ranking
  predictions. Unsupported account settings are labeled as unavailable.
