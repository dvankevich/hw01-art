import { useSyncExternalStore } from 'react'

const ROWS = 3

// Tailwind v4 default breakpoints (rem, as in tailwindcss/theme.css), widest first, with the grid column count for each.
const BREAKPOINTS = [
  { query: '(min-width: 96rem)', columns: 5 },
  { query: '(min-width: 80rem)', columns: 4 },
  { query: '(min-width: 64rem)', columns: 3 },
  { query: '(min-width: 40rem)', columns: 2 },
]

function getColumns(): number {
  const match = BREAKPOINTS.find(({ query }) => window.matchMedia(query).matches)
  return match ? match.columns : 1
}

function subscribe(onChange: () => void): () => void {
  const lists = BREAKPOINTS.map(({ query }) => window.matchMedia(query))
  for (const list of lists) list.addEventListener('change', onChange)
  return () => {
    for (const list of lists) list.removeEventListener('change', onChange)
  }
}

/** Number of cards to load: grid columns for the current screen width × 3 rows (3–15). */
export function useCardLimit(): number {
  return useSyncExternalStore(subscribe, getColumns) * ROWS
}
