import { describe, expect, it, vi } from 'vitest'
import { fetchArtworkDetail, fetchArtworks, searchArtworks } from './artworks'

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json' },
    ...init,
  })
}

function mockFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function requestedUrl(fetchMock: ReturnType<typeof vi.fn>): URL {
  return new URL(fetchMock.mock.calls[0][0] as string, 'http://localhost')
}

const apiArtwork = {
  id: 1,
  title: 'Nighthawks',
  artist_title: 'Edward Hopper',
  date_display: '1942',
  image_id: 'abc',
}

describe('fetchArtworks', () => {
  it('requests the list with the limit, only the card fields and the signal', async () => {
    const fetchMock = mockFetch(jsonResponse({ data: [] }))
    const controller = new AbortController()

    await fetchArtworks(6, controller.signal)

    const url = requestedUrl(fetchMock)
    expect(url.pathname).toBe('/api/aic/artworks')
    expect(url.searchParams.get('limit')).toBe('6')
    expect(url.searchParams.get('fields')).toBe('id,title,artist_title,date_display,image_id')
    expect(fetchMock.mock.calls[0][1]).toEqual({ signal: controller.signal })
  })

  it('adds imageUrl through the /iiif proxy path for the default IIIF server', async () => {
    mockFetch(
      jsonResponse({
        data: [apiArtwork, { ...apiArtwork, id: 2, image_id: null }],
        config: { iiif_url: 'https://www.artic.edu/iiif/2' },
      }),
    )

    const artworks = await fetchArtworks(3)

    expect(artworks).toEqual([
      { ...apiArtwork, imageUrl: '/iiif/2/abc/full/843,/0/default.jpg' },
      { ...apiArtwork, id: 2, image_id: null, imageUrl: null },
    ])
  })

  it('uses the default IIIF path when the config is missing', async () => {
    mockFetch(jsonResponse({ data: [apiArtwork] }))
    const [artwork] = await fetchArtworks(3)
    expect(artwork.imageUrl).toBe('/iiif/2/abc/full/843,/0/default.jpg')
  })

  it('keeps the full URL for another IIIF origin and drops trailing slashes', async () => {
    mockFetch(
      jsonResponse({ data: [apiArtwork], config: { iiif_url: 'https://images.example.org/iiif/3//' } }),
    )
    const [artwork] = await fetchArtworks(3)
    expect(artwork.imageUrl).toBe('https://images.example.org/iiif/3/abc/full/843,/0/default.jpg')
  })

  it('falls back to the default IIIF path for an invalid iiif_url', async () => {
    mockFetch(jsonResponse({ data: [apiArtwork], config: { iiif_url: 'http://[invalid' } }))
    const [artwork] = await fetchArtworks(3)
    expect(artwork.imageUrl).toBe('/iiif/2/abc/full/843,/0/default.jpg')
  })

  it('throws with the status and the API detail', async () => {
    mockFetch(jsonResponse({ status: 403, error: 'Forbidden', detail: 'No user agent' }, { status: 403 }))
    await expect(fetchArtworks(3)).rejects.toThrow('HTTP 403: No user agent')
  })

  it('throws with the API error when there is no detail', async () => {
    mockFetch(jsonResponse({ error: 'Not found' }, { status: 404 }))
    await expect(fetchArtworks(3)).rejects.toThrow('HTTP 404: Not found')
  })

  it('throws with the status text when the body is not JSON', async () => {
    mockFetch(new Response('<html>oops</html>', { status: 502, statusText: 'Bad Gateway' }))
    await expect(fetchArtworks(3)).rejects.toThrow('HTTP 502: Bad Gateway')
  })

  it('throws with only the status when there is no detail at all', async () => {
    mockFetch(new Response('', { status: 500, statusText: '' }))
    await expect(fetchArtworks(3)).rejects.toThrow(/^HTTP 500$/)
  })
})

describe('searchArtworks', () => {
  it('searches by title with an encoded query', async () => {
    const fetchMock = mockFetch(jsonResponse({ data: [apiArtwork] }))

    const artworks = await searchArtworks('cats & dogs', 9)

    const url = requestedUrl(fetchMock)
    expect(url.pathname).toBe('/api/aic/artworks/search')
    expect(url.searchParams.get('query[match][title]')).toBe('cats & dogs')
    expect(url.searchParams.get('limit')).toBe('9')
    expect(url.searchParams.get('fields')).toBe('id,title,artist_title,date_display,image_id')
    expect(artworks[0].imageUrl).toBe('/iiif/2/abc/full/843,/0/default.jpg')
  })
})

describe('fetchArtworkDetail', () => {
  it('requests one artwork with the detail fields and adds imageUrl', async () => {
    const detail = { id: 7, title: 'Detail', image_id: 'xyz', description: '<p>Text</p>' }
    const fetchMock = mockFetch(jsonResponse({ data: detail }))

    const artwork = await fetchArtworkDetail(7)

    const url = requestedUrl(fetchMock)
    expect(url.pathname).toBe('/api/aic/artworks/7')
    expect(url.searchParams.get('fields')?.split(',')).toEqual([
      'id',
      'title',
      'artist_display',
      'date_display',
      'place_of_origin',
      'medium_display',
      'dimensions',
      'description',
      'short_description',
      'credit_line',
      'gallery_title',
      'is_on_view',
      'artwork_type_title',
      'department_title',
      'image_id',
      'thumbnail',
    ])
    expect(artwork).toEqual({ ...detail, imageUrl: '/iiif/2/xyz/full/843,/0/default.jpg' })
  })

  it('rejects on a non-OK response', async () => {
    mockFetch(jsonResponse({ detail: 'Not found' }, { status: 404 }))
    await expect(fetchArtworkDetail(1)).rejects.toThrow('HTTP 404: Not found')
  })
})
