import { useState, useEffect, useRef } from 'react'
import { useLeaderboard } from './hooks/useLeaderboard'
import { Header } from './components/Header'
import { ScoreChart } from './components/ScoreChart'
import { LeaderboardTable } from './components/LeaderboardTable'
import { BiggestMovers } from './components/BiggestMovers'
import { TournamentOffline } from './components/TournamentOffline'
import { PLAYER_COLORS, PLAYER_COLORS_CLASSIC, PLAYER_COLORS_VIVID } from './config/api'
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

  const [lineStyle, setLineStyle] = useState<'classic' | 'vivid'>(() => {
    try { return (localStorage.getItem('projection-lines') as 'classic' | 'vivid') || 'classic' } catch { return 'classic' }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    try { localStorage.setItem('projection-mode', String(isDark)) } catch { /* ignore */ }
  }, [isDark])

  useEffect(() => {
    try { localStorage.setItem('projection-bg', bgColor) } catch { /* ignore */ }
  }, [bgColor])

  useEffect(() => {
    try { localStorage.setItem('projection-lines', lineStyle) } catch { /* ignore */ }
  }, [lineStyle])

  const tournament = data?.tournament ?? {
    id: '',
    name: 'The Masters Tournament',
    year: 2026,
    currentRound: 2,
    status: 'active' as const,
  }

  // Permanent color assignment — top 20 active players get a color on first load
  // and keep it for the entire session regardless of position changes
  const colorMapRef = useRef(new Map<string, number>())

  const palette = isDark
    ? (lineStyle === 'vivid' ? PLAYER_COLORS_VIVID : PLAYER_COLORS_CLASSIC)
    : PLAYER_COLORS

  // Assign colors to top 20 active players (only new players get new indices)
  if (data) {
    const top20 = data.entries.filter((e) => e.status === 'active').slice(0, 20)
    for (const e of top20) {
      if (!colorMapRef.current.has(e.playerId)) {
        // Find next unused color index
        const usedIndices = new Set(colorMapRef.current.values())
        let idx = 0
        while (usedIndices.has(idx) && idx < palette.length) idx++
        colorMapRef.current.set(e.playerId, idx % palette.length)
      }
    }
  }

  // Chart shows top 10 active players — include anyone in the top 10 positions
  // regardless of whether we have track data (fallback uses leaderboard total)
  const chartEligible = data
    ? data.entries
        .filter((e) => e.status === 'active')
        .slice(0, 10)
    : []

  const chartPlayers: ChartPlayer[] = chartEligible.map((e) => ({
    playerId: e.playerId,
    displayName: e.displayName,
    color: palette[colorMapRef.current.get(e.playerId) ?? 0],
    isLeader: e.position === 1,
  }))

  return (
    <div
      className={`bg-masters-cream transition-colors duration-200 ${
        isDark ? 'h-screen flex flex-col overflow-hidden' : 'min-h-screen'
      }`}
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
        lineStyle={lineStyle}
        onLineStyleChange={setLineStyle}
      />

      <main className={`px-4 md:px-6 py-5 space-y-4 ${isDark ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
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
              fillHeight={isDark}
              lineStyle={lineStyle}
            >
              <LeaderboardTable entries={data.entries} chartPlayers={chartPlayers} />
            </ScoreChart>

            {!isDark && <BiggestMovers entries={data.entries} />}

            {!isDark && (
              <div className="pb-8 text-center text-[11px] text-gray-300 font-sans">
                Data from Masters.com public feeds • Unofficial
              </div>
            )}
          </>
        ) : null}
      </main>
    </div>
  )
}
