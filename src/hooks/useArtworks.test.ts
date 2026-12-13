import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type Artwork, fetchArtworks, searchArtworks } from '../api/artworks'
import { deferred } from '../test/utils'
import { type Search, useArtworks } from './useArtworks'

vi.mock('../api/artworks', () => ({
  fetchArtworks: vi.fn(),
  searchArtworks: vi.fn(),
}))

const fetchMock = vi.mocked(fetchArtworks)
const searchMock = vi.mocked(searchArtworks)

const artwork: Artwork = {
  id: 1,
  title: 'A',
  artist_title: null,
  date_display: null,
  image_id: null,
  imageUrl: null,
}

/** Renders the hook with one search object: a new object on each render would refetch forever. */
function renderArtworks(limit: number, search: Search) {
  return renderHook(() => useArtworks(limit, search))
}

beforeEach(() => {
  fetchMock.mockReset()
  searchMock.mockReset()
})

describe('useArtworks', () => {
  it('starts loading, then returns the catalog', async () => {
    fetchMock.mockResolvedValue([artwork])

    const { result } = renderArtworks(6, { query: '', id: 0 })

    expect(result.current).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current).toEqual({ status: 'success', artworks: [artwork] }))
    expect(fetchMock).toHaveBeenCalledWith(6, expect.any(AbortSignal))
    expect(searchMock).not.toHaveBeenCalled()
  })

  it('loads the catalog for a whitespace-only query', async () => {
    fetchMock.mockResolvedValue([])
    renderArtworks(3, { query: '   ', id: 1 })
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce())
    expect(searchMock).not.toHaveBeenCalled()
  })

  it('searches by the trimmed query', async () => {
    searchMock.mockResolvedValue([artwork])

    const { result } = renderArtworks(9, { query: '  cats ', id: 1 })

    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(searchMock).toHaveBeenCalledWith('cats', 9, expect.any(AbortSignal))
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns the error message', async () => {
    fetchMock.mockRejectedValue(new Error('HTTP 500'))
    const { result } = renderArtworks(3, { query: '', id: 0 })
    await waitFor(() => expect(result.current).toEqual({ status: 'error', message: 'HTTP 500' }))
  })

  it('turns a non-Error rejection into a string message', async () => {
    fetchMock.mockRejectedValue('offline')
    const { result } = renderArtworks(3, { query: '', id: 0 })
    await waitFor(() => expect(result.current).toEqual({ status: 'error', message: 'offline' }))
  })

  it('fetches again for a new search object with the same query', async () => {
    searchMock.mockResolvedValue([])
    const { rerender } = renderHook(({ search }) => useArtworks(3, search), {
      initialProps: { search: { query: 'cat', id: 1 } as Search },
    })
    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(1))

    rerender({ search: { query: 'cat', id: 2 } })

    await waitFor(() => expect(searchMock).toHaveBeenCalledTimes(2))
  })

  it('aborts the old request and ignores its late result when the limit changes', async () => {
    const first = deferred<Artwork[]>()
    const second = deferred<Artwork[]>()
    fetchMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const search = { query: '', id: 0 }

    const { result, rerender } = renderHook(({ limit }) => useArtworks(limit, search), {
      initialProps: { limit: 3 },
    })
    const firstSignal = fetchMock.mock.calls[0][1] as AbortSignal

    rerender({ limit: 6 })
    expect(firstSignal.aborted).toBe(true)

    second.resolve([{ ...artwork, id: 2 }])
    await waitFor(() => expect(result.current.status).toBe('success'))
    first.resolve([artwork])
    await Promise.resolve()

    expect(result.current).toEqual({ status: 'success', artworks: [{ ...artwork, id: 2 }] })
  })

  it('aborts the request on unmount and ignores its error', async () => {
    const pending = deferred<Artwork[]>()
    fetchMock.mockReturnValue(pending.promise)

    const { result, unmount } = renderArtworks(3, { query: '', id: 0 })
    const signal = fetchMock.mock.calls[0][1] as AbortSignal
    unmount()

    expect(signal.aborted).toBe(true)
    pending.reject(new DOMException('Aborted', 'AbortError'))
    await Promise.resolve()
    expect(result.current).toEqual({ status: 'loading' })
  })
})
