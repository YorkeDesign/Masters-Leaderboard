export const MASTERS_YEAR = 2026

// API endpoints — relative paths work in both dev (Vite proxies /api → localhost:3001)
// and production (Cloudflare Pages Function serves /api/leaderboard).
export const API_LEADERBOARD = '/api/leaderboard'
export const API_HEALTH = '/api/health'

// Polling interval during live play (ms)
export const REFRESH_INTERVAL_MS = 30_000

// Use mock data if env var set OR if no proxy available
export const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA === 'true'

// Augusta National hole names and pars
export const HOLE_INFO: { name: string; par: number }[] = [
  { name: 'Tea Olive',     par: 4 },  // 1
  { name: 'Pink Dogwood',  par: 5 },  // 2
  { name: 'Flowering Peach', par: 4 }, // 3
  { name: 'Flowering Crab Apple', par: 3 }, // 4
  { name: 'Magnolia',      par: 4 },  // 5
  { name: 'Juniper',       par: 3 },  // 6
  { name: 'Pampas',        par: 4 },  // 7
  { name: 'Yellow Jasmine', par: 5 }, // 8
  { name: 'Carolina Cherry', par: 4 }, // 9
  { name: 'Camellia',      par: 4 },  // 10
  { name: 'White Dogwood', par: 4 },  // 11
  { name: 'Golden Bell',   par: 3 },  // 12
  { name: 'Azalea',        par: 5 },  // 13
  { name: 'Chinese Fir',   par: 4 },  // 14
  { name: 'Firethorn',     par: 5 },  // 15
  { name: 'Redbud',        par: 3 },  // 16
  { name: 'Nandina',       par: 4 },  // 17
  { name: 'Holly',         par: 4 },  // 18
]

export const COURSE_PAR = HOLE_INFO.reduce((sum, h) => sum + h.par, 0) // 72

// Chart color palettes — 20 unique colors each for top-20 player assignment
export const PLAYER_COLORS = [
  '#006747', // masters green
  '#1E40AF', // blue
  '#9333EA', // purple
  '#EA580C', // orange
  '#0891B2', // cyan
  '#BE185D', // pink
  '#92400E', // amber-brown
  '#065F46', // emerald
  '#4338CA', // indigo
  '#B91C1C', // red
  '#0E7490', // teal
  '#7C3AED', // violet
  '#D97706', // amber
  '#047857', // green-700
  '#6D28D9', // purple-700
  '#DC2626', // red-600
  '#0284C7', // sky-600
  '#A16207', // yellow-700
  '#4F46E5', // indigo-600
  '#9D174D', // pink-800
]

// Vivid variants for dark/projection mode — high visibility
export const PLAYER_COLORS_VIVID = [
  '#34d399', // bright emerald
  '#60a5fa', // bright blue
  '#c084fc', // bright purple
  '#fb923c', // bright orange
  '#22d3ee', // bright cyan
  '#f472b6', // bright pink
  '#fbbf24', // bright amber
  '#6ee7b7', // bright emerald-light
  '#818cf8', // bright indigo
  '#f87171', // bright red
  '#2dd4bf', // bright teal
  '#a78bfa', // bright violet
  '#fcd34d', // bright yellow
  '#4ade80', // bright green
  '#e879f9', // bright fuchsia
  '#fb7185', // bright rose
  '#38bdf8', // bright sky
  '#facc15', // bright gold
  '#a5b4fc', // bright periwinkle
  '#f9a8d4', // bright pink-light
]

// Classic Masters palette for dark/projection mode — warm, editorial
export const PLAYER_COLORS_CLASSIC = [
  '#FFD700', // gold
  '#8DB580', // sage green
  '#D4A574', // warm sand
  '#7BA7C9', // slate blue
  '#C9A0DC', // wisteria
  '#E8B4B4', // dusty rose
  '#B8D4A3', // moss
  '#D4C094', // khaki gold
  '#A0B8C9', // steel blue
  '#C9B8A0', // warm taupe
  '#9DC4B0', // seafoam
  '#D4B8D4', // lavender
  '#C9D4A0', // lime sage
  '#B0A0C9', // muted violet
  '#D4C9B0', // parchment
  '#A0C9B8', // jade mist
  '#C9A0B8', // mauve
  '#B8C9A0', // willow
  '#D4A0A0', // salmon
  '#A0C4D4', // powder blue
]
