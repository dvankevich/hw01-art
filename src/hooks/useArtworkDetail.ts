import { useEffect, useState } from 'react'
import { type ArtworkDetail, fetchArtworkDetail } from '../api/artworks'

export type ArtworkDetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; artwork: ArtworkDetail }

/** Loads one artwork for the detail modal. Aborts the request when `id` changes or on unmount. */
export function useArtworkDetail(id: number): ArtworkDetailState {
  const [state, setState] = useState<ArtworkDetailState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })

    fetchArtworkDetail(id, controller.signal)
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
  }, [id])

  return state
}
