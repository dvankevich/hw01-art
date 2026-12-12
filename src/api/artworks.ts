// Served by the Vite proxy (vite.config.ts), which forwards to https://api.artic.edu/api/v1.
const API_URL = '/api/aic/artworks'
const SEARCH_URL = `${API_URL}/search`
const FIELDS = [
  'id',
  'title',
  'artist_display',
  'date_display',
  'artwork_type_title',
  'image_id',
].join(',')

export interface Artwork {
  id: number
  title: string | null
  artist_display: string | null
  date_display: string | null
  artwork_type_title: string | null
  image_id: string | null
  /** Full image URL built from `image_id` and the IIIF base URL, or null. */
  imageUrl: string | null
}

type ApiArtwork = Omit<Artwork, 'imageUrl'>

interface ArtworksResponse {
  data: ApiArtwork[]
  config?: { iiif_url?: string }
}

interface ApiError {
  status?: number
  error?: string
  detail?: string
}

const DEFAULT_IIIF_URL = 'https://www.artic.edu/iiif/2'
// Origin that the Vite `/iiif` proxy forwards to (vite.config.ts).
const PROXIED_IIIF_ORIGIN = 'https://www.artic.edu'

/**
 * Base URL for IIIF images. On the proxied origin, returns only the path
 * (e.g. /iiif/2) so the request goes through the Vite proxy. On any other
 * origin, returns the full URL. Falls back to the default for invalid values.
 */
function getIiifBase(iiifUrl: string | undefined): string {
  let url: URL
  try {
    url = new URL(iiifUrl || DEFAULT_IIIF_URL, PROXIED_IIIF_ORIGIN)
  } catch {
    url = new URL(DEFAULT_IIIF_URL)
  }
  const base = url.origin === PROXIED_IIIF_ORIGIN ? url.pathname : url.href
  return base.replace(/\/+$/, '')
}

/** Fetches a list of artworks and adds `imageUrl`. Throws on a non-OK response. */
async function requestArtworks(url: string, signal?: AbortSignal): Promise<Artwork[]> {
  const response = await fetch(url, { signal })

  if (!response.ok) {
    let detail = response.statusText
    try {
      const body = (await response.json()) as ApiError
      detail = body.detail ?? body.error ?? detail
    } catch {
      // Body is not JSON: keep the status text.
    }
    throw new Error(`HTTP ${response.status}${detail ? `: ${detail}` : ''}`)
  }

  const body = (await response.json()) as ArtworksResponse
  const iiifBase = getIiifBase(body.config?.iiif_url)

  return body.data.map((artwork) => ({
    ...artwork,
    imageUrl: artwork.image_id
      ? `${iiifBase}/${artwork.image_id}/full/843,/0/default.jpg`
      : null,
  }))
}

export function fetchArtworks(limit: number, signal?: AbortSignal): Promise<Artwork[]> {
  return requestArtworks(`${API_URL}?limit=${limit}&fields=${FIELDS}`, signal)
}

/** Searches artworks by title only (Elasticsearch `match` query on the `title` field). */
export function searchArtworks(
  title: string,
  limit: number,
  signal?: AbortSignal,
): Promise<Artwork[]> {
  const params = new URLSearchParams({
    'query[match][title]': title,
    limit: String(limit),
    fields: FIELDS,
  })
  return requestArtworks(`${SEARCH_URL}?${params}`, signal)
}
