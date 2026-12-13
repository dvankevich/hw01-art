import { render, screen, waitFor, within } from '@testing-library/react'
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

/** Mocks fetch: the list returns `limit` artworks, search returns `searchResult`, detail returns one artwork. */
function mockApi({ searchResult = [] as unknown[] } = {}) {
  const fetchMock = vi.fn(async (input: string) => {
    const url = new URL(input, 'http://localhost')
    if (url.pathname === '/api/aic/artworks') {
      const limit = Number(url.searchParams.get('limit'))
      return jsonResponse({ data: Array.from({ length: limit }, (_, i) => apiArtwork(i + 1)) })
    }
    if (url.pathname === '/api/aic/artworks/search') {
      return jsonResponse({ data: searchResult })
    }
    const id = Number(url.pathname.split('/').pop())
    return jsonResponse({ data: { ...apiArtwork(id), title: `Detail ${id}`, artist_display: 'Someone' } })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => {
  mockMatchMedia(40) // 2 columns × 3 rows = 6 cards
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
})
