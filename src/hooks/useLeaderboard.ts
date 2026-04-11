import { useState, useEffect, useCallback, useRef } from 'react'
import { API_LEADERBOARD, REFRESH_INTERVAL_MS, USE_MOCK_DATA } from '../config/api'
import { normalizeLeaderboard } from '../utils/normalize'
import { mockScoresFeed, mockTrackData } from '../data/mockData'
import type { LeaderboardData } from '../types/masters'

interface UseLeaderboardResult {
  data: LeaderboardData | null
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  lastUpdated: Date | null
  refresh: () => void
}

async function fetchLeaderboard(): Promise<LeaderboardData> {
  if (USE_MOCK_DATA) {
    // Simulate network delay
    await new Promise((r) => setTimeout(r, 400))
    return normalizeLeaderboard(mockScoresFeed, mockTrackData)
  }

  const res = await fetch(API_LEADERBOARD)
  if (!res.ok) {
    throw new Error(`Proxy returned ${res.status}: ${res.statusText}`)
  }
  const json = await res.json()
  return normalizeLeaderboard(json.scores, json.tracks)
}

export function useLeaderboard(): UseLeaderboardResult {
  const [data, setData] = useState<LeaderboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const previousPositionsRef = useRef<Map<string, number>>(new Map())

  const load = useCallback(async (isInitial = false) => {
    if (!isInitial) setIsRefreshing(true)
    try {
      const result = await fetchLeaderboard()

      // Inject previous positions for movement tracking
      result.entries = result.entries.map((entry) => ({
        ...entry,
        previousPosition: previousPositionsRef.current.get(entry.playerId) ?? null,
      }))

      // Update previous positions map from what we just received
      result.entries.forEach((e) => {
        previousPositionsRef.current.set(e.playerId, e.position)
      })

      setData(result)
      setLastUpdated(new Date())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leaderboard')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    load(true)

    intervalRef.current = setInterval(() => {
      load(false)
    }, REFRESH_INTERVAL_MS)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [load])

  return {
    data,
    isLoading,
    isRefreshing,
    error,
    lastUpdated,
    refresh: () => load(false),
  }
}
