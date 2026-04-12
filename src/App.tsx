import { useState, useEffect } from 'react'
import { useLeaderboard } from './hooks/useLeaderboard'
import { Header } from './components/Header'
import { ScoreChart } from './components/ScoreChart'
import { LeaderboardTable } from './components/LeaderboardTable'
import { BiggestMovers } from './components/BiggestMovers'
import { TournamentOffline } from './components/TournamentOffline'
import { PLAYER_COLORS } from './config/api'
import type { ChartPlayer } from './types/masters'

function LoadingSkeleton() {
  return (
    <div className="px-4 md:px-6 py-6 space-y-4">
      <div className="card aspect-video animate-pulse bg-gray-100 dark:bg-gray-800" />
    </div>
  )
}

export default function App() {
  const { data, isLoading, isRefreshing, error, lastUpdated, refresh } = useLeaderboard()

  const [isDark, setIsDark] = useState(() => {
    try { return localStorage.getItem('projection-mode') === 'true' } catch { return false }
  })

  const [bgColor, setBgColor] = useState(() => {
    try { return localStorage.getItem('projection-bg') || '#030712' } catch { return '#030712' }
  })

  const [aspectRatio, setAspectRatio] = useState<'16/9' | '4/3'>(() => {
    try { return (localStorage.getItem('projection-aspect') as '16/9' | '4/3') || '16/9' } catch { return '16/9' }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    try { localStorage.setItem('projection-mode', String(isDark)) } catch { /* ignore */ }
  }, [isDark])

  useEffect(() => {
    try { localStorage.setItem('projection-bg', bgColor) } catch { /* ignore */ }
  }, [bgColor])

  useEffect(() => {
    try { localStorage.setItem('projection-aspect', aspectRatio) } catch { /* ignore */ }
  }, [aspectRatio])

  const tournament = data?.tournament ?? {
    id: '',
    name: 'The Masters Tournament',
    year: 2026,
    currentRound: 2,
    status: 'active' as const,
  }

  // Compute chart player colors once — shared by chart and leaderboard
  const chartPlayers: ChartPlayer[] = data
    ? data.entries
        .filter((e) => e.track && e.status === 'active')
        .slice(0, 10)
        .map((e, i) => ({
          playerId: e.playerId,
          displayName: e.displayName,
          color: PLAYER_COLORS[i % PLAYER_COLORS.length],
          isLeader: i === 0,
        }))
    : []

  return (
    <div
      className="min-h-screen bg-masters-cream transition-colors duration-200"
      style={isDark ? { backgroundColor: bgColor, '--card-bg': bgColor } as React.CSSProperties : undefined}
    >
      <Header
        tournamentName={tournament.name}
        currentRound={tournament.currentRound}
        status={tournament.status}
        lastUpdated={lastUpdated}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        isDark={isDark}
        onToggleDark={() => setIsDark((d) => !d)}
        bgColor={bgColor}
        onBgColorChange={setBgColor}
        aspectRatio={aspectRatio}
        onAspectRatioChange={setAspectRatio}
      />

      <main className="px-4 md:px-6 py-5 space-y-4">
        {isLoading ? (
          <LoadingSkeleton />
        ) : error && !data ? (
          <TournamentOffline error={error} onRetry={refresh} />
        ) : data ? (
          <>
            {/* Combined chart + leaderboard card */}
            <ScoreChart
              entries={data.entries}
              chartPlayers={chartPlayers}
              currentRound={tournament.currentRound}
              isDark={isDark}
              aspectRatio={aspectRatio}
            >
              <LeaderboardTable entries={data.entries} chartPlayers={chartPlayers} />
            </ScoreChart>

            {!isDark && <BiggestMovers entries={data.entries} />}

            <div className="pb-8 text-center text-[11px] text-gray-300 dark:text-gray-600 font-sans">
              Data from Masters.com public feeds • Unofficial
            </div>
          </>
        ) : null}
      </main>
    </div>
  )
}
