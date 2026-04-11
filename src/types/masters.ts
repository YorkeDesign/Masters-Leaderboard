// ─── Raw feed shapes (Masters.com) ───────────────────────────────────────────

export interface RawPlayer {
  id: string
  first_name: string
  last_name: string
  country: string
  amateur: boolean
}

export interface RawHoleScore {
  hole: number
  score: number | null  // strokes taken, null if not yet played
  par: number
}

export interface RawTrackData {
  player_id: string
  round: number
  holes: RawHoleScore[]
}

export interface RawLeaderboardEntry {
  player_id: string
  position: number
  tied: boolean
  total: number        // total to par for tournament
  today: number        // to par for current round
  thru: number | 'F'  // holes completed this round, or 'F'
  rounds: number[]     // score to par per completed round, e.g. [-5, -7, -7]
  status: 'active' | 'cut' | 'wd' | 'dq' | 'dns'
}

export interface RawScoresFeed {
  tournament: {
    id: string
    name: string
    year: number
    current_round: number
    status: 'pre' | 'active' | 'complete'
  }
  players: RawPlayer[]
  leaderboard: RawLeaderboardEntry[]
}

// ─── Normalized app types ─────────────────────────────────────────────────────

export type ScoreStatus = 'under' | 'over' | 'even'

export interface HoleScore {
  hole: number
  holeName: string
  par: number
  strokes: number | null
  scoreToPar: number | null       // strokes - par
  cumulativeToPar: number | null  // running total from hole 1
}

export interface PlayerTrack {
  playerId: string
  round: number
  holes: HoleScore[]
}

export interface LeaderboardEntry {
  position: number
  tied: boolean
  positionDisplay: string   // e.g. "T3", "1", "CUT"
  playerId: string
  firstName: string
  lastName: string
  displayName: string       // "J. Scheffler"
  country: string
  total: number
  totalDisplay: string      // "-12", "E", "+3"
  totalStatus: ScoreStatus
  today: number
  todayDisplay: string
  todayStatus: ScoreStatus
  thru: number | 'F' | '-'
  thruDisplay: string       // "9", "F", "-"
  status: 'active' | 'cut' | 'wd' | 'dq' | 'dns'
  rounds: number[]                        // score to par per round, e.g. [-5, -7, -7]
  track: HoleScore[] | null               // current round hole-by-hole (convenience)
  roundTracks: Record<number, HoleScore[]> // all completed rounds' hole-by-hole data
  previousPosition: number | null
}

export interface TournamentState {
  id: string
  name: string
  year: number
  currentRound: number
  status: 'pre' | 'active' | 'complete'
}

export interface LeaderboardData {
  tournament: TournamentState
  entries: LeaderboardEntry[]
  fetchedAt: Date
}

// ─── Chart types ──────────────────────────────────────────────────────────────

// One data point per hole for the chart
export interface ChartDataPoint {
  hole: number
  holeName: string
  [playerId: string]: number | string | null  // dynamic per-player cumulative score
}

export interface ChartPlayer {
  playerId: string
  displayName: string
  color: string
  isLeader: boolean
}
