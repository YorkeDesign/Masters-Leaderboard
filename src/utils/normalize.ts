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

    // cumulative to par up to this hole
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

    return {
      hole: holeNum,
      holeName: info.name,
      par: info.par,
      strokes,
      scoreToPar,
      cumulativeToPar,
    }
  })
}

export function normalizeTrackData(raw: RawTrackData): PlayerTrack {
  return {
    playerId: raw.player_id,
    round: raw.round,
    holes: normalizeHoles(raw),
  }
}

function normalizeEntry(
  raw: RawLeaderboardEntry,
  players: RawPlayer[],
  trackMap: Map<string, PlayerTrack>,
): LeaderboardEntry {
  const player = findPlayer(players, raw.player_id)
  const firstName = player?.first_name ?? 'Unknown'
  const lastName = player?.last_name ?? raw.player_id
  const track = trackMap.get(raw.player_id) ?? null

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
    track: track?.holes ?? null,
    previousPosition: null,
  }
}

export function normalizeLeaderboard(
  feed: RawScoresFeed,
  tracks: RawTrackData[],
): LeaderboardData {
  const trackMap = new Map<string, PlayerTrack>(
    tracks.map((t) => [t.player_id, normalizeTrackData(t)])
  )

  const entries = feed.leaderboard.map((raw) =>
    normalizeEntry(raw, feed.players, trackMap)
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
