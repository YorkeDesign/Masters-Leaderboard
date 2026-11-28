# Masters Tournament Live Leaderboard

A mobile-first live dashboard showing hole-by-hole cumulative scoring for the top 10 players at the Masters Tournament. The hero element is a line chart plotting score-to-par progression for a single round or across all 72 holes, with the leaderboard beside it as the chart's legend, updating every 30 seconds during tournament play. A projection mode turns it into a dark, full-height display for a TV or projector.

---

## Screenshot

No screenshot is committed yet (`docs/screenshot.png` does not exist). Run the app locally to see the live UI.

---

## Features

- **Cumulative score chart** - each top-10 player's score-to-par journey. A round selector switches between a single round and "All 72 Holes" (offered once more than one round has data); the single-round view shows the tournament total. Linear or curved lines, grid lines at every score value with mirrored integer Y-axis labels, and tied players' lines spread by a line-width so all stay visible. The leader's line is bolded; hover/tap any point to see individual scores.
- **Stable player colors** - the top 20 active players get a permanent color on first load, so a line keeps its color as positions change. Track data is fetched for the top 20 across all four rounds; players with no hole changes draw flat, and a missing track falls back to the leaderboard total.
- **Leaderboard as legend** - the leaderboard sits inside the chart card as a sidebar: color dot matching the line, position, player, total-to-par and holes completed (Thru). Color-coded scores (green under, red over).
- **Highlights panel** - leader card and biggest movers (position changes with arrows). Hidden in projection mode.
- **Projection mode** - dark theme locked to viewport height, a classic Masters line palette or a vivid one with glow, a background color picker, browser fullscreen, and 16:9 or 4:3 popup windows. Choices persist in `localStorage`.
- **Auto-refresh** — polls every 30 seconds during active rounds with a subtle pulse indicator.
- **Demo mode** — realistic mock data included so the app works at any time of year.
- **Masters aesthetic** — Augusta National green palette, Georgia serif headings, cream background, editorial feel.

---

## Quick Start

### Prerequisites

- Node.js 18+
- npm 9+

### Install

```bash
cd Masters-Leaderboard
npm install
```

### Run with demo data (works any time)

```bash
# Terminal 1 — frontend
npm run dev

# Open http://localhost:5173
```

Mock data is enabled by default (`VITE_USE_MOCK_DATA=true` in `.env.local` — create this file or see below).

### Run with live Masters feeds (tournament week only)

```bash
# Create env files
echo "VITE_USE_MOCK_DATA=false" > .env.local
echo "USE_MOCK=false" > proxy/.env

# Terminal 1 — proxy server
npm run proxy

# Terminal 2 — frontend
npm run dev
```

---

## Switching Between Mock and Live Data

| Setting | Effect |
|---------|--------|
| `VITE_USE_MOCK_DATA=true` | Frontend uses built-in mock data (no proxy needed) |
| `VITE_USE_MOCK_DATA=false` + proxy running | Frontend fetches from proxy → Masters.com |
| `USE_MOCK=true` (proxy env) | Proxy serves its own mock payload |

---

## Project Structure

```
Masters-Leaderboard/
├── proxy/                    # Express CORS proxy (Node.js)
│   ├── index.ts             # Server — fetches & caches Masters.com feeds
│   └── tsconfig.json
├── functions/api/leaderboard.ts  # Cloudflare Pages Function (production proxy)
├── .github/workflows/deploy.yml  # Build + deploy to Cloudflare Pages on push to main
├── src/
│   ├── types/masters.ts     # TypeScript interfaces (raw + normalized)
│   ├── config/api.ts        # Endpoints, intervals, hole names, colors
│   ├── hooks/useLeaderboard.ts  # Data fetching + polling hook
│   ├── utils/
│   │   ├── normalize.ts     # Transforms raw feed data to app types
│   │   └── format.ts        # Score display helpers (E, -4, +2, etc.)
│   ├── data/mockData.ts     # Realistic Round 2 mock tournament data
│   └── components/
│       ├── Header.tsx       # Tournament header with refresh controls
│       ├── ScoreChart.tsx   # Recharts line chart (hero element)
│       ├── LeaderboardTable.tsx
│       ├── BiggestMovers.tsx
│       └── TournamentOffline.tsx
├── docs/
│   └── DATA-PIPELINE-RESEARCH.md
└── CLAUDE.md
```

---

## Data Source

**Masters.com public JSON feeds** — the same data powering the official website, accessed directly with no API key required.

| Endpoint | Purpose |
|----------|---------|
| `/scores/feeds/2026/scores.json` | Full leaderboard with positions and round totals |
| `/scores/feeds/2026/track/{id}.json` | Hole-by-hole scoring for a player |

See [`docs/DATA-PIPELINE-RESEARCH.md`](docs/DATA-PIPELINE-RESEARCH.md) for full source evaluation and alternatives considered.

### Why a proxy?

Masters.com sets CORS headers that block browser-direct requests. The lightweight Express proxy (`proxy/index.ts`) fetches server-side and includes a 15-second in-memory cache to avoid rate limiting.

---

## Deployment

### Cloudflare Pages (recommended)

The app is deployed on Cloudflare Pages with the proxy running as a Pages Function at `/api/leaderboard` — no separate server needed.

**One-time setup:**

```bash
# Authenticate with Cloudflare (opens browser)
npx wrangler login

# Create the Pages project and deploy
npx wrangler pages deploy dist --project-name=masters-leaderboard
```

**Subsequent deploys:** pushing to `main` runs `.github/workflows/deploy.yml`, which builds and deploys with wrangler. It needs a `CLOUDFLARE_API_TOKEN` repository secret. To deploy by hand instead:

```bash
npm run build
npx wrangler pages deploy dist --project-name=masters-leaderboard
```

The `functions/api/leaderboard.ts` file is automatically compiled and deployed as a Cloudflare Pages Function. It runs at the same domain as the frontend, so no CORS or proxy URL configuration is needed.

**How it works:**
- In development: Vite proxies `/api/*` to `localhost:3001` (the Express proxy)
- In production: Cloudflare Pages serves `/api/leaderboard` from `functions/api/leaderboard.ts`

### Local development (Express proxy)

```bash
# Terminal 1 — proxy server
npm run proxy

# Terminal 2 — frontend (proxies /api → localhost:3001 automatically)
npm run dev
```

---

## Limitations & Caveats

- **Seasonal data** — Masters.com feeds are only live during tournament week (typically the second week of April). For the rest of the year, use mock data.
- **Unofficial** — these are undocumented public endpoints, not an official API. The URL pattern may change year-to-year (update `MASTERS_YEAR` in `proxy/index.ts` and `src/config/api.ts`).
- **Rate limiting** — unknown rate limits apply. The proxy caches for 15 seconds and the frontend polls every 30 seconds; this is conservative and should be fine for personal use.
- **No SLA** — treat this as best-effort live data.

---

## Tech Stack

| | |
|--|--|
| Frontend | React 18 + TypeScript + Vite |
| Charting | Recharts |
| Styling | TailwindCSS |
| Hosting | Cloudflare Pages |
| API | Cloudflare Pages Functions |
| Local proxy | Express + tsx |

---

*Unofficial fan project. Not affiliated with Augusta National Golf Club or the Masters Tournament.*
