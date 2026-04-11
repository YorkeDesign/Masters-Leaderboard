import { HOLE_INFO } from '../config/api'
import { formatScore, formatPosition, scoreStatus, shortName } from './format'
import type {
  RawScoresFeed,
  RawLeaderboardEntry,
  RawPlayer,
  RawTrackData,
  LeaderboardData,
  LeaderboardEntry,
  HoleScore,
  PlayerTrack,
} from '../types/masters'

function findPlayer(players: RawPlayer[], id: string): RawPlayer | undefined {
  return players.find((p) => p.id === id)
}

function normalizeHoles(raw: RawTrackData): HoleScore[] {
  return HOLE_INFO.map((info, i) => {
    const holeNum = i + 1
    const rawHole = raw.holes.find((h) => h.hole === holeNum)
    const strokes = rawHole?.score ?? null
    const scoreToPar = strokes != null ? strokes - info.par : null

    let cumulativeToPar: number | null = null
    if (scoreToPar != null) {
      let running = 0
      for (let h = 0; h < holeNum; h++) {
        const hd = raw.holes.find((rh) => rh.hole === h + 1)
        if (hd?.score == null) { cumulativeToPar = null; break }
        running += hd.score - HOLE_INFO[h].par
        cumulativeToPar = running
      }
    }

    return { hole: holeNum, holeName: info.name, par: info.par, strokes, scoreToPar, cumulativeToPar }
  })
}

export function normalizeTrackData(raw: RawTrackData): PlayerTrack {
  return { playerId: raw.player_id, round: raw.round, holes: normalizeHoles(raw) }
}

function normalizeEntry(
  raw: RawLeaderboardEntry,
  players: RawPlayer[],
  tracksByPlayerAndRound: Map<string, Map<number, PlayerTrack>>,
  currentRound: number,
): LeaderboardEntry {
  const player = findPlayer(players, raw.player_id)
  const firstName = player?.first_name ?? 'Unknown'
  const lastName = player?.last_name ?? raw.player_id

  const playerTracks = tracksByPlayerAndRound.get(raw.player_id)

  // Build roundTracks: all completed rounds
  const roundTracks: Record<number, HoleScore[]> = {}
  if (playerTracks) {
    for (const [round, pt] of playerTracks) {
      roundTracks[round] = pt.holes
    }
  }

  // Current round track (convenience field)
  const track = playerTracks?.get(currentRound)?.holes ?? null

  return {
    position: raw.position,
    tied: raw.tied,
    positionDisplay: raw.status === 'cut'
      ? 'CUT'
      : raw.status === 'wd'
      ? 'WD'
      : raw.status === 'dq'
      ? 'DQ'
      : formatPosition(raw.position, raw.tied),
    playerId: raw.player_id,
    firstName,
    lastName,
    displayName: shortName(firstName, lastName),
    country: player?.country ?? '',
    total: raw.total,
    totalDisplay: formatScore(raw.total),
    totalStatus: scoreStatus(raw.total),
    today: raw.today,
    todayDisplay: formatScore(raw.today),
    todayStatus: scoreStatus(raw.today),
    thru: raw.thru,
    thruDisplay: raw.thru === 'F' ? 'F' : raw.thru === 0 ? '-' : String(raw.thru),
    status: raw.status,
    rounds: raw.rounds,
    track,
    roundTracks,
    previousPosition: null,
  }
}

export function normalizeLeaderboard(
  feed: RawScoresFeed,
  tracks: RawTrackData[],
): LeaderboardData {
  // Group tracks by playerId → round
  const tracksByPlayerAndRound = new Map<string, Map<number, PlayerTrack>>()
  for (const t of tracks) {
    if (!tracksByPlayerAndRound.has(t.player_id)) {
      tracksByPlayerAndRound.set(t.player_id, new Map())
    }
    tracksByPlayerAndRound.get(t.player_id)!.set(t.round, normalizeTrackData(t))
  }

  const currentRound = feed.tournament.current_round
  const entries = feed.leaderboard.map((raw) =>
    normalizeEntry(raw, feed.players, tracksByPlayerAndRound, currentRound)
  )

  return {
    tournament: {
      id: feed.tournament.id,
      name: feed.tournament.name,
      year: feed.tournament.year,
      currentRound: feed.tournament.current_round,
      status: feed.tournament.status,
    },
    entries,
    fetchedAt: new Date(),
  }
}
