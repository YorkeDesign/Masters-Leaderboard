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

// ─── Real feed transformation ─────────────────────────────────────────────────
// Masters.com actual response shape (as of 2026):
//   { fileEpoch, data: { currentRound, statusRound, pars, player: [...] } }
// Each player: { id, first_name, last_name, countryCode, amateur, pos, topar,
//               today, thru, status, round1..4: { total, roundStatus, scores[] } }

interface RealPlayer {
  id: string
  first_name: string
  last_name: string
  countryCode: string
  amateur: boolean
  pos: string          // '1', 'T3', '' (for cut)
  topar: string        // '-11', 'E', '+2'
  today: string        // '-7', 'E', '+1'
  thru: string         // 'F', '13', ''
  status: string       // 'A'=active, 'F'=finished, 'C'=cut
  round1: RealRound
  round2: RealRound
  round3: RealRound
  round4: RealRound
}

interface RealRound {
  total: number | null
  roundStatus: string  // 'Finished', 'Playing', 'Pre'
  scores: (number | null)[]
}

interface RealScoresFeed {
  fileEpoch: string
  data: {
    currentRound: string
    statusRound: string  // e.g. 'FFPN' = R1 Finished, R2 Finished, R3 Playing, R4 Not started
    pars: { round1: number[]; round2: number[]; round3: number[]; round4: number[] }
    player: RealPlayer[]
  }
}

function parsePos(pos: string): number {
  const clean = pos.replace(/^T/, '')
  const n = parseInt(clean)
  return isNaN(n) ? 999 : n
}

function parseToPar(val: string): number {
  if (!val || val === 'E') return 0
  return parseInt(val) || 0
}

function transformRealFeed(raw: RealScoresFeed) {
  const data = raw.data

  // Determine current round from statusRound (e.g. 'FFPN' → round 3)
  const statusRound = data.statusRound ?? ''
  const playingIdx = statusRound.indexOf('P')
  const lastFinishedIdx = statusRound.lastIndexOf('F')
  const currentRound = playingIdx !== -1
    ? playingIdx + 1
    : lastFinishedIdx !== -1 ? lastFinishedIdx + 1 : 1

  const finishedRounds = (statusRound.match(/F/g) ?? []).length
  const tournamentStatus: string = statusRound.includes('P')
    ? 'active'
    : finishedRounds === 4
      ? 'complete'
      : finishedRounds > 0
        ? 'active'   // between rounds — tournament is underway
        : 'pre'

  // Pars for current round (fall back to round1 pars)
  const roundKey = `round${currentRound}` as keyof typeof data.pars
  const pars: number[] = data.pars[roundKey]?.length
    ? data.pars[roundKey]
    : data.pars.round1

  const players = data.player.map((p) => ({
    id: p.id,
    first_name: p.first_name,
    last_name: p.last_name,
    country: p.countryCode,
    amateur: p.amateur,
  }))

  // Count positions to detect ties
  const positionCounts = new Map<number, number>()
  for (const p of data.player) {
    const pos = parsePos(p.pos)
    if (pos < 999) positionCounts.set(pos, (positionCounts.get(pos) ?? 0) + 1)
  }

  const leaderboard = data.player
    .filter((p) => parsePos(p.pos) < 999)  // exclude cut/WD/etc
    .sort((a, b) => parsePos(a.pos) - parsePos(b.pos))
    .map((p) => {
      const pos = parsePos(p.pos)
      const thruVal = p.thru === 'F' ? 'F' : (p.thru === '' ? 0 : parseInt(p.thru) || 0)

      // Round scores to-par (only rounds with a total)
      const rounds: number[] = []
      const coursePar = pars.reduce((s, n) => s + n, 0)
      for (let r = 1; r <= 4; r++) {
        const rd = p[`round${r}` as keyof RealPlayer] as RealRound
        if (rd?.total != null) {
          rounds.push(rd.total - coursePar)
        }
      }

      let status: string = 'active'
      if (p.status === 'C') status = 'cut'
      else if (p.status === 'WD') status = 'wd'
      else if (p.status === 'DQ') status = 'dq'

      return {
        player_id: p.id,
        position: pos,
        tied: (positionCounts.get(pos) ?? 1) > 1,
        total: parseToPar(p.topar),
        today: parseToPar(p.today),
        thru: thruVal as number | 'F',
        rounds,
        status,
      }
    })

  // Build track data for all rounds with any scores for top-20 players
  // (fetch extra so chart has coverage when positions shift mid-round)
  const topPlayers = leaderboard.slice(0, 20)
  const tracks: { player_id: string; round: number; holes: { hole: number; score: number | null; par: number }[] }[] = []
  for (let r = 1; r <= 4; r++) {
    const rParsKey = `round${r}` as keyof typeof data.pars
    const rPars = data.pars[rParsKey]?.length ? data.pars[rParsKey] : data.pars.round1
    for (const entry of topPlayers) {
      const player = data.player.find((p) => p.id === entry.player_id)
      if (!player) continue
      const rd = player[`round${r}` as keyof RealPlayer] as RealRound
      if (!rd?.scores?.some((s) => s !== null)) continue
      tracks.push({
        player_id: entry.player_id,
        round: r,
        holes: rPars.map((par, i) => ({ hole: i + 1, score: rd.scores[i] ?? null, par })),
      })
    }
  }

  return {
    scores: {
      tournament: {
        id: `masters${MASTERS_YEAR}`,
        name: 'The Masters Tournament',
        year: parseInt(MASTERS_YEAR),
        current_round: currentRound,
        status: tournamentStatus,
      },
      players,
      leaderboard,
    },
    tracks,
  }
}

// ─── Mock data ────────────────────────────────────────────────────────────────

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
    const raw = await fetchJSON<RealScoresFeed>(SCORES_URL)
    const transformed = transformRealFeed(raw)

    const payload = {
      ...transformed,
      fetchedAt: new Date().toISOString(),
    }

    setCached('leaderboard', payload)
    console.log(`[proxy] Done. Round ${transformed.scores.tournament.current_round}, ${transformed.scores.leaderboard.length} players, ${transformed.tracks.length} tracks`)
    return res.json(payload)
  } catch (err) {
    console.error('[proxy] Error fetching Masters feeds:', err)
    return res.status(502).json({
      error: 'Failed to fetch Masters data',
      message: err instanceof Error ? err.message : 'Unknown error',
      hint: 'Set USE_MOCK=true to use demo data.',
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
