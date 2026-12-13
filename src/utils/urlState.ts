export interface UrlState {
  query: string
  page: number
}

/** Reads the search query (`q`) and the page (`page`) from a URL query string. An invalid page is 1. */
export function readUrlState(search: string): UrlState {
  const params = new URLSearchParams(search)
  const page = Number(params.get('page'))
  return {
    query: (params.get('q') ?? '').trim(),
    page: Number.isSafeInteger(page) && page >= 1 ? page : 1,
  }
}

/** Builds the URL query string for the state: `?q=…&page=…`, without defaults; `''` when both are default. */
export function buildUrlSearch({ query, page }: UrlState): string {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (page > 1) params.set('page', String(page))
  const search = params.toString()
  return search ? `?${search}` : ''
}
