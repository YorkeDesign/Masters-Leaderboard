import type { LeaderboardEntry } from '../types/masters'
import { formatScore } from '../utils/format'

interface BiggestMoversProps {
  entries: LeaderboardEntry[]
}

interface MoverEntry {
  entry: LeaderboardEntry
  movement: number
}

export function BiggestMovers({ entries }: BiggestMoversProps) {
  // Find entries that have moved
  const movers: MoverEntry[] = entries
    .filter(
      (e) =>
        e.status === 'active' &&
        e.previousPosition !== null &&
        e.position !== e.previousPosition
    )
    .map((e) => ({
      entry: e,
      movement: (e.previousPosition ?? e.position) - e.position, // positive = up
    }))
    .sort((a, b) => Math.abs(b.movement) - Math.abs(a.movement))
    .slice(0, 3)

  // Also highlight leader
  const leader = entries.find((e) => e.position === 1 && e.status === 'active')

  if (movers.length === 0 && !leader) return null

  return (
    <div className="card p-4">
      <h2 className="font-serif text-lg text-masters-dark-green dark:text-green-400 mb-3">Highlights</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Leader card */}
        {leader && (
          <div className="bg-masters-light-green dark:bg-green-950/40 rounded-lg p-3 border border-masters-green/20 dark:border-green-900/50">
            <div className="flex items-center gap-1.5 mb-1">
              <svg width="10" height="12" viewBox="0 0 10 12" fill="#FFD700">
                <polygon points="5,0 7,4 10,4 7.5,7 8.5,11 5,9 1.5,11 2.5,7 0,4 3,4" />
              </svg>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-masters-green">
                Leader
              </span>
            </div>
            <div className="font-medium text-masters-dark-green dark:text-green-300 text-sm">
              {leader.firstName} {leader.lastName}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-lg font-serif font-bold text-masters-green dark:text-green-400">
                {leader.totalDisplay}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Thru {leader.thruDisplay}
              </span>
            </div>
          </div>
        )}

        {/* Biggest movers */}
        {movers.map(({ entry, movement }) => {
          const isUp = movement > 0
          return (
            <div
              key={entry.playerId}
              className={`rounded-lg p-3 border ${
                isUp
                  ? 'bg-green-50 dark:bg-green-950/30 border-masters-green/15 dark:border-green-900/40'
                  : 'bg-red-50 dark:bg-red-950/20 border-masters-red/15 dark:border-red-900/30'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                {isUp ? (
                  <svg className="w-3 h-3 text-masters-green" viewBox="0 0 8 8" fill="currentColor">
                    <path d="M4 0L8 8H0L4 0Z" />
                  </svg>
                ) : (
                  <svg className="w-3 h-3 text-masters-red" viewBox="0 0 8 8" fill="currentColor">
                    <path d="M4 8L0 0H8L4 8Z" />
                  </svg>
                )}
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                    isUp ? 'text-masters-green' : 'text-masters-red'
                  }`}
                >
                  {isUp ? `Up ${movement}` : `Down ${Math.abs(movement)}`}
                </span>
              </div>
              <div className="font-medium text-gray-800 dark:text-gray-200 text-sm">
                {entry.firstName} {entry.lastName}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={`text-base font-serif font-bold ${
                    entry.totalStatus === 'under'
                      ? 'text-masters-green'
                      : entry.totalStatus === 'over'
                      ? 'text-masters-red'
                      : 'text-gray-700'
                  }`}
                >
                  {entry.totalDisplay}
                </span>
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  #{entry.positionDisplay} • Today {formatScore(entry.today)}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
