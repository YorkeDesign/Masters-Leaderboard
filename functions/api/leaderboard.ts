/**
 * Cloudflare Pages Function: /api/leaderboard
 *
 * Mirrors the Express proxy logic but runs as a Cloudflare Worker.
 * Fetches Masters.com scores feed, transforms it, and returns combined JSON.
 *
 * This file is auto-compiled by Cloudflare Pages — no wrangler config needed.
 */

const MASTERS_YEAR = '2026'
const SCORES_URL = `https://www.masters.com/en_US/scores/feeds/${MASTERS_YEAR}/scores.json`
const CACHE_TTL_MS = 15_000

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Content-Type': 'application/json',
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface RealPlayer {
  id: string
  first_name: string
  last_name: string
  countryCode: string
  amateur: boolean
  pos: string
  topar: string
  today: string
  thru: string
  status: string
  round1: RealRound
  round2: RealRound
  round3: RealRound
  round4: RealRound
}

interface RealRound {
  total: number | null
  roundStatus: string
  scores: (number | null)[]
}

interface RealScoresFeed {
  fileEpoch: string
  data: {
    currentRound: string
    statusRound: string
    pars: { round1: number[]; round2: number[]; round3: number[]; round4: number[] }
    player: RealPlayer[]
  }
}

// ─── In-memory cache (per isolate instance) ───────────────────────────────────

interface CacheEntry<T> {
  data: T
  timestamp: number
}

const cache = new Map<string, CacheEntry<unknown>>()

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

// ─── Feed transformation ──────────────────────────────────────────────────────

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

  const positionCounts = new Map<number, number>()
  for (const p of data.player) {
    const pos = parsePos(p.pos)
    if (pos < 999) positionCounts.set(pos, (positionCounts.get(pos) ?? 0) + 1)
  }

  const coursePar = pars.reduce((s, n) => s + n, 0)

  const leaderboard = data.player
    .filter((p) => parsePos(p.pos) < 999)
    .sort((a, b) => parsePos(a.pos) - parsePos(b.pos))
    .map((p) => {
      const pos = parsePos(p.pos)
      const thruVal = p.thru === 'F' ? 'F' : (p.thru === '' ? 0 : parseInt(p.thru) || 0)

      const rounds: number[] = []
      for (let r = 1; r <= 4; r++) {
        const rd = p[`round${r}` as keyof RealPlayer] as RealRound
        if (rd?.total != null) {
          rounds.push(rd.total - coursePar)
        }
      }

      let status = 'active'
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

// ─── Handler ──────────────────────────────────────────────────────────────────

export async function onRequestGet(): Promise<Response> {
  const cached = getCached<object>('leaderboard')
  if (cached) {
    return new Response(JSON.stringify(cached), { headers: CORS_HEADERS })
  }

  try {
    const res = await fetch(SCORES_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MastersLeaderboard/1.0)',
        Accept: 'application/json',
      },
    })

    if (!res.ok) throw new Error(`HTTP ${res.status} fetching scores feed`)

    const raw = await res.json() as RealScoresFeed
    const transformed = transformRealFeed(raw)
    const payload = { ...transformed, fetchedAt: new Date().toISOString() }

    setCached('leaderboard', payload)

    return new Response(JSON.stringify(payload), { headers: CORS_HEADERS })
  } catch (err) {
    return new Response(JSON.stringify({
      error: 'Failed to fetch Masters data',
      message: err instanceof Error ? err.message : 'Unknown error',
    }), { status: 502, headers: CORS_HEADERS })
  }
}

// Handle CORS preflight
export async function onRequestOptions(): Promise<Response> {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
