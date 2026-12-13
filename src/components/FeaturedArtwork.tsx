import { useState } from 'react'
import type { Artwork } from '../api/artworks'
import type { RandomArtworkState } from '../hooks/useRandomArtwork'
import { displayValue } from '../utils/display'
import { ErrorMessage } from './ErrorMessage'
import { Loader } from './Loader'

interface FeaturedArtworkProps {
  state: RandomArtworkState
  /** Loads another random artwork. */
  onNext: () => void
  /** Opens the detail modal. `trigger` gets the focus back when the modal closes. */
  onOpen: (artwork: Artwork, trigger: HTMLElement) => void
}

/** The home page: one random artwork with a large image, and a button to show another. */
export function FeaturedArtwork({ state, onNext, onOpen }: FeaturedArtworkProps) {
  return (
    <section aria-labelledby="featured-heading" className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="featured-heading" className="text-xl font-semibold text-stone-900 dark:text-stone-100">
          Random artwork
        </h2>
        <button
          type="button"
          onClick={onNext}
          disabled={state.status === 'loading'}
          className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 enabled:hover:bg-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-400 disabled:cursor-not-allowed disabled:opacity-40 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:enabled:hover:bg-stone-700"
        >
          Show another
        </button>
      </div>
      {state.status === 'loading' && <Loader label="Loading artwork…" />}
      {state.status === 'error' && (
        <ErrorMessage title="Failed to load the artwork" message={state.message} />
      )}
      {state.status === 'success' && (
        // A new key per artwork resets the image error state.
        <FeaturedCard key={state.artwork.id} artwork={state.artwork} onOpen={onOpen} />
      )}
    </section>
  )
}

function FeaturedCard({
  artwork,
  onOpen,
}: {
  artwork: Artwork
  onOpen: FeaturedArtworkProps['onOpen']
}) {
  const title = displayValue(artwork.title) ?? 'Untitled'
  const artist = displayValue(artwork.artist_title)
  const date = displayValue(artwork.date_display)
  // The image can fail to load (e.g. HTTP 404).
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = artwork.imageUrl && !imageFailed

  return (
    // A native button: Enter and Space open the modal without extra key handlers.
    <button
      type="button"
      onClick={(event) => onOpen(artwork, event.currentTarget)}
      className="flex w-full cursor-pointer flex-col overflow-hidden rounded-lg border border-stone-200 bg-white text-left shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:focus-visible:ring-stone-300 dark:focus-visible:ring-offset-stone-900"
    >
      <span className="flex h-[60vh] min-h-64 items-center justify-center bg-stone-100 dark:bg-stone-700">
        {showImage ? (
          <img
            src={artwork.imageUrl ?? undefined}
            // Decorative: the title text inside the button already names it.
            alt=""
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-sm text-stone-500 dark:text-stone-400">No image</span>
        )}
      </span>
      <span className="flex flex-col gap-1 p-5">
        <span className="text-2xl font-semibold leading-snug text-stone-900 dark:text-stone-100">{title}</span>
        {artist && <span className="text-stone-700 dark:text-stone-300">{artist}</span>}
        {date && <span className="text-sm text-stone-500 dark:text-stone-400">{date}</span>}
      </span>
    </button>
  )
}
