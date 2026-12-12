import { ArtworkCard } from './components/ArtworkCard'
import { ErrorMessage } from './components/ErrorMessage'
import { Loader } from './components/Loader'
import { useArtworks } from './hooks/useArtworks'
import { useCardLimit } from './hooks/useCardLimit'

function App() {
  const limit = useCardLimit()
  const state = useArtworks(limit)

  return (
    <div className="min-h-screen bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-[1800px] px-4 py-6">
          <h1 className="text-2xl font-bold text-stone-900">Artworks</h1>
          <p className="text-stone-600">From the Art Institute of Chicago collection</p>
        </div>
      </header>
      <main className="mx-auto max-w-[1800px] px-4 py-8">
        {state.status === 'loading' && <Loader />}
        {state.status === 'error' && <ErrorMessage message={state.message} />}
        {state.status === 'success' && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {state.artworks.map((artwork) => (
              <ArtworkCard key={artwork.id} artwork={artwork} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default App
