interface TournamentOfflineProps {
  error?: string | null
  onRetry: () => void
}

export function TournamentOffline({ error, onRetry }: TournamentOfflineProps) {
  const isNetworkError = error && (error.includes('fetch') || error.includes('network') || error.includes('Failed'))

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center">
      {/* Augusta flag illustration */}
      <div className="mb-6 opacity-30">
        <svg width="60" height="72" viewBox="0 0 60 72" fill="none">
          <rect x="8" y="0" width="6" height="72" fill="#006747" rx="3" />
          <polygon points="14,4 56,20 14,38" fill="#006747" />
        </svg>
      </div>

      <h2 className="font-serif text-2xl text-masters-dark-green mb-2">
        {isNetworkError ? 'Connection Error' : 'Tournament Not Active'}
      </h2>

      <p className="text-gray-500 text-sm max-w-sm leading-relaxed mb-6">
        {isNetworkError
          ? 'Could not reach the proxy server. Make sure the proxy is running with ' +
            'npm run proxy, or enable mock data with VITE_USE_MOCK_DATA=true.'
          : 'The Masters data feeds are only active during tournament week ' +
            '(typically Thursday–Sunday of Masters week in April). ' +
            'Check back during the tournament, or enable demo data to explore the dashboard.'}
      </p>

      {error && (
        <p className="text-[11px] text-gray-400 font-mono bg-gray-100 rounded px-3 py-2 mb-6 max-w-xs break-all">
          {error}
        </p>
      )}

      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 bg-masters-green text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-masters-dark-green transition-colors"
      >
        <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13.65 2.35A8 8 0 1 0 15 8" />
          <polyline points="15 2 15 8 9 8" />
        </svg>
        Try Again
      </button>
    </div>
  )
}
