import type { LeaderboardEntry, ChartPlayer } from '../types/masters'

interface LeaderboardTableProps {
  entries: LeaderboardEntry[]
  chartPlayers: ChartPlayer[]
}

function MovementIndicator({ current, previous }: { current: number; previous: number | null }) {
  if (previous === null || current === previous) return null
  const diff = previous - current
  if (diff > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-masters-green text-[9px] font-semibold ml-0.5">
        <svg className="w-2 h-2" viewBox="0 0 8 8" fill="currentColor">
          <path d="M4 0L8 8H0L4 0Z" />
        </svg>
        {diff}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-masters-red text-[9px] font-semibold ml-0.5">
      <svg className="w-2 h-2" viewBox="0 0 8 8" fill="currentColor">
        <path d="M4 8L0 0H8L4 8Z" />
      </svg>
      {Math.abs(diff)}
    </span>
  )
}

function ScoreCell({ display, status }: { display: string; status: 'under' | 'over' | 'even' }) {
  const className =
    status === 'under' ? 'score-under' : status === 'over' ? 'score-over' : 'score-even'
  return <span className={className}>{display}</span>
}

export function LeaderboardTable({ entries, chartPlayers }: LeaderboardTableProps) {
  // Build a map from playerId → chart color for the legend dots
  const colorMap = new Map(chartPlayers.map((p) => [p.playerId, p]))

  const active = entries.filter((e) => e.status === 'active').slice(0, 20)
  const nonActive = entries.filter((e) => e.status !== 'active').slice(0, 5)
  const display = [...active, ...nonActive]

  return (
    <div className="h-full flex flex-col">
      <div className="overflow-y-auto flex-1">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10" style={{ backgroundColor: 'var(--card-bg, white)' }}>
            <tr className="text-[9px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 border-b border-gray-100 dark:border-gray-700">
              <th className="text-left pl-2 pr-0.5 py-1.5 w-5" aria-label="Chart color" />
              <th className="text-left px-0.5 py-1.5 w-8">Pos</th>
              <th className="text-left px-1 py-1.5">Player</th>
              <th className="text-right px-1 py-1.5 w-10">Tot</th>
              <th className="text-right pl-1 pr-2 py-1.5 w-10">Thru</th>
            </tr>
          </thead>
          <tbody>
            {display.map((entry, i) => {
              const isLeader = entry.position === 1 && entry.status === 'active'
              const isOdd = i % 2 === 1
              const chartPlayer = colorMap.get(entry.playerId)

              return (
                <tr
                  key={entry.playerId}
                  className={`border-b border-gray-50 dark:border-gray-800 transition-colors ${
                    isLeader
                      ? 'bg-masters-light-green dark:bg-green-950/50'
                      : isOdd
                      ? 'bg-gray-50/40 dark:bg-gray-800/20'
                      : ''
                  }`}
                >
                  {/* Chart color dot */}
                  <td className="pl-2 pr-0.5 py-1 text-left">
                    {chartPlayer ? (
                      <span
                        className="inline-block rounded-full shrink-0"
                        style={{
                          backgroundColor: chartPlayer.color,
                          width: chartPlayer.isLeader ? 8 : 6,
                          height: chartPlayer.isLeader ? 8 : 6,
                        }}
                      />
                    ) : (
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-gray-200 shrink-0" />
                    )}
                  </td>

                  {/* Position */}
                  <td className="px-0.5 py-1 text-left">
                    <span
                      className={`font-semibold tabular-nums text-[11px] ${
                        isLeader ? 'text-masters-green dark:text-green-400' : 'text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {entry.positionDisplay}
                    </span>
                    <MovementIndicator
                      current={entry.position}
                      previous={entry.previousPosition}
                    />
                  </td>

                  {/* Player name */}
                  <td className="px-1 py-1">
                    <div
                      className={`text-[11px] font-medium truncate leading-tight ${
                        isLeader ? 'text-masters-dark-green dark:text-green-300' : 'text-gray-800 dark:text-gray-200'
                      }`}
                    >
                      {entry.firstName[0]}. {entry.lastName}
                    </div>
                  </td>

                  {/* Total */}
                  <td className="px-1 py-1 text-right font-mono tabular-nums text-[11px]">
                    <ScoreCell display={entry.totalDisplay} status={entry.totalStatus} />
                  </td>

                  {/* Thru */}
                  <td className="pl-1 pr-2 py-1 text-right text-[11px] text-gray-400 dark:text-gray-500 font-mono tabular-nums">
                    {entry.thruDisplay}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
