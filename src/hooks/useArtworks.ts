import { useEffect, useState } from 'react'
import { type Artwork, fetchArtworks, searchArtworks } from '../api/artworks'

export type ArtworksState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; artworks: Artwork[] }

export interface Search {
  query: string
  /** Changes on every submit. Each submit creates a new object, so the same query fetches again. */
  id: number
}

/** Loads the catalog, or searches by title when `search.query` is not empty. */
export function useArtworks(limit: number, search: Search): ArtworksState {
  const [state, setState] = useState<ArtworksState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })

    const title = search.query.trim()
    const request = title
      ? searchArtworks(title, limit, controller.signal)
      : fetchArtworks(limit, controller.signal)

    request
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
  }, [limit, search])

  return state
}
