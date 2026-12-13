import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockMatchMedia } from '../test/utils'
import { useCardLimit } from './useCardLimit'

describe('useCardLimit', () => {
  it.each([
    [20, 3],
    [40, 6],
    [64, 9],
    [80, 12],
    [96, 15],
    [200, 15],
  ])('at %i rem returns %i cards', (widthRem, expected) => {
    mockMatchMedia(widthRem)
    const { result } = renderHook(() => useCardLimit())
    expect(result.current).toBe(expected)
  })

  it('updates when the screen width crosses a breakpoint', () => {
    const media = mockMatchMedia(30)
    const { result } = renderHook(() => useCardLimit())
    expect(result.current).toBe(3)

    act(() => media.setWidth(70))

    expect(result.current).toBe(9)
  })

  it('removes its listeners on unmount', () => {
    const media = mockMatchMedia(30)
    const { unmount } = renderHook(() => useCardLimit())
    expect(media.listenerCount()).toBeGreaterThan(0)

    unmount()

    expect(media.listenerCount()).toBe(0)
  })
})
