import { useEffect, useState } from 'react'
import { type Artwork, searchArtworks } from '../api/artworks'

export type ArtworksState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; artworks: Artwork[]; totalPages: number }

export interface Search {
  query: string
  /** Changes on every submit. Each submit creates a new object, so the same query fetches again. */
  id: number
}

interface Result {
  limit: number
  search: Search
  page: number
  state: ArtworksState
}

/**
 * Loads a page of the title search. An empty query loads nothing and returns `idle`.
 * Otherwise returns `loading` until the result for the current arguments arrives, never an older result.
 */
export function useArtworks(limit: number, search: Search, page: number): ArtworksState {
  const [result, setResult] = useState<Result | null>(null)

  const title = search.query.trim()

  useEffect(() => {
    if (!title) return
    const controller = new AbortController()
    const setState = (state: ArtworksState) => setResult({ limit, search, page, state })

    searchArtworks(title, limit, page, controller.signal)
      .then(({ artworks, totalPages }) => {
        if (controller.signal.aborted) return
        setState({ status: 'success', artworks, totalPages })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : String(error)
        setState({ status: 'error', message })
      })

    return () => controller.abort()
  }, [title, limit, search, page])

  if (!title) return { status: 'idle' }
  const current =
    result !== null && result.limit === limit && result.search === search && result.page === page
  return current ? result.state : { status: 'loading' }
}
