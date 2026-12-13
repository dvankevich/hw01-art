import { type MouseEvent, useEffect, useMemo, useState } from 'react'
import { type Artwork, maxSearchPages } from './api/artworks'
import { ArtworkCard } from './components/ArtworkCard'
import { ArtworkModal } from './components/ArtworkModal'
import { EmptyMessage } from './components/EmptyMessage'
import { ErrorMessage } from './components/ErrorMessage'
import { FeaturedArtwork } from './components/FeaturedArtwork'
import { Loader } from './components/Loader'
import { Pagination } from './components/Pagination'
import { SearchForm } from './components/SearchForm'
import { ThemeToggle } from './components/ThemeToggle'
import { useArtworks } from './hooks/useArtworks'
import { useCardLimit } from './hooks/useCardLimit'
import { useRandomArtwork } from './hooks/useRandomArtwork'
import { pageForLimit } from './utils/pagination'
import { buildUrlSearch, readUrlState } from './utils/urlState'

/** Puts the query and the page into the address bar: a new history entry, or in place of the current one. */
function writeUrl(query: string, page: number, mode: 'push' | 'replace') {
  const search = buildUrlSearch({ query, page })
  if (search === window.location.search) return
  const url = `${window.location.pathname}${search}`
  if (mode === 'push') window.history.pushState(null, '', url)
  else window.history.replaceState(null, '', url)
}

/** The home page: a random artwork. Mounted only without a query, so each visit loads a new one. */
function Home({ onOpen }: { onOpen: (artwork: Artwork, trigger: HTMLElement) => void }) {
  const { state, next } = useRandomArtwork()
  return <FeaturedArtwork state={state} onNext={next} onOpen={onOpen} />
}

function App() {
  const limit = useCardLimit()
  // Query and page start from the URL. `id` changes on every submit and Back/Forward, so the same
  // query fetches again (e.g. after an error). `limit` is the page size the page number was set for.
  const [view, setView] = useState(() => ({ ...readUrlState(window.location.search), id: 0, limit }))
  // Remounts the search form on Back/Forward so the field shows the query from the URL.
  const [formKey, setFormKey] = useState(0)

  // The open artwork and the card that opened it (focus returns there on close).
  const [selected, setSelected] = useState<{ artwork: Artwork; trigger: HTMLElement } | null>(null)

  // Set during render, so no request goes out for a page number that is about to change:
  // - the page size changed with the screen width: move to the page with the first card shown so far;
  // - the search API refuses pages past its first 1000 results (HTTP 403): never ask for one;
  // - without a query there are no pages: the home page shows a random artwork.
  let page = view.limit === limit ? view.page : pageForLimit(view.page, view.limit, limit)
  if (view.query) page = Math.min(page, maxSearchPages(limit))
  else page = 1
  if (page !== view.page || limit !== view.limit) setView({ ...view, page, limit })

  const search = useMemo(() => ({ query: view.query, id: view.id }), [view.query, view.id])
  const state = useArtworks(limit, search, view.page)

  // Keeps the URL in step after changes that add no history entry (resize, page past the end).
  useEffect(() => writeUrl(view.query, view.page, 'replace'), [view.query, view.page])

  useEffect(() => {
    function handlePopState() {
      setView((prev) => ({ ...prev, ...readUrlState(window.location.search), id: prev.id + 1 }))
      setFormKey((key) => key + 1)
      // The grid under the open artwork changes, so close it.
      setSelected(null)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // A page past the end (e.g. typed into the URL) comes back empty: go to the last page.
  // `state` always belongs to the current page and query (useArtworks), so an older result never triggers this.
  const pastLastPage =
    state.status === 'success' &&
    state.artworks.length === 0 &&
    view.page > 1 &&
    view.page > state.totalPages
  const lastPage = state.status === 'success' ? state.totalPages : 1
  useEffect(() => {
    if (pastLastPage) setView((prev) => ({ ...prev, page: lastPage }))
  }, [pastLastPage, lastPage])

  function handleSearch(query: string) {
    writeUrl(query, 1, 'push')
    setView((prev) => ({ ...prev, query, page: 1, id: prev.id + 1 }))
  }

  /** The logo link: goes to the home page without a reload. A modified click (new tab) keeps its default. */
  function handleHomeClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    writeUrl('', 1, 'push')
    setView((prev) => ({ ...prev, query: '', page: 1, id: prev.id + 1 }))
    // Clears the search field.
    setFormKey((key) => key + 1)
  }

  function handlePageChange(page: number) {
    writeUrl(view.query, page, 'push')
    setView((prev) => ({ ...prev, page }))
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-900">
      <header className="border-b border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800">
        {/* Narrow screens: logo and theme toggle on the first row, search on its own row below. */}
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center gap-4 px-4 py-6">
          <div className="shrink-0">
            <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">
              <a
                href="/"
                onClick={handleHomeClick}
                className="rounded hover:text-stone-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 dark:hover:text-stone-300"
              >
                Artworks
              </a>
            </h1>
            <p className="text-stone-600 dark:text-stone-400">
              From the Art Institute of Chicago collection
            </p>
          </div>
          <div className="order-last w-full md:order-none md:mx-auto md:w-auto md:max-w-xl md:flex-1">
            <SearchForm key={formKey} initialQuery={view.query} onSearch={handleSearch} />
          </div>
          <div className="ml-auto md:ml-0">
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1800px] px-4 py-8">
        {state.status === 'idle' && (
          <Home onOpen={(artwork, trigger) => setSelected({ artwork, trigger })} />
        )}
        {state.status === 'loading' && <Loader />}
        {state.status === 'error' && <ErrorMessage message={state.message} />}
        {state.status === 'success' && state.artworks.length === 0 && (
          <EmptyMessage query={view.query} />
        )}
        {state.status === 'success' && state.artworks.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {state.artworks.map((artwork) => (
              <ArtworkCard
                key={artwork.id}
                artwork={artwork}
                onOpen={(artwork, trigger) => setSelected({ artwork, trigger })}
              />
            ))}
          </div>
        )}
        {state.status === 'success' && state.artworks.length > 0 && (
          <Pagination page={view.page} totalPages={state.totalPages} onPageChange={handlePageChange} />
        )}
      </main>
      {selected && (
        <ArtworkModal
          key={selected.artwork.id}
          artwork={selected.artwork}
          trigger={selected.trigger}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

export default App
