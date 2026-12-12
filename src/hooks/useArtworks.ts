import { useEffect, useState } from 'react'
import { fetchArtworks, type Artwork } from '../api/artworks'

export type ArtworksState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; artworks: Artwork[] }

export function useArtworks(limit: number): ArtworksState {
  const [state, setState] = useState<ArtworksState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })

    fetchArtworks(limit, controller.signal)
      .then((artworks) => {
        if (controller.signal.aborted) return
        setState({ status: 'success', artworks })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : String(error)
        setState({ status: 'error', message })
      })

    return () => controller.abort()
  }, [limit])

  return state
}
