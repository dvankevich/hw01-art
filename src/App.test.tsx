import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { mockMatchMedia } from './test/utils'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function apiArtwork(id: number) {
  return {
    id,
    title: `Artwork ${id}`,
    artist_title: `Artist ${id}`,
    date_display: '1900',
    image_id: null,
  }
}

/** One page of `items` with the API pagination block. */
function pageOf(items: unknown[], url: URL) {
  const limit = Number(url.searchParams.get('limit'))
  const page = Number(url.searchParams.get('page'))
  return jsonResponse({
    data: items.slice((page - 1) * limit, page * limit),
    pagination: { total_pages: Math.ceil(items.length / limit) },
  })
}

/**
 * Mocks fetch: the list pages through `listTotal` artworks (ids 1…listTotal), search pages
 * through `searchResult`, detail returns one artwork.
 */
function mockApi({ searchResult = [] as unknown[], listTotal = 60 } = {}) {
  const list = Array.from({ length: listTotal }, (_, i) => apiArtwork(i + 1))
  const fetchMock = vi.fn(async (input: string) => {
    const url = new URL(input, 'http://localhost')
    if (url.pathname === '/api/aic/artworks') return pageOf(list, url)
    if (url.pathname === '/api/aic/artworks/search') return pageOf(searchResult, url)
    const id = Number(url.pathname.split('/').pop())
    return jsonResponse({ data: { ...apiArtwork(id), title: `Detail ${id}`, artist_display: 'Someone' } })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

/** The URL of the last request. */
function lastRequest(fetchMock: ReturnType<typeof mockApi>): URL {
  return new URL(fetchMock.mock.calls.at(-1)?.[0] as string, 'http://localhost')
}

/** Titles of the cards on screen. */
function cardTitles(): string[] {
  return screen.getAllByRole('button', { name: /Artwork \d/ }).map((card) => {
    const match = /Artwork \d+/.exec(card.textContent ?? '')
    return match ? match[0] : ''
  })
}

const scrollTo = vi.fn()

beforeEach(() => {
  mockMatchMedia(40) // 2 columns × 3 rows = 6 cards
  window.history.replaceState(null, '', '/')
  scrollTo.mockReset()
  vi.stubGlobal('scrollTo', scrollTo) // jsdom does not implement scrolling
})

describe('App', () => {
  it('shows a loader, then one card per requested artwork', async () => {
    const fetchMock = mockApi()
    render(<App />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading artworks…')
    expect(await screen.findByRole('button', { name: /Artwork 1/ })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Artwork \d/ })).toHaveLength(6)
    expect(screen.queryByRole('status')).toBeNull()
    expect(new URL(fetchMock.mock.calls[0][0], 'http://localhost').searchParams.get('limit')).toBe('6')
  })

  it('shows the error message when loading fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'Server down' }, 500)))
    render(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 500: Server down')
  })

  it('searches by title and shows the results', async () => {
    const user = userEvent.setup()
    const fetchMock = mockApi({ searchResult: [apiArtwork(42)] })
    render(<App />)
    await screen.findByRole('button', { name: /Artwork 1/ })

    await user.type(screen.getByRole('searchbox'), 'lilies{Enter}')

    expect(await screen.findByRole('button', { name: /Artwork 42/ })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Artwork \d/ })).toHaveLength(1)
    const searchUrl = new URL(fetchMock.mock.calls.at(-1)?.[0] as string, 'http://localhost')
    expect(searchUrl.pathname).toBe('/api/aic/artworks/search')
    expect(searchUrl.searchParams.get('query[match][title]')).toBe('lilies')
  })

  it('shows the empty message with the query when nothing is found', async () => {
    const user = userEvent.setup()
    mockApi({ searchResult: [] })
    render(<App />)
    await screen.findByRole('button', { name: /Artwork 1/ })

    await user.type(screen.getByRole('searchbox'), 'unicorn{Enter}')

    expect(await screen.findByText('No artworks found for "unicorn".')).toBeInTheDocument()
  })

  it('opens the detail modal from a card and returns focus to it on close', async () => {
    const user = userEvent.setup()
    mockApi()
    render(<App />)
    const card = await screen.findByRole('button', { name: /Artwork 3/ })

    await user.click(card)

    const dialog = await screen.findByRole('dialog', { name: 'Detail 3' })
    expect(within(dialog).getByText('Someone')).toBeInTheDocument()

    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(card).toHaveFocus()
  })
  describe('pagination', () => {
    it('shows the page buttons and opens the next page', async () => {
      const user = userEvent.setup()
      const fetchMock = mockApi({ listTotal: 60 }) // 10 pages of 6
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })

      expect(lastRequest(fetchMock).searchParams.get('page')).toBe('1')
      expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')
      expect(screen.getByRole('button', { name: 'Page 10' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '‹ Prev' })).toBeDisabled()

      await user.click(screen.getByRole('button', { name: 'Next ›' }))

      expect(await screen.findByRole('button', { name: /Artwork 7/ })).toBeInTheDocument()
      expect(cardTitles()).toEqual(['Artwork 7', 'Artwork 8', 'Artwork 9', 'Artwork 10', 'Artwork 11', 'Artwork 12'])
      expect(lastRequest(fetchMock).searchParams.get('page')).toBe('2')
      expect(window.location.search).toBe('?page=2')
      expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
      expect(scrollTo).toHaveBeenCalledWith({ top: 0 })
    })

    it('hides the pagination when everything fits on one page', async () => {
      mockApi({ listTotal: 4 })
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })
      expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull()
    })

    it('starts a search on page 1 and pages through the results with the query', async () => {
      const user = userEvent.setup()
      const fetchMock = mockApi({ searchResult: Array.from({ length: 8 }, (_, i) => apiArtwork(101 + i)) })
      window.history.replaceState(null, '', '/?page=3')
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 13/ })

      await user.type(screen.getByRole('searchbox'), 'cat{Enter}')

      expect(await screen.findByRole('button', { name: /Artwork 101/ })).toBeInTheDocument()
      expect(lastRequest(fetchMock).searchParams.get('page')).toBe('1')
      expect(window.location.search).toBe('?q=cat')

      await user.click(screen.getByRole('button', { name: 'Page 2' }))

      expect(await screen.findByRole('button', { name: /Artwork 107/ })).toBeInTheDocument()
      expect(cardTitles()).toEqual(['Artwork 107', 'Artwork 108'])
      const url = lastRequest(fetchMock)
      expect(url.pathname).toBe('/api/aic/artworks/search')
      expect(url.searchParams.get('query[match][title]')).toBe('cat')
      expect(url.searchParams.get('page')).toBe('2')
      expect(window.location.search).toBe('?q=cat&page=2')
    })

    it('starts from the query and the page in the URL', async () => {
      const fetchMock = mockApi({ searchResult: Array.from({ length: 20 }, (_, i) => apiArtwork(201 + i)) })
      window.history.replaceState(null, '', '/?q=cats&page=3')
      render(<App />)

      expect(await screen.findByRole('button', { name: /Artwork 213/ })).toBeInTheDocument()
      expect(screen.getByRole('searchbox')).toHaveValue('cats')
      expect(fetchMock).toHaveBeenCalledOnce()
      expect(lastRequest(fetchMock).searchParams.get('query[match][title]')).toBe('cats')
      expect(lastRequest(fetchMock).searchParams.get('page')).toBe('3')
    })

    it('goes back to the previous page and query with the browser Back button', async () => {
      const user = userEvent.setup()
      mockApi({ searchResult: [apiArtwork(42)] })
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })
      await user.click(screen.getByRole('button', { name: 'Page 2' }))
      await screen.findByRole('button', { name: /Artwork 7/ })
      await user.type(screen.getByRole('searchbox'), 'lilies{Enter}')
      await screen.findByRole('button', { name: /Artwork 42/ })

      // jsdom changes the URL on back() but does not fire popstate synchronously: do both by hand.
      act(() => {
        window.history.replaceState(null, '', '/?page=2')
        window.dispatchEvent(new PopStateEvent('popstate'))
      })

      expect(await screen.findByRole('button', { name: /Artwork 7/ })).toBeInTheDocument()
      expect(screen.getByRole('searchbox')).toHaveValue('')
      expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
    })

    it('keeps the first card on screen when the page size changes', async () => {
      const media = mockMatchMedia(40) // 6 cards
      const fetchMock = mockApi({ listTotal: 60 })
      window.history.replaceState(null, '', '/?page=3') // cards 13–18
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 13/ })

      act(() => media.setWidth(64)) // 3 columns → 9 cards: card 13 is on page 2 (10–18)

      expect(await screen.findByRole('button', { name: /Artwork 10(?!\d)/ })).toBeInTheDocument()
      expect(cardTitles()).toHaveLength(9)
      expect(window.location.search).toBe('?page=2')
      const requests = fetchMock.mock.calls.map(([input]) => new URL(input, 'http://localhost').search)
      // No request for page 3 with 9 cards on the way.
      expect(
        requests.map((search) => {
          const params = new URLSearchParams(search)
          return [params.get('limit'), params.get('page')]
        }),
      ).toEqual([
        ['6', '3'],
        ['9', '2'],
      ])
    })

    it('never requests a search page past the first 1000 results', async () => {
      const fetchMock = mockApi({ searchResult: Array.from({ length: 1200 }, (_, i) => apiArtwork(i + 1)) })
      window.history.replaceState(null, '', '/?q=cat&page=999')
      render(<App />)

      // floor(1000 / 6) = 166: cards 991–996.
      expect(await screen.findByRole('button', { name: /Artwork 991/ })).toBeInTheDocument()
      expect(fetchMock).toHaveBeenCalledOnce()
      expect(lastRequest(fetchMock).searchParams.get('page')).toBe('166')
      expect(window.location.search).toBe('?q=cat&page=166')
      expect(screen.getByRole('button', { name: 'Next ›' })).toBeDisabled()
    })

    it('goes back to the page in the URL from a search with no results', async () => {
      const user = userEvent.setup()
      mockApi({ listTotal: 60, searchResult: [] })
      window.history.replaceState(null, '', '/?page=5') // cards 25–30
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 25/ })
      await user.type(screen.getByRole('searchbox'), 'zzzz{Enter}')
      await screen.findByText('No artworks found for "zzzz".')

      act(() => {
        window.history.replaceState(null, '', '/?page=5')
        window.dispatchEvent(new PopStateEvent('popstate'))
      })

      expect(await screen.findByRole('button', { name: /Artwork 25/ })).toBeInTheDocument()
      expect(window.location.search).toBe('?page=5')
    })

    it('keeps the first card when the page size grows on a deep search page', async () => {
      const media = mockMatchMedia(40) // 6 cards
      const fetchMock = mockApi({ searchResult: Array.from({ length: 1200 }, (_, i) => apiArtwork(i + 1)) })
      window.history.replaceState(null, '', '/?q=cat&page=160') // cards 955–960
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 955/ })

      act(() => media.setWidth(96)) // 5 columns → 15 cards: card 955 is on page 64 (946–960)

      expect(await screen.findByRole('button', { name: /Artwork 946/ })).toBeInTheDocument()
      expect(lastRequest(fetchMock).searchParams.get('page')).toBe('64')
      expect(window.location.search).toBe('?q=cat&page=64')
    })

    it('closes the open artwork when the browser goes back', async () => {
      const user = userEvent.setup()
      mockApi()
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })
      await user.click(screen.getByRole('button', { name: 'Page 2' }))
      await user.click(await screen.findByRole('button', { name: /Artwork 7/ }))
      await screen.findByRole('dialog', { name: 'Detail 7' })

      act(() => {
        window.history.replaceState(null, '', '/')
        window.dispatchEvent(new PopStateEvent('popstate'))
      })

      expect(screen.queryByRole('dialog')).toBeNull()
      expect(await screen.findByRole('button', { name: /Artwork 1(?!\d)/ })).toBeInTheDocument()
    })

    it('moves to the last page when the page in the URL is past the end', async () => {
      const fetchMock = mockApi({ listTotal: 20 }) // 4 pages of 6
      window.history.replaceState(null, '', '/?page=99')
      render(<App />)

      expect(await screen.findByRole('button', { name: /Artwork 19/ })).toBeInTheDocument()
      expect(lastRequest(fetchMock).searchParams.get('page')).toBe('4')
      expect(window.location.search).toBe('?page=4')
    })
  })
})
