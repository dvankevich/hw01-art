import { vi } from 'vitest'

/** A promise with its resolve and reject functions, to control when a mock settles. */
export function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/**
 * Mocks window.matchMedia: a `(min-width: Nrem)` query matches when `widthRem` >= N.
 * `setWidth` changes the width and fires `change` on every list.
 */
export function mockMatchMedia(initialWidthRem: number) {
  let widthRem = initialWidthRem
  const lists: Array<{ list: MediaQueryList; listeners: Set<() => void> }> = []

  const matches = (query: string) => {
    const match = /min-width:\s*([\d.]+)rem/.exec(query)
    return match ? widthRem >= Number(match[1]) : false
  }

  const matchMedia = vi.fn((query: string) => {
    const listeners = new Set<() => void>()
    const list = {
      media: query,
      get matches() {
        return matches(query)
      },
      addEventListener: vi.fn((_type: string, listener: () => void) => listeners.add(listener)),
      removeEventListener: vi.fn((_type: string, listener: () => void) => listeners.delete(listener)),
    } as unknown as MediaQueryList
    lists.push({ list, listeners })
    return list
  })
  vi.stubGlobal('matchMedia', matchMedia)

  return {
    matchMedia,
    listenerCount: () => lists.reduce((count, { listeners }) => count + listeners.size, 0),
    setWidth(nextRem: number) {
      widthRem = nextRem
      for (const { listeners } of lists) for (const listener of listeners) listener()
    },
  }
}
