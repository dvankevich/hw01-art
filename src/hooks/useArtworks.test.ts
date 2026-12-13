import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type Artwork, type ArtworksPage, searchArtworks } from '../api/artworks'
import { deferred } from '../test/utils'
import { type Search, useArtworks } from './useArtworks'

vi.mock('../api/artworks', () => ({
  searchArtworks: vi.fn(),
}))

const searchMock = vi.mocked(searchArtworks)

const artwork: Artwork = {
  id: 1,
  title: 'A',
  artist_title: null,
  date_display: null,
  image_id: null,
  imageUrl: null,
}

const onePage = (artworks: Artwork[], totalPages = 1): ArtworksPage => ({ artworks, totalPages })

/** Renders the hook with one search object: a new object on each render would refetch forever. */
function renderArtworks(limit: number, search: Search, page = 1) {
  return renderHook(() => useArtworks(limit, search, page))
}

beforeEach(() => {
  searchMock.mockReset()
})

describe('useArtworks', () => {
  it.each(['', '   '])('is idle and loads nothing for the query %j', async (query) => {
    const { result } = renderArtworks(3, { query, id: 1 })

    expect(result.current).toEqual({ status: 'idle' })
    await Promise.resolve()
    expect(searchMock).not.toHaveBeenCalled()
  })

  it('starts loading, then returns the page of the trimmed query and the total pages', async () => {
    searchMock.mockResolvedValue(onePage([artwork], 7))

    const { result } = renderArtworks(9, { query: '  cats ', id: 1 }, 2)

    expect(result.current).toEqual({ status: 'loading' })
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'success', artworks: [artwork], totalPages: 7 }),
    )
    expect(searchMock).toHaveBeenCalledWith('cats', 9, 2, expect.any(AbortSignal))
  })

  it('returns the error message', async () => {
    searchMock.mockRejectedValue(new Error('HTTP 500'))
    const { result } = renderArtworks(3, { query: 'cat', id: 0 })
    await waitFor(() => expect(result.current).toEqual({ status: 'error', message: 'HTTP 500' }))
  })

  it('turns a non-Error rejection into a string message', async () => {
    searchMock.mockRejectedValue('offline')
    const { result } = renderArtworks(3, { query: 'cat', id: 0 })
    await waitFor(() => expect(result.current).toEqual({ status: 'error', message: 'offline' }))
  })

  it('fetches again for a new search object with the same query', async () => {
    searchMock.mockResolvedValue(onePage([]))
    const { rerender } = renderHook(({ search }) => useArtworks(3, search, 1), {
      initialProps: { search: { query: 'cat', id: 1 } as Search },
    })
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(1))

    rerender({ search: { query: 'cat', id: 2 } })

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
  })

  it('fetches the new page when the page changes', async () => {
    searchMock.mockResolvedValue(onePage([], 5))
    const search = { query: 'cat', id: 0 }
    const { rerender } = renderHook(({ page }) => useArtworks(3, search, page), {
      initialProps: { page: 1 },
    })
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(1))

    rerender({ page: 2 })

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
    expect(searchMock).toHaveBeenLastCalledWith('cat', 3, 2, expect.any(AbortSignal))
  })

  it('aborts the old request and ignores its late result when the limit changes', async () => {
    const first = deferred<ArtworksPage>()
    const second = deferred<ArtworksPage>()
    searchMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const search = { query: 'cat', id: 0 }

    const { result, rerender } = renderHook(({ limit }) => useArtworks(limit, search, 1), {
      initialProps: { limit: 3 },
    })
    const firstSignal = searchMock.mock.calls[0][3] as AbortSignal

    rerender({ limit: 6 })
    expect(firstSignal.aborted).toBe(true)

    second.resolve(onePage([{ ...artwork, id: 2 }]))
    await waitFor(() => expect(result.current.status).toBe('success'))
    first.resolve(onePage([artwork]))
    await Promise.resolve()

    expect(result.current).toEqual({
      status: 'success',
      artworks: [{ ...artwork, id: 2 }],
      totalPages: 1,
    })
  })

  it('aborts the request on unmount and ignores its error', async () => {
    const pending = deferred<ArtworksPage>()
    searchMock.mockReturnValue(pending.promise)

    const { result, unmount } = renderArtworks(3, { query: 'cat', id: 0 })
    const signal = searchMock.mock.calls[0][3] as AbortSignal
    unmount()

    expect(signal.aborted).toBe(true)
    pending.reject(new DOMException('Aborted', 'AbortError'))
    await Promise.resolve()
    expect(result.current).toEqual({ status: 'loading' })
  })
})
