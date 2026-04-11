import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'
import { HOLE_INFO, PLAYER_COLORS } from '../config/api'
import { formatScore } from '../utils/format'
import type { LeaderboardEntry } from '../types/masters'
import type { ChartDataPoint, ChartPlayer } from '../types/masters'

interface ScoreChartProps {
  entries: LeaderboardEntry[]
}

function buildChartData(entries: LeaderboardEntry[]): {
  points: ChartDataPoint[]
  players: ChartPlayer[]
} {
  // Use top 10 active players with track data
  const chartEntries = entries
    .filter((e) => e.track && e.status === 'active')
    .slice(0, 10)

  const players: ChartPlayer[] = chartEntries.map((e, i) => ({
    playerId: e.playerId,
    displayName: e.displayName,
    color: PLAYER_COLORS[i % PLAYER_COLORS.length],
    isLeader: i === 0,
  }))

  // Find how many holes have been played across all players (max)
  const maxHoles = chartEntries.reduce((max, e) => {
    const played = e.track?.filter((h) => h.cumulativeToPar !== null).length ?? 0
    return Math.max(max, played)
  }, 0)

  const points: ChartDataPoint[] = []

  for (let i = 0; i < Math.max(maxHoles, 1); i++) {
    const holeNum = i + 1
    const point: ChartDataPoint = {
      hole: holeNum,
      holeName: HOLE_INFO[i]?.name ?? `Hole ${holeNum}`,
    }

    chartEntries.forEach((entry) => {
      const holeData = entry.track?.[i]
      point[entry.playerId] = holeData?.cumulativeToPar ?? null
    })

    points.push(point)
  }

  return { points, players }
}

// Custom tooltip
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
}

function CustomTooltip({ active, payload, label, players, holeName }: CustomTooltipProps) {
  if (!active || !payload?.length) return null

  const sorted = [...payload]
    .filter((p) => p.value !== null)
    .sort((a, b) => (a.value ?? 0) - (b.value ?? 0))

  return (
    <div className="bg-white border border-masters-light-green rounded-lg shadow-lg p-3 min-w-[160px]">
      <p className="text-[11px] font-semibold text-masters-green uppercase tracking-wide mb-1.5">
        Hole {label} — {holeName}
      </p>
      {sorted.map((item) => {
        const player = players.find((p) => p.playerId === item.dataKey)
        const score = item.value as number
        const isUnder = score < 0
        const isOver = score > 0
        return (
          <div key={item.dataKey} className="flex items-center justify-between gap-3 py-0.5">
            <div className="flex items-center gap-1.5">
              <span
                className="inline-block w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-xs text-gray-700">{player?.displayName ?? item.name}</span>
            </div>
            <span
              className={`text-xs font-semibold tabular-nums ${
                isUnder ? 'text-masters-green' : isOver ? 'text-masters-red' : 'text-gray-600'
              }`}
            >
              {formatScore(score)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// Custom legend
function CustomLegend({ players }: { players: ChartPlayer[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 justify-center px-2 pt-2">
      {players.map((p) => (
        <div key={p.playerId} className="flex items-center gap-1.5">
          <span
            className="inline-block rounded-full shrink-0"
            style={{
              backgroundColor: p.color,
              width: p.isLeader ? 10 : 8,
              height: p.isLeader ? 10 : 8,
            }}
          />
          <span
            className={`text-[11px] font-sans ${
              p.isLeader ? 'font-semibold text-masters-green' : 'text-gray-600'
            }`}
          >
            {p.displayName}
          </span>
        </div>
      ))}
    </div>
  )
}

function yAxisFormatter(value: number) {
  if (value === 0) return 'E'
  if (value > 0) return `+${value}`
  return `${value}`
}

export function ScoreChart({ entries }: ScoreChartProps) {
  const { points, players } = buildChartData(entries)

  if (players.length === 0) {
    return (
      <div className="card p-6 text-center text-gray-400 text-sm">
        No scoring data available yet.
      </div>
    )
  }

  // Y-axis domain: find min/max of all values with padding
  const allValues = points.flatMap((pt) =>
    players.map((p) => pt[p.playerId] as number | null).filter((v) => v !== null)
  ) as number[]
  const minVal = allValues.length ? Math.min(...allValues) : -5
  const maxVal = allValues.length ? Math.max(...allValues) : 5
  const yMin = Math.min(minVal - 1, -1)
  const yMax = Math.max(maxVal + 1, 1)

  // Determine x-axis tick density based on number of holes
  const totalHoles = points.length
  const tickEvery = totalHoles <= 9 ? 1 : 2

  return (
    <div className="card overflow-hidden">
      {/* Chart header */}
      <div className="px-4 pt-4 pb-2 border-b border-gray-100">
        <h2 className="font-serif text-lg text-masters-dark-green">
          Cumulative Score to Par
        </h2>
        <p className="text-xs text-gray-400 mt-0.5">
          Hole-by-hole progression for top players
        </p>
      </div>

      <div className="px-2 pt-4 pb-2">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart
            data={points}
            margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#E5E7EB"
              vertical={false}
            />
            <XAxis
              dataKey="hole"
              type="number"
              domain={[1, 18]}
              ticks={Array.from({ length: 18 }, (_, i) => i + 1).filter(
                (n) => n === 1 || n === 18 || n % tickEvery === 0
              )}
              tick={{ fontSize: 11, fill: '#9CA3AF', fontFamily: 'Inter, system-ui' }}
              tickLine={false}
              axisLine={{ stroke: '#E5E7EB' }}
              label={{
                value: 'Hole',
                position: 'insideBottom',
                offset: -2,
                fontSize: 11,
                fill: '#9CA3AF',
              }}
            />
            <YAxis
              tickFormatter={yAxisFormatter}
              domain={[yMin, yMax]}
              tick={{ fontSize: 11, fill: '#9CA3AF', fontFamily: 'Inter, system-ui' }}
              tickLine={false}
              axisLine={false}
              width={36}
            />
            <ReferenceLine
              y={0}
              stroke="#006747"
              strokeDasharray="5 4"
              strokeWidth={1}
              strokeOpacity={0.4}
              label={{
                value: 'E',
                position: 'left',
                fontSize: 10,
                fill: '#006747',
                opacity: 0.6,
              }}
            />
            <Tooltip
              content={(props) => {
                const holeIndex = (props.label as number) - 1
                const holeName = HOLE_INFO[holeIndex]?.name ?? ''
                return (
                  <CustomTooltip
                    {...(props as { active?: boolean; payload?: TooltipPayloadItem[]; label?: number })}
                    players={players}
                    holeName={holeName}
                  />
                )
              }}
              cursor={{ stroke: '#006747', strokeWidth: 1, strokeDasharray: '3 3' }}
            />
            <Legend content={<CustomLegend players={players} />} />
            {players.map((player) => (
              <Line
                key={player.playerId}
                type="monotone"
                dataKey={player.playerId}
                stroke={player.color}
                strokeWidth={player.isLeader ? 2.5 : 1.5}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
                connectNulls={false}
                name={player.displayName}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
