import { useState } from 'react'
import type { Artwork } from './api/artworks'
import { ArtworkCard } from './components/ArtworkCard'
import { ArtworkModal } from './components/ArtworkModal'
import { EmptyMessage } from './components/EmptyMessage'
import { ErrorMessage } from './components/ErrorMessage'
import { Loader } from './components/Loader'
import { SearchForm } from './components/SearchForm'
import { ThemeToggle } from './components/ThemeToggle'
import { useArtworks } from './hooks/useArtworks'
import { useCardLimit } from './hooks/useCardLimit'

function App() {
  const limit = useCardLimit()
  // `id` changes on every submit, so submitting the same text again (e.g. after an error) fetches again.
  const [search, setSearch] = useState({ query: '', id: 0 })
  const state = useArtworks(limit, search)
  // The open artwork and the card that opened it (focus returns there on close).
  const [selected, setSelected] = useState<{ artwork: Artwork; trigger: HTMLElement } | null>(null)

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-900">
      <header className="border-b border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-800">
        <div className="mx-auto flex max-w-[1800px] items-center justify-between gap-4 px-4 py-6">
          <div>
            <h1 className="text-2xl font-bold text-stone-900 dark:text-stone-100">Artworks</h1>
            <p className="text-stone-600 dark:text-stone-400">
              From the Art Institute of Chicago collection
            </p>
          </div>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-[1800px] px-4 py-8">
        <SearchForm onSearch={(query) => setSearch((prev) => ({ query, id: prev.id + 1 }))} />
        {state.status === 'loading' && <Loader />}
        {state.status === 'error' && <ErrorMessage message={state.message} />}
        {state.status === 'success' && state.artworks.length === 0 && (
          <EmptyMessage query={search.query} />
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
