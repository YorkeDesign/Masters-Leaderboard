/**
 * Masters Leaderboard CORS Proxy
 *
 * Fetches data from Masters.com public feeds and returns a combined payload
 * to the frontend, bypassing CORS restrictions.
 *
 * GET /api/leaderboard  — combined scores + top-10 track data
 * GET /api/health       — uptime check
 *
 * Run with: npm run proxy
 * Set USE_MOCK=true to serve mock data (default when feeds are unavailable)
 */

import express from 'express'
import cors from 'cors'

const app = express()
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001
const MASTERS_YEAR = process.env.MASTERS_YEAR ?? '2026'
const USE_MOCK = process.env.USE_MOCK === 'true'

const SCORES_URL = `https://www.masters.com/en_US/scores/feeds/${MASTERS_YEAR}/scores.json`
const TRACK_URL = (playerId: string) =>
  `https://www.masters.com/en_US/scores/feeds/${MASTERS_YEAR}/track/${playerId}.json`

// ─── Simple in-memory cache ───────────────────────────────────────────────────

interface CacheEntry<T> {
  data: T
  timestamp: number
}

const cache = new Map<string, CacheEntry<unknown>>()
const CACHE_TTL_MS = 15_000 // 15 seconds

function getCached<T>(key: string): T | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined
  if (!entry) return null
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    cache.delete(key)
    return null
  }
  return entry.data
}

function setCached<T>(key: string, data: T): void {
  cache.set(key, { data, timestamp: Date.now() })
}

// ─── Fetch helpers ────────────────────────────────────────────────────────────

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; MastersLeaderboard/1.0)',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`)
  return res.json() as Promise<T>
}

// ─── Mock data ────────────────────────────────────────────────────────────────
// Inline minimal mock so the proxy works standalone without importing src/ files

function buildMockResponse() {
  return {
    scores: {
      tournament: {
        id: 'masters2026',
        name: 'The Masters Tournament',
        year: 2026,
        current_round: 2,
        status: 'active',
      },
      players: [
        { id: 'p001', first_name: 'Scottie', last_name: 'Scheffler', country: 'USA', amateur: false },
        { id: 'p002', first_name: 'Rory', last_name: 'McIlroy', country: 'NIR', amateur: false },
        { id: 'p003', first_name: 'Jon', last_name: 'Rahm', country: 'ESP', amateur: false },
        { id: 'p004', first_name: 'Xander', last_name: 'Schauffele', country: 'USA', amateur: false },
        { id: 'p005', first_name: 'Collin', last_name: 'Morikawa', country: 'USA', amateur: false },
      ],
      leaderboard: [
        { player_id: 'p001', position: 1, tied: false, total: -12, today: -5, thru: 17,  rounds: [-7,-5], status: 'active' },
        { player_id: 'p002', position: 2, tied: false, total: -7,  today: -4, thru: 'F', rounds: [-3,-4], status: 'active' },
        { player_id: 'p003', position: 3, tied: false, total: -6,  today: -4, thru: 'F', rounds: [-2,-4], status: 'active' },
        { player_id: 'p004', position: 4, tied: false, total: -5,  today: -3, thru: 14,  rounds: [-2,-3], status: 'active' },
        { player_id: 'p005', position: 5, tied: false, total: -5,  today: -2, thru: 'F', rounds: [-3,-2], status: 'active' },
      ],
    },
    tracks: [],
    mock: true,
    fetchedAt: new Date().toISOString(),
  }
}

// ─── Routes ───────────────────────────────────────────────────────────────────

app.use(cors({ origin: '*' }))
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), mock: USE_MOCK })
})

app.get('/api/leaderboard', async (_req, res) => {
  if (USE_MOCK) {
    console.log('[proxy] Serving mock data')
    return res.json(buildMockResponse())
  }

  const cached = getCached<object>('leaderboard')
  if (cached) {
    console.log('[proxy] Cache hit for leaderboard')
    return res.json(cached)
  }

  try {
    console.log('[proxy] Fetching scores from masters.com…')
    const scores = await fetchJSON<{
      leaderboard: { player_id: string; position: number }[]
    }>(SCORES_URL)

    // Fetch track data for top 10
    const top10Ids = scores.leaderboard.slice(0, 10).map((p) => p.player_id)
    console.log(`[proxy] Fetching track data for ${top10Ids.length} players…`)

    const trackResults = await Promise.allSettled(
      top10Ids.map((id) => fetchJSON(TRACK_URL(id)))
    )

    const tracks = trackResults
      .filter((r): r is PromiseFulfilledResult<unknown> => r.status === 'fulfilled')
      .map((r) => r.value)

    const payload = {
      scores,
      tracks,
      fetchedAt: new Date().toISOString(),
    }

    setCached('leaderboard', payload)
    console.log(`[proxy] Done. ${tracks.length}/${top10Ids.length} track responses`)
    return res.json(payload)
  } catch (err) {
    console.error('[proxy] Error fetching Masters feeds:', err)
    return res.status(502).json({
      error: 'Failed to fetch Masters data',
      message: err instanceof Error ? err.message : 'Unknown error',
      hint: 'Masters feeds are only active during tournament week. Set USE_MOCK=true to use demo data.',
    })
  }
})

// ─── Start ────────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`\n🏌️  Masters Leaderboard Proxy`)
  console.log(`   http://localhost:${PORT}`)
  console.log(`   Mock mode: ${USE_MOCK ? 'ON' : 'OFF'}`)
  console.log(`   Masters year: ${MASTERS_YEAR}\n`)
})
