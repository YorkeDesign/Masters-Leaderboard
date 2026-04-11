import type { LeaderboardEntry } from '../types/masters'

interface LeaderboardTableProps {
  entries: LeaderboardEntry[]
}

function MovementIndicator({ current, previous }: { current: number; previous: number | null }) {
  if (previous === null || current === previous) return null
  const diff = previous - current // positive = moved up
  if (diff > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-masters-green text-[10px] font-semibold ml-1">
        <svg className="w-2.5 h-2.5" viewBox="0 0 8 8" fill="currentColor">
          <path d="M4 0L8 8H0L4 0Z" />
        </svg>
        {diff}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-0.5 text-masters-red text-[10px] font-semibold ml-1">
      <svg className="w-2.5 h-2.5" viewBox="0 0 8 8" fill="currentColor">
        <path d="M4 8L0 0H8L4 8Z" />
      </svg>
      {Math.abs(diff)}
    </span>
  )
}

function ScoreCell({ display, status }: { display: string; status: 'under' | 'over' | 'even' }) {
  const className =
    status === 'under'
      ? 'score-under'
      : status === 'over'
      ? 'score-over'
      : 'score-even'
  return <span className={className}>{display}</span>
}

function StatusBadge({ status }: { status: LeaderboardEntry['status'] }) {
  if (status === 'active') return null
  const labels: Record<string, string> = { cut: 'CUT', wd: 'WD', dq: 'DQ', dns: 'DNS' }
  return (
    <span className="text-[9px] font-semibold text-gray-400 bg-gray-100 px-1 py-0.5 rounded ml-1">
      {labels[status]}
    </span>
  )
}

export function LeaderboardTable({ entries }: LeaderboardTableProps) {
  const active = entries.filter((e) => e.status === 'active').slice(0, 20)
  const nonActive = entries.filter((e) => e.status !== 'active').slice(0, 5)
  const display = [...active, ...nonActive]

  return (
    <div className="card overflow-hidden">
      <div className="px-4 pt-4 pb-2 border-b border-gray-100">
        <h2 className="font-serif text-lg text-masters-dark-green">Leaderboard</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 border-b border-gray-100">
              <th className="text-left px-4 py-2 w-12">Pos</th>
              <th className="text-left px-2 py-2">Player</th>
              <th className="text-right px-3 py-2 w-14">Total</th>
              <th className="text-right px-3 py-2 w-14">Today</th>
              <th className="text-right px-4 py-2 w-12">Thru</th>
            </tr>
          </thead>
          <tbody>
            {display.map((entry, i) => {
              const isLeader = entry.position === 1 && entry.status === 'active'
              const isOdd = i % 2 === 1
              return (
                <tr
                  key={entry.playerId}
                  className={`border-b border-gray-50 transition-colors ${
                    isLeader
                      ? 'bg-masters-light-green'
                      : isOdd
                      ? 'bg-gray-50/40'
                      : 'bg-white'
                  }`}
                >
                  {/* Position */}
                  <td className="px-4 py-2.5 text-left">
                    <span
                      className={`font-semibold tabular-nums ${
                        isLeader ? 'text-masters-green' : 'text-gray-500'
                      } text-xs`}
                    >
                      {entry.positionDisplay}
                    </span>
                    <MovementIndicator
                      current={entry.position}
                      previous={entry.previousPosition}
                    />
                  </td>

                  {/* Player name */}
                  <td className="px-2 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-medium ${
                          isLeader ? 'text-masters-dark-green' : 'text-gray-800'
                        }`}
                      >
                        {entry.firstName} {entry.lastName}
                      </span>
                      <StatusBadge status={entry.status} />
                    </div>
                    <div className="text-[10px] text-gray-400 font-mono">{entry.country}</div>
                  </td>

                  {/* Total */}
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    <ScoreCell display={entry.totalDisplay} status={entry.totalStatus} />
                  </td>

                  {/* Today */}
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                    <ScoreCell display={entry.todayDisplay} status={entry.todayStatus} />
                  </td>

                  {/* Thru */}
                  <td className="px-4 py-2.5 text-right text-xs text-gray-400 font-mono tabular-nums">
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
