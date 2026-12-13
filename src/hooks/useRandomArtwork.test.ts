import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type Artwork, fetchRandomArtwork } from '../api/artworks'
import { deferred } from '../test/utils'
import { useRandomArtwork } from './useRandomArtwork'

vi.mock('../api/artworks', () => ({
  fetchRandomArtwork: vi.fn(),
}))

const randomMock = vi.mocked(fetchRandomArtwork)

function artwork(id: number): Artwork {
  return { id, title: `A${id}`, artist_title: null, date_display: null, image_id: 'x', imageUrl: '/x' }
}

beforeEach(() => {
  randomMock.mockReset()
})

describe('useRandomArtwork', () => {
  it('starts loading, then returns a random artwork for a time-based seed', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000)
    randomMock.mockResolvedValue(artwork(1))

    const { result } = renderHook(() => useRandomArtwork())

    expect(result.current.state).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', artwork: artwork(1) }))
    expect(randomMock).toHaveBeenCalledExactlyOnceWith(1000, expect.any(AbortSignal))
  })

  it('loads another artwork with a new seed on next()', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000)
    randomMock.mockResolvedValueOnce(artwork(1)).mockResolvedValueOnce(artwork(2))
    const { result } = renderHook(() => useRandomArtwork())
    await waitFor(() => expect(result.current.state.status).toBe('success'))

    act(() => result.current.next())

    expect(result.current.state).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', artwork: artwork(2) }))
    // The same millisecond still gives a different seed.
    expect(randomMock.mock.calls.map(([seed]) => seed)).toEqual([1000, 1001])
  })

  it('aborts the previous request and ignores its late result', async () => {
    const first = deferred<Artwork>()
    randomMock.mockReturnValueOnce(first.promise).mockResolvedValueOnce(artwork(2))
    const { result } = renderHook(() => useRandomArtwork())
    const firstSignal = randomMock.mock.calls[0][1] as AbortSignal

    act(() => result.current.next())
    expect(firstSignal.aborted).toBe(true)
    await waitFor(() => expect(result.current.state).toEqual({ status: 'success', artwork: artwork(2) }))
    first.resolve(artwork(1))
    await Promise.resolve()

    expect(result.current.state).toEqual({ status: 'success', artwork: artwork(2) })
  })

  it('returns the error message', async () => {
    randomMock.mockRejectedValue(new Error('No artworks to show'))
    const { result } = renderHook(() => useRandomArtwork())
    await waitFor(() =>
      expect(result.current.state).toEqual({ status: 'error', message: 'No artworks to show' }),
    )
  })

  it('aborts the request on unmount', () => {
    randomMock.mockReturnValue(new Promise(() => {}))
    const { unmount } = renderHook(() => useRandomArtwork())
    const signal = randomMock.mock.calls[0][1] as AbortSignal

    unmount()

    expect(signal.aborted).toBe(true)
  })
})
