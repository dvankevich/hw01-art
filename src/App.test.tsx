import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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

/** Artworks with ids `from`…`from + count - 1`. */
function artworks(count: number, from = 1) {
  return Array.from({ length: count }, (_, i) => apiArtwork(from + i))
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

const isRandomRequest = (url: URL) => url.searchParams.has('query[function_score][random_score][seed]')
const isTitleSearch = (url: URL) => url.searchParams.has('query[match][title]')

/**
 * Mocks fetch: the random artwork request returns "Featured 1", "Featured 2"… in turn; the title
 * search pages through `results(title)` (60 artworks by default); detail returns one artwork.
 */
function mockApi({ results = (_title: string): unknown[] => artworks(60) } = {}) {
  let featured = 0
  const fetchMock = vi.fn(async (input: string) => {
    const url = new URL(input, 'http://localhost')
    if (isRandomRequest(url)) {
      featured += 1
      return jsonResponse({ data: [{ ...apiArtwork(500 + featured), title: `Featured ${featured}` }] })
    }
    if (isTitleSearch(url)) return pageOf(results(url.searchParams.get('query[match][title]') ?? ''), url)
    const id = Number(url.pathname.split('/').pop())
    return jsonResponse({ data: { ...apiArtwork(id), title: `Detail ${id}`, artist_display: 'Someone' } })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function requests(fetchMock: ReturnType<typeof mockApi>): URL[] {
  return fetchMock.mock.calls.map(([input]) => new URL(input, 'http://localhost'))
}

/** The URL of the last title search request. */
function lastSearch(fetchMock: ReturnType<typeof mockApi>): URL {
  const searches = requests(fetchMock).filter(isTitleSearch)
  return searches[searches.length - 1]
}

/** Titles of the cards on screen. */
function cardTitles(): string[] {
  return screen.getAllByRole('button', { name: /Artwork \d/ }).map((card) => {
    const match = /Artwork \d+/.exec(card.textContent ?? '')
    return match ? match[0] : ''
  })
}

/** Simulates Back/Forward to `url`: jsdom does not fire popstate on history.back(). */
function popTo(url: string) {
  act(() => {
    window.history.replaceState(null, '', url)
    window.dispatchEvent(new PopStateEvent('popstate'))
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
  describe('home page', () => {
    it('shows a random artwork without cards or pagination', async () => {
      const fetchMock = mockApi()
      render(<App />)

      expect(screen.getByRole('status')).toHaveTextContent('Loading artwork…')
      expect(await screen.findByRole('button', { name: /Featured 1/ })).toBeInTheDocument()
      expect(screen.getByRole('region', { name: 'Random artwork' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Artwork \d/ })).toBeNull()
      expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull()
      expect(requests(fetchMock).map(isRandomRequest)).toEqual([true])
    })

    it('shows another random artwork on request', async () => {
      const user = userEvent.setup()
      const fetchMock = mockApi()
      render(<App />)
      await screen.findByRole('button', { name: /Featured 1/ })

      await user.click(screen.getByRole('button', { name: 'Show another' }))

      expect(await screen.findByRole('button', { name: /Featured 2/ })).toBeInTheDocument()
      const seeds = requests(fetchMock).map((url) =>
        url.searchParams.get('query[function_score][random_score][seed]'),
      )
      expect(seeds).toHaveLength(2)
      expect(seeds[0]).not.toBe(seeds[1])
    })

    it('shows the error message when the random artwork fails to load', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'Server down' }, 500)))
      render(<App />)

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Failed to load the artwork')
      expect(alert).toHaveTextContent('HTTP 500: Server down')
    })

    it('opens the random artwork in the detail modal and returns focus on close', async () => {
      const user = userEvent.setup()
      mockApi()
      render(<App />)
      const featured = await screen.findByRole('button', { name: /Featured 1/ })

      await user.click(featured)

      const dialog = await screen.findByRole('dialog', { name: 'Detail 501' })
      expect(within(dialog).getByText('Someone')).toBeInTheDocument()
      await user.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(featured).toHaveFocus()
    })

    it('ignores a page in the URL without a query', async () => {
      const fetchMock = mockApi()
      window.history.replaceState(null, '', '/?page=3')
      render(<App />)

      expect(await screen.findByRole('button', { name: /Featured 1/ })).toBeInTheDocument()
      expect(window.location.search).toBe('')
      expect(requests(fetchMock).some(isTitleSearch)).toBe(false)
    })

    it('comes back after an empty search', async () => {
      const user = userEvent.setup()
      mockApi()
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })

      await user.clear(screen.getByRole('searchbox'))
      await user.keyboard('{Enter}')

      expect(await screen.findByRole('button', { name: /Featured 1/ })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Artwork \d/ })).toBeNull()
      expect(window.location.search).toBe('')
    })

    it('comes back with the browser Back button from the search results', async () => {
      const user = userEvent.setup()
      mockApi()
      render(<App />)
      await screen.findByRole('button', { name: /Featured 1/ })
      await user.type(screen.getByRole('searchbox'), 'cat{Enter}')
      await screen.findByRole('button', { name: /Artwork 1/ })

      popTo('/')

      expect(await screen.findByRole('button', { name: /Featured 2/ })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Artwork \d/ })).toBeNull()
      expect(screen.getByRole('searchbox')).toHaveValue('')
    })
  })

  describe('header', () => {
    it('holds the logo link, the search form and the theme toggle', () => {
      mockApi()
      render(<App />)

      const header = screen.getByRole('banner')
      expect(within(header).getByRole('link', { name: 'Artworks' })).toHaveAttribute('href', '/')
      expect(within(header).getByRole('searchbox', { name: 'Search by title' })).toBeInTheDocument()
      expect(within(header).getByRole('button', { name: /Switch to/ })).toBeInTheDocument()
    })

    it('goes to the home page from the search results with the logo', async () => {
      const user = userEvent.setup()
      mockApi()
      window.history.replaceState(null, '', '/?q=cat&page=2')
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 7/ })

      await user.click(screen.getByRole('link', { name: 'Artworks' }))

      expect(await screen.findByRole('button', { name: /Featured 1/ })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /Artwork \d/ })).toBeNull()
      expect(window.location.search).toBe('')
      expect(screen.getByRole('searchbox')).toHaveValue('')
    })

    it('leaves a modified click on the logo to the browser (new tab)', () => {
      mockApi()
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)

      const notPrevented = fireEvent.click(screen.getByRole('link', { name: 'Artworks' }), { ctrlKey: true })

      expect(notPrevented).toBe(true)
      expect(window.location.search).toBe('?q=cat')
    })
  })

  describe('search', () => {
    it('shows one card per artwork on the page instead of the random artwork', async () => {
      const user = userEvent.setup()
      const fetchMock = mockApi({ results: () => [apiArtwork(42)] })
      render(<App />)
      await screen.findByRole('button', { name: /Featured 1/ })

      await user.type(screen.getByRole('searchbox'), 'lilies{Enter}')

      expect(await screen.findByRole('button', { name: /Artwork 42/ })).toBeInTheDocument()
      expect(cardTitles()).toEqual(['Artwork 42'])
      expect(screen.queryByRole('region', { name: 'Random artwork' })).toBeNull()
      const url = lastSearch(fetchMock)
      expect(url.pathname).toBe('/api/aic/artworks/search')
      expect(url.searchParams.get('query[match][title]')).toBe('lilies')
      expect(url.searchParams.get('limit')).toBe('6')
      expect(window.location.search).toBe('?q=lilies')
    })

    it('shows a loader while searching', async () => {
      mockApi()
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)

      expect(screen.getByRole('status')).toHaveTextContent('Loading artworks…')
      expect(await screen.findByRole('button', { name: /Artwork 1/ })).toBeInTheDocument()
      expect(screen.queryByRole('status')).toBeNull()
    })

    it('shows the empty message with the query when nothing is found', async () => {
      const user = userEvent.setup()
      mockApi({ results: () => [] })
      render(<App />)
      await screen.findByRole('button', { name: /Featured 1/ })

      await user.type(screen.getByRole('searchbox'), 'unicorn{Enter}')

      expect(await screen.findByText('No artworks found for "unicorn".')).toBeInTheDocument()
    })

    it('shows the error message when the search fails', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ detail: 'Server down' }, 500)))
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Failed to load artworks')
      expect(alert).toHaveTextContent('HTTP 500: Server down')
    })

    it('opens the detail modal from a card and returns focus to it on close', async () => {
      const user = userEvent.setup()
      mockApi()
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)
      const card = await screen.findByRole('button', { name: /Artwork 3/ })

      await user.click(card)

      const dialog = await screen.findByRole('dialog', { name: 'Detail 3' })
      expect(within(dialog).getByText('Someone')).toBeInTheDocument()

      await user.keyboard('{Escape}')

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(card).toHaveFocus()
    })
  })

  describe('pagination', () => {
    it('shows the page buttons and opens the next page', async () => {
      const user = userEvent.setup()
      const fetchMock = mockApi() // 10 pages of 6
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })

      expect(lastSearch(fetchMock).searchParams.get('page')).toBe('1')
      expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')
      expect(screen.getByRole('button', { name: 'Page 10' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '‹ Prev' })).toBeDisabled()

      await user.click(screen.getByRole('button', { name: 'Next ›' }))

      expect(await screen.findByRole('button', { name: /Artwork 7/ })).toBeInTheDocument()
      expect(cardTitles()).toEqual([
        'Artwork 7',
        'Artwork 8',
        'Artwork 9',
        'Artwork 10',
        'Artwork 11',
        'Artwork 12',
      ])
      expect(lastSearch(fetchMock).searchParams.get('page')).toBe('2')
      expect(lastSearch(fetchMock).searchParams.get('query[match][title]')).toBe('cat')
      expect(window.location.search).toBe('?q=cat&page=2')
      expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
      expect(scrollTo).toHaveBeenCalledWith({ top: 0 })
    })

    it('hides the pagination when everything fits on one page', async () => {
      mockApi({ results: () => artworks(4) })
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })
      expect(screen.queryByRole('navigation', { name: 'Pagination' })).toBeNull()
    })

    it('starts a new search on page 1', async () => {
      const user = userEvent.setup()
      const fetchMock = mockApi({ results: (title) => (title === 'dog' ? artworks(8, 101) : artworks(60)) })
      window.history.replaceState(null, '', '/?q=cat&page=3')
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 13/ })

      await user.clear(screen.getByRole('searchbox'))
      await user.type(screen.getByRole('searchbox'), 'dog{Enter}')

      expect(await screen.findByRole('button', { name: /Artwork 101/ })).toBeInTheDocument()
      expect(lastSearch(fetchMock).searchParams.get('page')).toBe('1')
      expect(window.location.search).toBe('?q=dog')
    })

    it('starts from the query and the page in the URL', async () => {
      const fetchMock = mockApi({ results: () => artworks(20, 201) })
      window.history.replaceState(null, '', '/?q=cats&page=3')
      render(<App />)

      expect(await screen.findByRole('button', { name: /Artwork 213/ })).toBeInTheDocument()
      expect(screen.getByRole('searchbox')).toHaveValue('cats')
      expect(fetchMock).toHaveBeenCalledOnce()
      expect(lastSearch(fetchMock).searchParams.get('query[match][title]')).toBe('cats')
      expect(lastSearch(fetchMock).searchParams.get('page')).toBe('3')
    })

    it('goes back to the previous page and query with the browser Back button', async () => {
      const user = userEvent.setup()
      mockApi({ results: (title) => (title === 'lilies' ? [apiArtwork(42)] : artworks(60)) })
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })
      await user.click(screen.getByRole('button', { name: 'Page 2' }))
      await screen.findByRole('button', { name: /Artwork 7/ })
      await user.clear(screen.getByRole('searchbox'))
      await user.type(screen.getByRole('searchbox'), 'lilies{Enter}')
      await screen.findByRole('button', { name: /Artwork 42/ })

      popTo('/?q=cat&page=2')

      expect(await screen.findByRole('button', { name: /Artwork 7/ })).toBeInTheDocument()
      expect(screen.getByRole('searchbox')).toHaveValue('cat')
      expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
    })

    it('keeps the first card on screen when the page size changes', async () => {
      const media = mockMatchMedia(40) // 6 cards
      const fetchMock = mockApi()
      window.history.replaceState(null, '', '/?q=cat&page=3') // cards 13–18
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 13/ })

      act(() => media.setWidth(64)) // 3 columns → 9 cards: card 13 is on page 2 (10–18)

      expect(await screen.findByRole('button', { name: /Artwork 10(?!\d)/ })).toBeInTheDocument()
      expect(cardTitles()).toHaveLength(9)
      expect(window.location.search).toBe('?q=cat&page=2')
      // No request for page 3 with 9 cards on the way.
      expect(
        requests(fetchMock).map((url) => [url.searchParams.get('limit'), url.searchParams.get('page')]),
      ).toEqual([
        ['6', '3'],
        ['9', '2'],
      ])
    })

    it('never requests a search page past the first 1000 results', async () => {
      const fetchMock = mockApi({ results: () => artworks(1200) })
      window.history.replaceState(null, '', '/?q=cat&page=999')
      render(<App />)

      // floor(1000 / 6) = 166: cards 991–996.
      expect(await screen.findByRole('button', { name: /Artwork 991/ })).toBeInTheDocument()
      expect(fetchMock).toHaveBeenCalledOnce()
      expect(lastSearch(fetchMock).searchParams.get('page')).toBe('166')
      expect(window.location.search).toBe('?q=cat&page=166')
      expect(screen.getByRole('button', { name: 'Next ›' })).toBeDisabled()
    })

    it('goes back to the page in the URL from a search with no results', async () => {
      const user = userEvent.setup()
      mockApi({ results: (title) => (title === 'zzzz' ? [] : artworks(60)) })
      window.history.replaceState(null, '', '/?q=cat&page=5') // cards 25–30
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 25/ })
      await user.clear(screen.getByRole('searchbox'))
      await user.type(screen.getByRole('searchbox'), 'zzzz{Enter}')
      await screen.findByText('No artworks found for "zzzz".')

      popTo('/?q=cat&page=5')

      expect(await screen.findByRole('button', { name: /Artwork 25/ })).toBeInTheDocument()
      expect(window.location.search).toBe('?q=cat&page=5')
    })

    it('keeps the first card when the page size grows on a deep search page', async () => {
      const media = mockMatchMedia(40) // 6 cards
      const fetchMock = mockApi({ results: () => artworks(1200) })
      window.history.replaceState(null, '', '/?q=cat&page=160') // cards 955–960
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 955/ })

      act(() => media.setWidth(96)) // 5 columns → 15 cards: card 955 is on page 64 (946–960)

      expect(await screen.findByRole('button', { name: /Artwork 946/ })).toBeInTheDocument()
      expect(lastSearch(fetchMock).searchParams.get('page')).toBe('64')
      expect(window.location.search).toBe('?q=cat&page=64')
    })

    it('closes the open artwork when the browser goes back', async () => {
      const user = userEvent.setup()
      mockApi()
      window.history.replaceState(null, '', '/?q=cat')
      render(<App />)
      await screen.findByRole('button', { name: /Artwork 1/ })
      await user.click(screen.getByRole('button', { name: 'Page 2' }))
      await user.click(await screen.findByRole('button', { name: /Artwork 7/ }))
      await screen.findByRole('dialog', { name: 'Detail 7' })

      popTo('/?q=cat')

      expect(screen.queryByRole('dialog')).toBeNull()
      expect(await screen.findByRole('button', { name: /Artwork 1(?!\d)/ })).toBeInTheDocument()
    })

    it('moves to the last page when the page in the URL is past the end', async () => {
      const fetchMock = mockApi({ results: () => artworks(20) }) // 4 pages of 6
      window.history.replaceState(null, '', '/?q=cat&page=99')
      render(<App />)

      expect(await screen.findByRole('button', { name: /Artwork 19/ })).toBeInTheDocument()
      expect(lastSearch(fetchMock).searchParams.get('page')).toBe('4')
      expect(window.location.search).toBe('?q=cat&page=4')
    })
  })
})
