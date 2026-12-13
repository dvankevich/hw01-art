import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type ArtworkDetail, fetchArtworkDetail } from '../api/artworks'
import { deferred } from '../test/utils'
import { useArtworkDetail } from './useArtworkDetail'

vi.mock('../api/artworks', () => ({ fetchArtworkDetail: vi.fn() }))

const fetchMock = vi.mocked(fetchArtworkDetail)

function detail(id: number): ArtworkDetail {
  return { id, title: `Artwork ${id}` } as ArtworkDetail
}

beforeEach(() => {
  fetchMock.mockReset()
})

describe('useArtworkDetail', () => {
  it('starts loading, then returns the artwork', async () => {
    fetchMock.mockResolvedValue(detail(1))

    const { result } = renderHook(() => useArtworkDetail(1))

    expect(result.current).toEqual({ status: 'loading' })
    await waitFor(() => expect(result.current).toEqual({ status: 'success', artwork: detail(1) }))
    expect(fetchMock).toHaveBeenCalledWith(1, expect.any(AbortSignal))
  })

  it('returns the error message', async () => {
    fetchMock.mockRejectedValue(new Error('HTTP 404: Not found'))
    const { result } = renderHook(() => useArtworkDetail(1))
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'error', message: 'HTTP 404: Not found' }),
    )
  })

  it('turns a non-Error rejection into a string message', async () => {
    fetchMock.mockRejectedValue(404)
    const { result } = renderHook(() => useArtworkDetail(1))
    await waitFor(() => expect(result.current).toEqual({ status: 'error', message: '404' }))
  })

  it('aborts the old request, shows loading and ignores the late result when id changes', async () => {
    const first = deferred<ArtworkDetail>()
    const second = deferred<ArtworkDetail>()
    fetchMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)

    const { result, rerender } = renderHook(({ id }) => useArtworkDetail(id), {
      initialProps: { id: 1 },
    })
    const firstSignal = fetchMock.mock.calls[0][1] as AbortSignal

    rerender({ id: 2 })
    expect(firstSignal.aborted).toBe(true)
    expect(result.current).toEqual({ status: 'loading' })

    first.resolve(detail(1))
    second.resolve(detail(2))
    await waitFor(() => expect(result.current).toEqual({ status: 'success', artwork: detail(2) }))
  })

  it('aborts the request on unmount', () => {
    fetchMock.mockReturnValue(deferred<ArtworkDetail>().promise)
    const { unmount } = renderHook(() => useArtworkDetail(1))
    const signal = fetchMock.mock.calls[0][1] as AbortSignal

    unmount()

    expect(signal.aborted).toBe(true)
  })
})
