import { useState, useMemo } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'
import { HOLE_INFO, PLAYER_COLORS_VIVID, PLAYER_COLORS_CLASSIC } from '../config/api'
import { formatScore } from '../utils/format'
import type { LeaderboardEntry, ChartPlayer, ChartDataPoint } from '../types/masters'

interface ScoreChartProps {
  entries: LeaderboardEntry[]
  chartPlayers: ChartPlayer[]
  currentRound: number
  isDark: boolean
  fillHeight?: boolean
  lineStyle?: 'classic' | 'vivid'
  children?: React.ReactNode
}

// ─── View modes ───────────────────────────────────────────────────────────────

type ViewMode = number | 'tournament'  // number = specific round, 'tournament' = all rounds

// ─── Chart data builders ──────────────────────────────────────────────────────

// Nudge overlapping values at each data point so all lines remain visible
const OVERLAP_OFFSET = 0.04 // line-thickness offset per overlapping player

function spreadOverlaps(points: ChartDataPoint[], playerIds: string[]): ChartDataPoint[] {
  return points.map((point) => {
    const spread = { ...point }
    // Group players by their value at this point
    const byValue = new Map<number, string[]>()
    for (const id of playerIds) {
      const val = spread[id]
      if (val == null) continue
      const rounded = val as number
      const key = Math.round(rounded * 1000) // group values within floating point tolerance
      if (!byValue.has(key)) byValue.set(key, [])
      byValue.get(key)!.push(id)
    }
    // Apply offsets to groups with 2+ players
    for (const group of byValue.values()) {
      if (group.length < 2) continue
      const mid = (group.length - 1) / 2
      for (let g = 0; g < group.length; g++) {
        spread[group[g]] = (spread[group[g]] as number) + (g - mid) * OVERLAP_OFFSET
      }
    }
    return spread
  })
}

function buildRoundPoints(
  chartEntries: LeaderboardEntry[],
  round: number,
): ChartDataPoint[] {
  // Determine furthest hole played — from track data or thru values
  const maxHolesFromTrack = chartEntries.reduce((max, e) => {
    const track = e.roundTracks[round]
    if (!track) return max
    return Math.max(max, track.filter((h) => h.cumulativeToPar !== null).length)
  }, 0)
  const maxHolesFromThru = chartEntries.reduce((max, e) => {
    const thru = typeof e.thru === 'number' ? e.thru : (e.thru === 'F' ? 18 : 0)
    return Math.max(max, thru)
  }, 0)
  // Ensure at least 1 hole so all players get a line from their start point
  const maxHoles = Math.max(maxHolesFromTrack, maxHolesFromThru, 1)

  // x=0: each player starts at their tournament total going INTO this round
  const startPoint: ChartDataPoint = { hole: 0, holeName: 'Start' }
  for (const e of chartEntries) {
    startPoint[e.playerId] = e.rounds.slice(0, round - 1).reduce((s, v) => s + v, 0)
  }
  const points: ChartDataPoint[] = [startPoint]

  for (let i = 0; i < maxHoles; i++) {
    const point: ChartDataPoint = {
      hole: i + 1,
      holeName: HOLE_INFO[i]?.name ?? `H${i + 1}`,
    }
    for (const e of chartEntries) {
      const priorTotal = e.rounds.slice(0, round - 1).reduce((s, v) => s + v, 0)
      const cum = e.roundTracks[round]?.[i]?.cumulativeToPar
      if (cum != null) {
        point[e.playerId] = priorTotal + cum
      } else {
        const playerThru = typeof e.thru === 'number' ? e.thru : (e.thru === 'F' ? 18 : 0)
        if (i + 1 <= playerThru) {
          point[e.playerId] = e.total
        } else {
          point[e.playerId] = null
        }
      }
    }
    points.push(point)
  }

  return spreadOverlaps(points, chartEntries.map((e) => e.playerId))
}

function buildTournamentPoints(chartEntries: LeaderboardEntry[]): ChartDataPoint[] {
  // Collect all rounds that have any data
  const roundSet = new Set<number>()
  for (const e of chartEntries) {
    for (const r of Object.keys(e.roundTracks).map(Number)) {
      if (e.roundTracks[r]?.some((h) => h.cumulativeToPar !== null)) roundSet.add(r)
    }
  }
  const sortedRounds = Array.from(roundSet).sort((a, b) => a - b)

  // x=0: everyone starts at 0 (before round 1, hole 1)
  const startPoint: ChartDataPoint = { hole: 0, holeName: 'Start' }
  for (const e of chartEntries) startPoint[e.playerId] = 0
  const points: ChartDataPoint[] = [startPoint]

  for (const r of sortedRounds) {
    const maxHoles = chartEntries.reduce((max, e) => {
      const track = e.roundTracks[r]
      if (!track) return max
      return Math.max(max, track.filter((h) => h.cumulativeToPar !== null).length)
    }, 0)

    for (let i = 0; i < maxHoles; i++) {
      const absHole = (r - 1) * 18 + (i + 1)
      const point: ChartDataPoint = { hole: absHole, holeName: `R${r} H${i + 1}` }
      for (const e of chartEntries) {
        const priorTotal = e.rounds.slice(0, r - 1).reduce((s, v) => s + v, 0)
        const h = e.roundTracks[r]?.[i]
        point[e.playerId] = h?.cumulativeToPar != null ? priorTotal + h.cumulativeToPar : null
      }
      points.push(point)
    }
  }
  return spreadOverlaps(points, chartEntries.map((e) => e.playerId))
}

// ─── Custom tooltip ───────────────────────────────────────────────────────────

interface TooltipPayloadItem {
  dataKey: string
  value: number | null
  color: string
  name: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: number
  players: ChartPlayer[]
  holeName: string
  isDark: boolean
  view: ViewMode
}

function CustomTooltip({ active, payload, label, players, holeName, isDark, view }: CustomTooltipProps) {
  if (!active || !payload?.length) return null

  const sorted = [...payload]
    .filter((p) => p.value !== null)
    .sort((a, b) => (a.value ?? 0) - (b.value ?? 0))

  const holeLabel = view === 'tournament'
    ? holeName
    : label === 0 ? 'Start' : `Hole ${label} — ${holeName}`

  return (
    <div
      className="rounded-lg shadow-lg p-3 min-w-[160px] border"
      style={{
        background: isDark ? '#1f2937' : '#ffffff',
        borderColor: isDark ? '#374151' : '#E8F5E9',
      }}
    >
      <p
        className="text-[11px] font-semibold uppercase tracking-wide mb-1.5"
        style={{ color: isDark ? '#4ade80' : '#006747' }}
      >
        {holeLabel}
      </p>
      {sorted.map((item) => {
        const player = players.find((p) => p.playerId === item.dataKey)
        const score = Math.round(item.value as number) // round off overlap offset
        const isUnder = score < 0
        const isOver = score > 0
        return (
          <div key={item.dataKey} className="flex items-center justify-between gap-3 py-0.5">
            <div className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
              <span style={{ color: isDark ? '#d1d5db' : '#374151', fontSize: 12 }}>
                {player?.displayName ?? item.name}
              </span>
            </div>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: isUnder
                  ? (isDark ? '#4ade80' : '#006747')
                  : isOver
                  ? (isDark ? '#f87171' : '#C41E3A')
                  : (isDark ? '#f3f4f6' : '#374151'),
              }}
            >
              {formatScore(score)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ─── Axis formatters ──────────────────────────────────────────────────────────

function yAxisFormatter(value: number) {
  const v = Math.round(value)
  if (v === 0) return 'E'
  if (v > 0) return `+${v}`
  return `${v}`
}

function roundXFormatter(value: number) {
  if (value === 0) return 'Start'
  return String(value)
}

function tournamentXFormatter(value: number) {
  if (value === 0) return 'Start'
  if (value % 18 === 0) return `R${value / 18}`
  return ''
}

// ─── Component ────────────────────────────────────────────────────────────────

export function ScoreChart({ entries, chartPlayers, currentRound, isDark, fillHeight, lineStyle = 'classic', children }: ScoreChartProps) {
  const playerIds = new Set(chartPlayers.map((p) => p.playerId))
  const chartEntries = entries.filter((e) => playerIds.has(e.playerId))

  // Build available view options from data
  const availableViews = useMemo((): { label: string; value: ViewMode }[] => {
    const roundsWithData = new Set<number>()
    for (const e of chartEntries) {
      for (const r of Object.keys(e.roundTracks).map(Number)) {
        if (e.roundTracks[r]?.some((h) => h.cumulativeToPar !== null)) roundsWithData.add(r)
      }
    }
    const rounds = Array.from(roundsWithData).sort((a, b) => a - b)
    const views: { label: string; value: ViewMode }[] = []

    // Today first (current round)
    if (rounds.includes(currentRound)) {
      views.push({ label: 'Today', value: currentRound })
    }
    // Previous rounds in order
    for (const r of rounds) {
      if (r !== currentRound) views.push({ label: `R${r}`, value: r })
    }
    // All 72 only if multiple rounds have data
    if (rounds.length > 1) {
      views.push({ label: 'All 72 Holes', value: 'tournament' })
    }

    return views
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, currentRound])

  const [view, setView] = useState<ViewMode>(currentRound)
  const [curved, setCurved] = useState(false)

  const points = useMemo(() => {
    if (view === 'tournament') return buildTournamentPoints(chartEntries)
    return buildRoundPoints(chartEntries, view as number)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, view])

  if (chartPlayers.length === 0 || points.length === 0) {
    return (
      <div className="card p-6 text-center text-gray-400 text-sm">
        No scoring data available yet.
      </div>
    )
  }

  // Y-axis domain
  const allValues = points.flatMap((pt) =>
    chartPlayers.map((p) => pt[p.playerId] as number | null).filter((v) => v !== null)
  ) as number[]
  const minVal = allValues.length ? Math.min(...allValues) : -5
  const maxVal = allValues.length ? Math.max(...allValues) : 5
  const yMin = Math.min(minVal - 1, -1)
  const yMax = Math.max(maxVal + 1, 1)

  const isTournament = view === 'tournament'
  const maxX = points[points.length - 1]?.hole ?? 18

  // X-axis config
  const xTicks = isTournament
    ? [0, 18, 36, 54, 72].filter((x) => x <= maxX)
    : [0, 3, 6, 9, 12, 15, 18].filter((x) => x <= maxX)

  // Round boundary reference lines for tournament view
  const roundBoundaries = isTournament
    ? [18, 36, 54].filter((x) => x < maxX)
    : []

  const gridColor = isDark ? '#374151' : '#E5E7EB'
  const axisColor = isDark ? 'rgba(255,255,255,0.7)' : '#9CA3AF'
  const tickFontSize = isDark ? 13 : 11
  const refLineColor = isDark ? '#4ade80' : '#006747'

  // Generate integer ticks for every score value
  const yTicks: number[] = []
  for (let v = yMin; v <= yMax; v++) yTicks.push(v)

  const subtitle = isTournament
    ? 'Tournament total across all rounds'
    : view === currentRound
    ? 'Score to par, hole by hole today'
    : `Round ${view} score to par, hole by hole`

  return (
    <div
      className={`card overflow-hidden flex flex-col ${fillHeight ? 'flex-1 min-h-0' : 'lg:aspect-video'}`}
    >
      {/* Header with view selector */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-100 dark:border-gray-700 shrink-0">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-serif text-lg text-masters-dark-green dark:text-green-400">
              Cumulative Score to Par
            </h2>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{subtitle}</p>
          </div>

          {/* View selector pills + curve toggle */}
          <div className="flex items-center gap-2 flex-wrap">
            {availableViews.length > 1 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {availableViews.map(({ label, value }) => {
                const active = view === value
                return (
                  <button
                    key={String(value)}
                    onClick={() => setView(value)}
                    className={`text-[11px] font-semibold px-2.5 py-1 rounded-full transition-colors ${
                      active
                        ? 'bg-masters-green text-white dark:bg-green-700'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            )}

            {/* Curve toggle */}
            <button
              onClick={() => setCurved((c) => !c)}
              title={curved ? 'Switch to linear' : 'Switch to curved'}
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full transition-colors border ${
                curved
                  ? 'border-masters-green text-masters-green dark:border-green-600 dark:text-green-400 bg-transparent'
                  : 'border-gray-200 text-gray-500 dark:border-gray-700 dark:text-gray-400 bg-transparent hover:border-gray-300'
              }`}
            >
              {curved ? '〜 Curved' : '/ Linear'}
            </button>
          </div>
        </div>
      </div>

      {/* Chart + leaderboard side by side on desktop, stacked on mobile */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0">
        <div className="flex-1 min-w-0 px-2 pt-4 pb-2 h-[300px] lg:h-auto">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
              {/* Glow filter for dark mode lines */}
              {isDark && (
                <defs>
                  <filter id="line-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation={lineStyle === 'vivid' ? 3 : 2} result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
              )}
              <CartesianGrid strokeDasharray="4 4" stroke={gridColor} vertical={false} horizontalPoints={undefined} />

              <XAxis
                dataKey="hole"
                type="number"
                domain={[0, isTournament ? Math.max(maxX, 18) : 18]}
                ticks={xTicks}
                tickFormatter={isTournament ? tournamentXFormatter : roundXFormatter}
                tick={{ fontSize: tickFontSize, fill: axisColor, fontFamily: 'Inter, system-ui', fontWeight: isDark ? 500 : 400 }}
                tickLine={false}
                axisLine={{ stroke: gridColor }}
                label={
                  isTournament
                    ? undefined
                    : { value: 'Hole', position: 'insideBottom', offset: -2, fontSize: tickFontSize, fill: axisColor }
                }
              />

              {/* Left Y-axis */}
              <YAxis
                yAxisId="left"
                orientation="left"
                reversed
                tickFormatter={yAxisFormatter}
                domain={[yMin, yMax]}
                ticks={yTicks}
                tick={{ fontSize: tickFontSize, fill: axisColor, fontFamily: 'Inter, system-ui', fontWeight: isDark ? 500 : 400 }}
                tickLine={false}
                axisLine={false}
                width={40}
              />

              {/* Right Y-axis (mirror) */}
              <YAxis
                yAxisId="right"
                orientation="right"
                reversed
                tickFormatter={yAxisFormatter}
                domain={[yMin, yMax]}
                ticks={yTicks}
                tick={{ fontSize: tickFontSize, fill: axisColor, fontFamily: 'Inter, system-ui', fontWeight: isDark ? 500 : 400 }}
                tickLine={false}
                axisLine={false}
                width={40}
              />

              {/* Even-par reference line */}
              <ReferenceLine
                yAxisId="left"
                y={0}
                stroke={refLineColor}
                strokeDasharray="5 4"
                strokeWidth={1}
                strokeOpacity={0.5}
              />

              {/* Round boundary lines for tournament view */}
              {roundBoundaries.map((x) => (
                <ReferenceLine
                  key={x}
                  x={x}
                  stroke={gridColor}
                  strokeWidth={1.5}
                  label={{
                    value: `R${x / 18}`,
                    position: 'top',
                    fontSize: 9,
                    fill: axisColor,
                    offset: 4,
                  }}
                />
              ))}

              <Tooltip
                content={(props) => {
                  const holeNum = props.label as number
                  let holeName = ''
                  if (isTournament) {
                    const holeInRound = ((holeNum - 1) % 18)
                    holeName = `R${Math.ceil(holeNum / 18)} • ${HOLE_INFO[holeInRound]?.name ?? ''}`
                  } else {
                    holeName = holeNum === 0 ? 'Start' : (HOLE_INFO[holeNum - 1]?.name ?? '')
                  }
                  return (
                    <CustomTooltip
                      {...(props as { active?: boolean; payload?: TooltipPayloadItem[]; label?: number })}
                      players={chartPlayers}
                      holeName={holeName}
                      isDark={isDark}
                      view={view}
                    />
                  )
                }}
                cursor={{ stroke: isDark ? '#4ade80' : '#006747', strokeWidth: 1, strokeDasharray: '3 3' }}
              />

              {chartPlayers.map((player, i) => {
                const darkPalette = lineStyle === 'vivid' ? PLAYER_COLORS_VIVID : PLAYER_COLORS_CLASSIC
                const darkColor = darkPalette[i % darkPalette.length]
                const lineColor = isDark ? darkColor : player.color
                const lineWidth = isDark
                  ? (player.isLeader ? 3.5 : 2.5)
                  : (player.isLeader ? 2.5 : 1.5)
                return (
                  <Line
                    key={player.playerId}
                    yAxisId="left"
                    type={curved ? 'monotone' : 'linear'}
                    dataKey={player.playerId}
                    stroke={lineColor}
                    strokeWidth={lineWidth}
                    dot={false}
                    activeDot={{ r: 5, strokeWidth: 0, fill: lineColor }}
                    connectNulls={false}
                    name={player.displayName}
                    filter={isDark ? 'url(#line-glow)' : undefined}
                  />
                )
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Inline leaderboard */}
        {children && (
          <div className="w-full lg:w-60 xl:w-64 shrink-0 border-t lg:border-t-0 lg:border-l border-gray-100 dark:border-gray-700 overflow-y-auto">
            {children}
          </div>
        )}
      </div>
    </div>
  )
}
