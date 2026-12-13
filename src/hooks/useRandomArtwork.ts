import { useCallback, useEffect, useState } from 'react'
import { type Artwork, fetchRandomArtwork } from '../api/artworks'

export type RandomArtworkState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; artwork: Artwork }

/**
 * Loads a random artwork on mount; `next()` loads another one. Aborts the previous request
 * when a new one starts and on unmount.
 */
export function useRandomArtwork(): { state: RandomArtworkState; next: () => void } {
  const [state, setState] = useState<RandomArtworkState>({ status: 'loading' })
  // Changes on every `next()`, so the effect runs again.
  const [round, setRound] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })

    // `round` makes the seed differ even when two requests start in the same millisecond.
    fetchRandomArtwork(Date.now() + round, controller.signal)
      .then((artwork) => {
        if (controller.signal.aborted) return
        setState({ status: 'success', artwork })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : String(error)
        setState({ status: 'error', message })
      })

    return () => controller.abort()
  }, [round])

  const next = useCallback(() => setRound((value) => value + 1), [])
  return { state, next }
}
