import { formatTime } from '../utils/format'
import { USE_MOCK_DATA } from '../config/api'

const BG_PRESETS = [
  { color: '#030712', label: 'Black' },
  { color: '#111827', label: 'Dark Gray' },
  { color: '#052e16', label: 'Dark Green' },
  { color: '#0c1a3d', label: 'Dark Blue' },
  { color: '#1c1917', label: 'Warm Black' },
]

interface HeaderProps {
  tournamentName: string
  currentRound: number
  status: 'pre' | 'active' | 'complete'
  lastUpdated: Date | null
  isRefreshing: boolean
  onRefresh: () => void
  isDark: boolean
  onToggleDark: () => void
  bgColor: string
  onBgColorChange: (color: string) => void
  lineStyle: 'classic' | 'vivid'
  onLineStyleChange: (style: 'classic' | 'vivid') => void
}

export function Header({
  tournamentName,
  currentRound,
  status,
  lastUpdated,
  isRefreshing,
  onRefresh,
  isDark,
  onToggleDark,
  bgColor,
  onBgColorChange,
  lineStyle,
  onLineStyleChange,
}: HeaderProps) {
  const statusLabel =
    status === 'pre'
      ? 'Pre-Tournament'
      : status === 'complete'
      ? 'Tournament Complete'
      : `Round ${currentRound} • In Progress`

  return (
    <header className="bg-masters-green dark:bg-masters-dark-green text-white">
      <div className="px-4 md:px-6 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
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

          <div className="flex flex-col items-end gap-1.5 pt-1 shrink-0">
            {/* Projection mode toggle */}
            <button
              onClick={onToggleDark}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to projection mode'}
              className="flex items-center gap-1.5 text-xs text-green-200 hover:text-white transition-colors px-2 py-1 rounded border border-green-600/40 hover:border-green-400/60 dark:border-green-700/60"
            >
              {isDark ? (
                <>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <circle cx="8" cy="8" r="3" />
                    <line x1="8" y1="1" x2="8" y2="2.5" />
                    <line x1="8" y1="13.5" x2="8" y2="15" />
                    <line x1="1" y1="8" x2="2.5" y2="8" />
                    <line x1="13.5" y1="8" x2="15" y2="8" />
                    <line x1="3" y1="3" x2="4.1" y2="4.1" />
                    <line x1="11.9" y1="11.9" x2="13" y2="13" />
                    <line x1="13" y1="3" x2="11.9" y2="4.1" />
                    <line x1="4.1" y1="11.9" x2="3" y2="13" />
                  </svg>
                  <span>Light</span>
                </>
              ) : (
                <>
                  {/* Projector screen icon */}
                  <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="1" y="2" width="14" height="9" rx="1.5" />
                    <line x1="8" y1="11" x2="8" y2="14" />
                    <line x1="5" y1="14" x2="11" y2="14" />
                  </svg>
                  <span>Projection</span>
                </>
              )}
            </button>

            {/* Projection controls — only visible in dark mode */}
            {isDark && (
              <div className="flex items-center gap-1.5">
                {/* Background color presets */}
                {BG_PRESETS.map((preset) => (
                  <button
                    key={preset.color}
                    onClick={() => onBgColorChange(preset.color)}
                    title={preset.label}
                    className={`w-4 h-4 rounded-full border-2 transition-colors ${
                      bgColor === preset.color ? 'border-masters-gold' : 'border-green-600/40 hover:border-green-400/60'
                    }`}
                    style={{ backgroundColor: preset.color }}
                  />
                ))}
                {/* Custom color picker */}
                <label className="relative cursor-pointer" title="Custom background color">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => onBgColorChange(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <span className="flex items-center justify-center w-4 h-4 rounded-full border-2 border-green-600/40 hover:border-green-400/60 text-[8px] text-green-200" style={{ backgroundColor: bgColor }}>
                    +
                  </span>
                </label>

                <span className="w-px h-4 bg-green-600/40 mx-0.5" />

                {/* Line style toggle */}
                <button
                  onClick={() => onLineStyleChange(lineStyle === 'classic' ? 'vivid' : 'classic')}
                  title={lineStyle === 'classic' ? 'Switch to vivid lines' : 'Switch to classic lines'}
                  className={`text-[10px] transition-colors px-1.5 py-0.5 rounded border ${
                    lineStyle === 'classic'
                      ? 'text-masters-gold border-masters-gold/60'
                      : 'text-green-200 hover:text-white border-green-600/40 hover:border-green-400/60'
                  }`}
                >
                  {lineStyle === 'classic' ? 'Classic' : 'Vivid'}
                </button>

                <span className="w-px h-4 bg-green-600/40 mx-0.5" />

                {/* Fullscreen */}
                <button
                  onClick={() => {
                    if (document.fullscreenElement) {
                      document.exitFullscreen()
                    } else {
                      document.documentElement.requestFullscreen()
                    }
                  }}
                  title="Toggle fullscreen"
                  className="flex items-center gap-1 text-[10px] text-green-200 hover:text-white transition-colors px-1.5 py-0.5 rounded border border-green-600/40 hover:border-green-400/60"
                >
                  <svg className="w-3 h-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="1,5 1,1 5,1" />
                    <polyline points="11,1 15,1 15,5" />
                    <polyline points="15,11 15,15 11,15" />
                    <polyline points="5,15 1,15 1,11" />
                  </svg>
                  Full
                </button>

                {/* Popup windows at specific aspect ratios */}
                {(['16/9', '4/3'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => {
                      const [rw, rh] = ratio.split('/').map(Number)
                      const maxH = Math.round(screen.height * 0.85)
                      const h = maxH
                      const w = Math.round(h * (rw / rh))
                      const left = Math.round((screen.width - w) / 2)
                      const top = Math.round((screen.height - h) / 2)
                      window.open(
                        window.location.href,
                        '_blank',
                        `width=${w},height=${h},left=${left},top=${top},menubar=no,toolbar=no,location=no,status=no`
                      )
                    }}
                    title={`Open ${ratio.replace('/', ':')} popup window`}
                    className="flex items-center gap-1 text-[10px] text-green-200 hover:text-white transition-colors px-1.5 py-0.5 rounded border border-green-600/40 hover:border-green-400/60"
                  >
                    <svg className="w-3 h-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="12" height="12" rx="1.5" />
                      <line x1="2" y1="5" x2="14" y2="5" />
                    </svg>
                    {ratio.replace('/', ':')}
                  </button>
                ))}
              </div>
            )}

            {/* Refresh */}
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
