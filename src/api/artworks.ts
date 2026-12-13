// Served by the Vite proxy (vite.config.ts), which forwards to https://api.artic.edu/api/v1.
const API_URL = '/api/aic/artworks'
const SEARCH_URL = `${API_URL}/search`
// Only the fields the card shows.
const FIELDS = ['id', 'title', 'artist_title', 'date_display', 'image_id'].join(',')
// Fields for the detail modal.
const DETAIL_FIELDS = [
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
].join(',')

export interface Artwork {
  id: number
  title: string | null
  artist_title: string | null
  date_display: string | null
  image_id: string | null
  /** Full image URL built from `image_id` and the IIIF base URL, or null. */
  imageUrl: string | null
}

export interface ArtworkDetail {
  id: number
  title: string | null
  artist_display: string | null
  date_display: string | null
  place_of_origin: string | null
  medium_display: string | null
  dimensions: string | null
  /** HTML markup: sanitize before rendering. */
  description: string | null
  short_description: string | null
  credit_line: string | null
  gallery_title: string | null
  is_on_view: boolean | null
  artwork_type_title: string | null
  department_title: string | null
  image_id: string | null
  thumbnail: { alt_text?: string | null } | null
  /** Full image URL built from `image_id` and the IIIF base URL, or null. */
  imageUrl: string | null
}

type ApiArtwork = Omit<Artwork, 'imageUrl'>
type ApiArtworkDetail = Omit<ArtworkDetail, 'imageUrl'>

interface ApiConfig {
  iiif_url?: string
}

interface ArtworksResponse {
  data: ApiArtwork[]
  pagination?: { total_pages?: number }
  config?: ApiConfig
}

/** One page of artworks and the number of pages the app can request. */
export interface ArtworksPage {
  artworks: Artwork[]
  totalPages: number
}

// The search endpoint answers HTTP 403 ("You have requested too many results") when
// page × limit is over 1000. The list endpoint has no such limit.
export const MAX_SEARCH_RESULTS = 1000

/** The last search page the API serves for this page size. */
export function maxSearchPages(limit: number): number {
  return Math.floor(MAX_SEARCH_RESULTS / limit)
}

interface ArtworkDetailResponse {
  data: ApiArtworkDetail
  config?: ApiConfig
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

function buildImageUrl(imageId: string | null, config: ApiConfig | undefined): string | null {
  return imageId ? `${getIiifBase(config?.iiif_url)}/${imageId}/full/843,/0/default.jpg` : null
}

/** Fetches JSON. Throws an Error with the HTTP status and API detail on a non-OK response. */
async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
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

  return (await response.json()) as T
}

/**
 * Fetches one page of artworks and adds `imageUrl`. `totalPages` is at least 1 and at most
 * `maxPages`. Throws on a non-OK response.
 */
async function requestArtworks(
  url: string,
  maxPages: number,
  signal?: AbortSignal,
): Promise<ArtworksPage> {
  const body = await requestJson<ArtworksResponse>(url, signal)
  const totalPages = Math.min(body.pagination?.total_pages ?? 1, maxPages)
  return {
    artworks: body.data.map((artwork) => ({
      ...artwork,
      imageUrl: buildImageUrl(artwork.image_id, body.config),
    })),
    totalPages: Math.max(totalPages, 1),
  }
}

export function fetchArtworks(limit: number, page: number, signal?: AbortSignal): Promise<ArtworksPage> {
  return requestArtworks(`${API_URL}?limit=${limit}&page=${page}&fields=${FIELDS}`, Infinity, signal)
}

/** Searches artworks by title only (Elasticsearch `match` query on the `title` field). */
export function searchArtworks(
  title: string,
  limit: number,
  page: number,
  signal?: AbortSignal,
): Promise<ArtworksPage> {
  const params = new URLSearchParams({
    'query[match][title]': title,
    limit: String(limit),
    page: String(page),
    fields: FIELDS,
  })
  return requestArtworks(`${SEARCH_URL}?${params}`, maxSearchPages(limit), signal)
}

/** Fetches one artwork with the fields for the detail modal and adds `imageUrl`. */
export async function fetchArtworkDetail(id: number, signal?: AbortSignal): Promise<ArtworkDetail> {
  const body = await requestJson<ArtworkDetailResponse>(
    `${API_URL}/${id}?fields=${DETAIL_FIELDS}`,
    signal,
  )
  return { ...body.data, imageUrl: buildImageUrl(body.data.image_id, body.config) }
}
