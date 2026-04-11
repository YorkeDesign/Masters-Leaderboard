import { formatTime } from '../utils/format'
import { USE_MOCK_DATA } from '../config/api'

interface HeaderProps {
  tournamentName: string
  currentRound: number
  status: 'pre' | 'active' | 'complete'
  lastUpdated: Date | null
  isRefreshing: boolean
  onRefresh: () => void
}

export function Header({
  tournamentName,
  currentRound,
  status,
  lastUpdated,
  isRefreshing,
  onRefresh,
}: HeaderProps) {
  const statusLabel =
    status === 'pre'
      ? 'Pre-Tournament'
      : status === 'complete'
      ? 'Tournament Complete'
      : `Round ${currentRound} • In Progress`

  return (
    <header className="bg-masters-green text-white">
      <div className="max-w-5xl mx-auto px-4 py-4">
        {/* Top row: logo mark + title */}
        <div className="flex items-start justify-between gap-3">
          <div>
            {/* Wordmark */}
            <div className="flex items-center gap-2 mb-0.5">
              {/* Augusta flag icon */}
              <svg width="18" height="20" viewBox="0 0 18 20" fill="none" aria-hidden="true">
                <rect x="2" y="0" width="2" height="20" fill="#FFD700" rx="1" />
                <polygon points="4,1 16,6 4,11" fill="#FFD700" />
              </svg>
              <span className="text-xs font-sans font-semibold tracking-[0.15em] uppercase text-masters-gold opacity-90">
                Augusta National
              </span>
            </div>
            <h1 className="font-serif text-2xl md:text-3xl leading-tight tracking-tight">
              {tournamentName}
            </h1>
            <p className="text-sm mt-0.5 text-green-200 font-sans">{statusLabel}</p>
          </div>

          {/* Refresh area */}
          <div className="flex flex-col items-end gap-1 pt-1 shrink-0">
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh leaderboard"
              className="flex items-center gap-1.5 text-xs text-green-200 hover:text-white transition-colors disabled:opacity-50"
            >
              <svg
                className={`w-3.5 h-3.5 ${isRefreshing ? 'refreshing' : ''}`}
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M13.65 2.35A8 8 0 1 0 15 8" />
                <polyline points="15 2 15 8 9 8" />
              </svg>
              {isRefreshing ? 'Updating…' : 'Refresh'}
            </button>
            {lastUpdated && (
              <span className="text-[10px] text-green-300 font-mono tabular-nums">
                {formatTime(lastUpdated)}
              </span>
            )}
            {USE_MOCK_DATA && (
              <span className="text-[10px] bg-masters-gold text-masters-dark-green font-semibold px-1.5 py-0.5 rounded-full">
                DEMO DATA
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
