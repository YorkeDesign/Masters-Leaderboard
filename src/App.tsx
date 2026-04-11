import { useLeaderboard } from './hooks/useLeaderboard'
import { Header } from './components/Header'
import { ScoreChart } from './components/ScoreChart'
import { LeaderboardTable } from './components/LeaderboardTable'
import { BiggestMovers } from './components/BiggestMovers'
import { TournamentOffline } from './components/TournamentOffline'

function LoadingSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
      <div className="card h-72 animate-pulse bg-gray-100" />
      <div className="card h-64 animate-pulse bg-gray-100" />
    </div>
  )
}

export default function App() {
  const { data, isLoading, isRefreshing, error, lastUpdated, refresh } = useLeaderboard()

  const tournament = data?.tournament ?? {
    id: '',
    name: 'The Masters Tournament',
    year: 2026,
    currentRound: 2,
    status: 'active' as const,
  }

  return (
    <div className="min-h-screen bg-masters-cream">
      <Header
        tournamentName={tournament.name}
        currentRound={tournament.currentRound}
        status={tournament.status}
        lastUpdated={lastUpdated}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
      />

      <main className="max-w-5xl mx-auto px-4 py-5 space-y-4">
        {isLoading ? (
          <LoadingSkeleton />
        ) : error && !data ? (
          <TournamentOffline error={error} onRetry={refresh} />
        ) : data ? (
          <>
            {/* Hero: line chart */}
            <ScoreChart entries={data.entries} />

            {/* Highlights / movers */}
            <BiggestMovers entries={data.entries} />

            {/* Full leaderboard table */}
            <LeaderboardTable entries={data.entries} />

            {/* Footer spacer */}
            <div className="pb-8 text-center text-[11px] text-gray-300 font-sans">
              Data from Masters.com public feeds • Unofficial
            </div>
          </>
        ) : null}
      </main>
    </div>
  )
}
