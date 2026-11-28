# Masters Tournament Live Leaderboard — CLAUDE.md

Harvest approval: gated

## Project Overview

A mobile-first live dashboard showing hole-by-hole cumulative scoring for the top 10 players at the Masters Tournament. The hero element is a line chart showing score-to-par progression for one round or all 72 holes, with the leaderboard inside the chart card as its legend, a biggest-movers section, and a dark projection mode.

## Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Frontend | React 18 + TypeScript + Vite | Fast dev experience, strong typing |
| Charting | Recharts | React-native, lightweight, great line chart support |
| Styling | TailwindCSS | Utility-first, easy responsive design |
| Proxy | Express (dev) | Simple CORS proxy; swap to Cloudflare Worker for prod |
| Data | Masters.com public JSON feeds | Free, real-time, no API key |

## Data Pipeline Architecture

```
Masters.com feeds (masters.com/en_US/scores/feeds/2026/*)
       │
       │  (server-side fetch — avoids CORS)
       ▼
Express proxy (proxy/index.ts)
  - GET /api/leaderboard  → combines scores.json + top-20 track data, all rounds (functions/api/leaderboard.ts does the same in production)
  - GET /api/health       → uptime check
  - In-memory cache (15s TTL)
       │
       │  (single combined JSON)
       ▼
React frontend (src/)
  - useLeaderboard hook (polls every 30s)
  - normalizeLeaderboard() + normalizeTrackData()
  - ScoreChart (Recharts LineChart)
  - LeaderboardTable
  - BiggestMovers
```

## Project Structure

```
Masters-Leaderboard/
├── proxy/
│   ├── index.ts          # Express CORS proxy
│   └── tsconfig.json
├── src/
│   ├── types/
│   │   └── masters.ts    # All TypeScript interfaces
│   ├── config/
│   │   └── api.ts        # Endpoints, intervals, mock flag
│   ├── hooks/
│   │   └── useLeaderboard.ts
│   ├── utils/
│   │   ├── normalize.ts  # Data normalization from Masters feed format
│   │   └── format.ts     # Score display helpers (E, +3, -2, etc.)
│   ├── data/
│   │   └── mockData.ts   # Realistic mock tournament data
│   ├── components/
│   │   ├── Header.tsx
│   │   ├── ScoreChart.tsx
│   │   ├── LeaderboardTable.tsx
│   │   ├── BiggestMovers.tsx
│   │   └── TournamentOffline.tsx
│   └── App.tsx
├── docs/
│   └── DATA-PIPELINE-RESEARCH.md
├── CLAUDE.md
├── README.md
└── package.json
```

## Design System

### Colors (Masters-inspired)
```
--masters-green:      #006747   (Augusta National green — primary)
--masters-dark-green: #004D35   (dark variant for hover/focus)
--masters-light-green:#E8F5E9   (backgrounds, subtle tints)
--masters-gold:       #FFD700   (flag yellow, accents)
--masters-cream:      #FDF8F0   (page background)
--masters-red:        #C41E3A   (over par)
--text-primary:       #1A1A1A
--text-muted:         #6B7280
```

### Typography
- Headings: Georgia (serif) — editorial, classic feel
- Data/UI: Inter or system-ui (sans-serif) — clean, readable

### Breakpoints
- Mobile-first: default styles target 375px
- `sm`: 640px  
- `md`: 768px  
- `lg`: 1024px

## Key Conventions

- **Score display**: negative = under par (show in green as `-4`), zero = `E`, positive = over par (show in red as `+2`)
- **Position ties**: prefix with `T` — e.g., `T3` for tied 3rd
- **Thru**: show hole number (1–18), or `F` for finished, or `-` for not started
- **Chart Y-axis**: inverted (lower score = higher on chart) — standard golf convention
- **Mock data toggle**: set `VITE_USE_MOCK_DATA=true` in `.env.local` or `USE_MOCK=true` for the proxy

## Running Locally

```bash
# Install all dependencies
npm install

# Start frontend (port 5173)
npm run dev

# Start proxy server (port 3001) — in a separate terminal
npm run proxy

# Build for production
npm run build
```

## Environment Variables

```bash
# Frontend (.env.local)
VITE_USE_MOCK_DATA=true          # Use mock data (default: true)
VITE_PROXY_URL=http://localhost:3001  # Proxy base URL

# Proxy (proxy/.env)
USE_MOCK=true                    # Proxy serves mock data
PORT=3001
MASTERS_YEAR=2026
```

## Development Rules

- **Always commit and push after completing changes.** The site auto-deploys to Cloudflare Pages via GitHub Actions on push to `main`. Local-only changes are not visible to users — always commit and push when work is done.

## Data Source Notes

- Masters.com feeds are only active during tournament week (Thu–Sun of Masters week)
- The year in the feed URL must match the current tournament year
- No official documentation — endpoints reverse-engineered from the official site
- See `docs/DATA-PIPELINE-RESEARCH.md` for full source evaluation

## Harvestry research vault

This project consumes curated research from Harvestry via the `harvestry` MCP
server. Context: `personal` (personal | fiso). Harvestry project
name: `Masters-Leaderboard`.

The boundary:

- Harvestry curates. Items get captured + triaged + harvested + briefed there.
  We never write items / edges / project schema from this repo.
- We consume. Read tools (`get_project_brief`, `search_inbox`, `get_item`,
  `get_triage`, `get_harvested_updates`, `find_similar_items`, `graph_neighbors`)
  pull research into our context. `get_harvested_updates` is how you spot that a
  tool you referenced last month just shipped a v2 or picked up a critique;
  `list_recent_harvests` is the fleet-wide version - "what changed across my
  whole vault since I last looked."
- We close the loop with one write tool: `mark_item_actioned` (referenced /
  tasked / implemented / rejected / reverted) so the iOS Project Detail view +
  the Curator agent can see what we did with each item.

Default workflow when starting a session:

1. `get_project_brief({ context: "personal", project_name: "Masters-Leaderboard" })`
   to read the latest curated brief.
2. Decide which suggested directions are worth actioning right now.
3. For items I'm using as background: `mark_item_actioned({ ..., action:
   "referenced" })`. For items I'm opening as work: `mark_item_actioned({ ...,
   action: "tasked", ref_url: "<issue or PR url>" })`.
4. Implement inside this repo (commits, PRs, tests). When the work ships:
   `mark_item_actioned({ ..., action: "implemented", ref_url: "<commit sha or
   release URL>" })`.

Never call `mark_item_actioned` for actions I haven't actually taken. The
lifecycle ledger is what closes the user's "into the void" feeling.

The `surface-innovation` skill (installed globally via Yorke-Claude-Setup) adds
*proactive* surfacing on top of these pull tools. Producer-side reference:
Harvestry repo `docs/integrations/consuming-harvestry-from-projects.md`.


## Operations reporting (hardware + services)

**Reports to: hardware-planning (direct)**

This project reports to the central **hardware-planning** repo, which plans one
shared fleet and one wallet across the whole portfolio. Two living docs:

| Doc | Covers | Convention |
|---|---|---|
| `docs/hardware-requirements.md` | Compute, storage, backups, devices this project needs **now and next** | `/Users/simonyorke/Projects/repos/hardware-planning/requirements-guide.md` |
| `docs/services.md` | Subscriptions, vendors, fees, and free tiers with a ceiling | `/Users/simonyorke/Projects/repos/hardware-planning/services-guide.md` |

- **Both are trajectory-first.** Report what is needed now *and* what will be
  needed and roughly when. A doc that only describes today has under-reported -
  the planner budgets ahead of the need.
- **Update them in the same commit as the change that moves a requirement**:
  new always-on process, storage or dataset jump, new device, new vendor or API,
  plan change, trial started, or a scope decision that changes either.
- **Run `/ops-review` at the first session of the week** in this repo. The
  central `/ops-sweep` catches anything missed.
- **Never record credentials** in `docs/services.md` - vendor, plan, cost,
  currency, cycle, dates, owner, and a payment-method *label* only. Nothing from
  `.env`.
- **Never sign up, start a trial, enter payment details, or cancel a service.**
  Recommend it in the doc; Simon acts.
- Out of scope: **BOM hardware** for hardware-design projects (motors, boards,
  electronics) is project BOM, not fleet. **Fiso-provided** hardware and
  services are excluded entirely.

## Harvest ingest (portfolio standard, 2026-09-07)

`Harvest approval:` at the top of this file governs Harvestry-sourced changes (`gated`: proposals wait for Simon to set `status: approved`; `autonomous`: this project implements them itself, one per run). The daily `daily-harvest-ingest` task runs the global `harvest-ingest` skill here: it works this project's Harvestry queue, records every verdict in the vault and in `docs/harvest/YYYY-MM-DD-harvest.md`, and writes an implementation proposal per adoptable capture into `docs/harvest/proposals/`. `TASKS.md` carries "Harvest proposals awaiting approval: N" and sessions say that number at start. Procedure: `~/.claude/skills/harvest-ingest/SKILL.md`.
