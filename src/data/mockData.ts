import { HOLE_INFO } from '../config/api'
import type { RawScoresFeed, RawTrackData } from '../types/masters'

// Augusta National pars: [4,5,4,3,4,3,4,5,4, 4,4,3,5,4,5,3,4,4] = 72

// Realistic hole-by-hole scores for top 10 players (strokes, not to-par)
// These simulate Round 2 in progress, with players having varying styles

type HoleScores = number[] // 18 values, strokes per hole

const PARS = HOLE_INFO.map((h) => h.par) // [4,5,4,3,4,3,4,5,4,4,4,3,5,4,5,3,4,4]

// Scottie Scheffler — dominant, -9 through 16 holes
const schefflerScores: HoleScores = [
  3, 4, 4, 2, 4, 2, 4, 4, 3,  // front 9: -4 (birdies at 1,2,4,6,9)
  4, 3, 2, 4, 4, 4, 2, 4, 0,  // back 9 through 17: -5 (birdies 11,12,16, eagle 15)
]
// Thru 17
const schefflerHolesData = schefflerScores.slice(0, 17).map((s, i) => ({
  hole: i + 1, score: s, par: PARS[i],
}))

// Rory McIlroy — -7 through 18 (finished)
const rorysScores: HoleScores = [
  4, 4, 3, 3, 4, 2, 4, 4, 4,  // front 9: -3
  4, 3, 3, 4, 4, 4, 2, 4, 4,  // back 9: -4
]

// Jon Rahm — -6 finished
const rahmScores: HoleScores = [
  3, 4, 4, 3, 4, 3, 4, 4, 4,  // front 9: -2
  4, 3, 3, 4, 4, 4, 3, 4, 4,  // back 9: -4
]

// Xander Schauffele — -5 through 14
const xanderScores: HoleScores = [
  4, 4, 3, 3, 4, 3, 4, 4, 4,  // front 9: -2
  3, 4, 3, 4, 4, 0, 0, 0, 0,  // back 9: -3 through 14
]
const xanderHolesData = xanderScores.slice(0, 14).map((s, i) => ({
  hole: i + 1, score: s, par: PARS[i],
}))

// Collin Morikawa — -5 finished
const morikawaScores: HoleScores = [
  4, 4, 3, 3, 4, 3, 3, 4, 4,  // front 9: -3
  4, 4, 3, 4, 4, 5, 3, 4, 4,  // back 9: -2
]

// Viktor Hovland — -4 finished
const hovlandScores: HoleScores = [
  4, 4, 4, 3, 4, 3, 4, 4, 4,  // front 9: -1
  4, 3, 3, 5, 4, 4, 3, 4, 4,  // back 9: -3
]

// Brooks Koepka — -4 through 12
const brooksScores: HoleScores = [
  3, 4, 4, 3, 4, 3, 4, 4, 4,  // front 9: -2
  4, 4, 2, 0, 0, 0, 0, 0, 0,  // back 9: -2 through 12
]
const brooksHolesData = brooksScores.slice(0, 12).map((s, i) => ({
  hole: i + 1, score: s, par: PARS[i],
}))

// Justin Thomas — -3 finished
const thomasScores: HoleScores = [
  4, 5, 3, 3, 4, 3, 4, 4, 4,  // front 9: -2
  4, 4, 3, 4, 4, 5, 3, 4, 4,  // back 9: -1
]

// Tommy Fleetwood — -3 through 9
const fleetwoodScores: HoleScores = [
  3, 4, 4, 3, 4, 2, 4, 4, 4,  // front 9: -3
  0, 0, 0, 0, 0, 0, 0, 0, 0,
]
const fleetwoodHolesData = fleetwoodScores.slice(0, 9).map((s, i) => ({
  hole: i + 1, score: s, par: PARS[i],
}))

// Patrick Cantlay — -2 finished
const cantlayScores: HoleScores = [
  4, 4, 4, 3, 4, 3, 4, 4, 4,  // front 9: even
  4, 3, 3, 4, 4, 5, 3, 4, 4,  // back 9: -2
]

// Additional players for full leaderboard feel
const additionalPlayers = [
  // player_id, total_to_par, today_to_par, thru
  { id: 'p011', total: -1, today: 0, thru: 18 },
  { id: 'p012', total: -1, today: 1, thru: 18 },
  { id: 'p013', total: 0, today: -1, thru: 14 },
  { id: 'p014', total: 0, today: 0, thru: 18 },
  { id: 'p015', total: 1, today: 1, thru: 18 },
  { id: 'p016', total: 1, today: 2, thru: 18 },
  { id: 'p017', total: 2, today: 0, thru: 18 },
  { id: 'p018', total: 2, today: 1, thru: 9 },
  { id: 'p019', total: 3, today: 2, thru: 18 },
  { id: 'p020', total: 3, today: 3, thru: 18 },
]

export const mockScoresFeed: RawScoresFeed = {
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
    { id: 'p006', first_name: 'Viktor', last_name: 'Hovland', country: 'NOR', amateur: false },
    { id: 'p007', first_name: 'Brooks', last_name: 'Koepka', country: 'USA', amateur: false },
    { id: 'p008', first_name: 'Justin', last_name: 'Thomas', country: 'USA', amateur: false },
    { id: 'p009', first_name: 'Tommy', last_name: 'Fleetwood', country: 'ENG', amateur: false },
    { id: 'p010', first_name: 'Patrick', last_name: 'Cantlay', country: 'USA', amateur: false },
    { id: 'p011', first_name: 'Hideki', last_name: 'Matsuyama', country: 'JPN', amateur: false },
    { id: 'p012', first_name: 'Ludvig', last_name: 'Åberg', country: 'SWE', amateur: false },
    { id: 'p013', first_name: 'Shane', last_name: 'Lowry', country: 'IRL', amateur: false },
    { id: 'p014', first_name: 'Will', last_name: 'Zalatoris', country: 'USA', amateur: false },
    { id: 'p015', first_name: 'Min Woo', last_name: 'Lee', country: 'AUS', amateur: false },
    { id: 'p016', first_name: 'Tony', last_name: 'Finau', country: 'USA', amateur: false },
    { id: 'p017', first_name: 'Dustin', last_name: 'Johnson', country: 'USA', amateur: false },
    { id: 'p018', first_name: 'Max', last_name: 'Homa', country: 'USA', amateur: false },
    { id: 'p019', first_name: 'Cameron', last_name: 'Smith', country: 'AUS', amateur: false },
    { id: 'p020', first_name: 'Jordan', last_name: 'Spieth', country: 'USA', amateur: false },
  ],
  leaderboard: [
    { player_id: 'p001', position: 1,  tied: false, total: -12, today: -5, thru: 17,   rounds: [-7, -5], status: 'active' },
    { player_id: 'p002', position: 2,  tied: false, total: -7,  today: -4, thru: 'F',  rounds: [-3, -4], status: 'active' },
    { player_id: 'p003', position: 3,  tied: false, total: -6,  today: -4, thru: 'F',  rounds: [-2, -4], status: 'active' },
    { player_id: 'p004', position: 4,  tied: false, total: -5,  today: -3, thru: 14,   rounds: [-2, -3], status: 'active' },
    { player_id: 'p005', position: 5,  tied: true,  total: -5,  today: -2, thru: 'F',  rounds: [-3, -2], status: 'active' },
    { player_id: 'p006', position: 5,  tied: true,  total: -5,  today: -1, thru: 'F',  rounds: [-4, -1], status: 'active' },
    { player_id: 'p007', position: 7,  tied: false, total: -4,  today: -2, thru: 12,   rounds: [-2, -2], status: 'active' },
    { player_id: 'p008', position: 8,  tied: true,  total: -3,  today: -1, thru: 'F',  rounds: [-2, -1], status: 'active' },
    { player_id: 'p009', position: 8,  tied: true,  total: -3,  today: -3, thru: 9,    rounds: [0,  -3], status: 'active' },
    { player_id: 'p010', position: 10, tied: false, total: -2,  today: -2, thru: 'F',  rounds: [0,  -2], status: 'active' },
    ...additionalPlayers.map((p, i) => ({
      player_id: p.id,
      position: 11 + i,
      tied: false,
      total: p.total,
      today: p.today,
      thru: p.thru as number | 'F',
      rounds: [p.total - p.today, p.today],
      status: 'active' as const,
    })),
  ],
}

export const mockTrackData: RawTrackData[] = [
  {
    player_id: 'p001',
    round: 2,
    holes: schefflerHolesData,
  },
  {
    player_id: 'p002',
    round: 2,
    holes: rorysScores.map((s, i) => ({ hole: i + 1, score: s, par: PARS[i] })),
  },
  {
    player_id: 'p003',
    round: 2,
    holes: rahmScores.map((s, i) => ({ hole: i + 1, score: s, par: PARS[i] })),
  },
  {
    player_id: 'p004',
    round: 2,
    holes: xanderHolesData,
  },
  {
    player_id: 'p005',
    round: 2,
    holes: morikawaScores.map((s, i) => ({ hole: i + 1, score: s, par: PARS[i] })),
  },
  {
    player_id: 'p006',
    round: 2,
    holes: hovlandScores.map((s, i) => ({ hole: i + 1, score: s, par: PARS[i] })),
  },
  {
    player_id: 'p007',
    round: 2,
    holes: brooksHolesData,
  },
  {
    player_id: 'p008',
    round: 2,
    holes: thomasScores.map((s, i) => ({ hole: i + 1, score: s, par: PARS[i] })),
  },
  {
    player_id: 'p009',
    round: 2,
    holes: fleetwoodHolesData,
  },
  {
    player_id: 'p010',
    round: 2,
    holes: cantlayScores.map((s, i) => ({ hole: i + 1, score: s, par: PARS[i] })),
  },
]
