import type { ScoreStatus } from '../types/masters'

/** Convert a numeric score-to-par into display string: -4 → "-4", 0 → "E", 3 → "+3" */
export function formatScore(score: number | null | undefined): string {
  if (score == null) return '-'
  if (score === 0) return 'E'
  if (score < 0) return `${score}`
  return `+${score}`
}

/** Classify a numeric score for styling */
export function scoreStatus(score: number | null | undefined): ScoreStatus {
  if (score == null || score === 0) return 'even'
  return score < 0 ? 'under' : 'over'
}

/** Format position number with tie prefix: (3, true) → "T3", (1, false) → "1" */
export function formatPosition(position: number, tied: boolean): string {
  if (tied) return `T${position}`
  return `${position}`
}

/** Format thru holes: 18 or 'F' → "F", 0 → "-", n → "9" */
export function formatThru(thru: number | 'F' | '-'): string {
  if (thru === 'F') return 'F'
  if (thru === '-' || thru === 0) return '-'
  return String(thru)
}

/** Short display name: "Scottie Scheffler" → "S. Scheffler" */
export function shortName(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}. ${lastName}`
}

/** Format a Date as HH:MM:SS */
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}
