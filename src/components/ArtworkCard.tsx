import { useState } from 'react'
import type { Artwork } from '../api/artworks'
import { displayValue } from '../utils/display'

interface ArtworkCardProps {
  artwork: Artwork
  /** Opens the detail modal. `trigger` gets the focus back when the modal closes. */
  onOpen: (artwork: Artwork, trigger: HTMLElement) => void
}

export function ArtworkCard({ artwork, onOpen }: ArtworkCardProps) {
  const title = displayValue(artwork.title) ?? 'Untitled'
  const artist = displayValue(artwork.artist_title)
  const date = displayValue(artwork.date_display)
  // The image URL can be missing (no image_id) or fail to load (e.g. HTTP 404).
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = artwork.imageUrl && !imageFailed

  return (
    // A native button: Enter and Space open the modal without extra key handlers.
    <button
      type="button"
      onClick={(event) => onOpen(artwork, event.currentTarget)}
      className="flex cursor-pointer flex-col text-left overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:focus-visible:ring-stone-300 dark:focus-visible:ring-offset-stone-900"
    >
      <span className="block aspect-[4/3] overflow-hidden bg-stone-100 dark:bg-stone-700">
        {showImage ? (
          <img
            src={artwork.imageUrl ?? undefined}
            // Decorative: the title text inside the button already names it.
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-stone-500 dark:text-stone-400">
            No image
          </span>
        )}
      </span>
      <span className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-lg font-semibold leading-snug text-stone-900 dark:text-stone-100">{title}</span>
        {(artist || date) && (
          <span className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            {artist && (
              <>
                <span className="text-stone-500 dark:text-stone-400">Artist</span>
                <span className="text-stone-800 dark:text-stone-200">{artist}</span>
              </>
            )}
            {date && (
              <>
                <span className="text-stone-500 dark:text-stone-400">Date</span>
                <span className="text-stone-800 dark:text-stone-200">{date}</span>
              </>
            )}
          </span>
        )}
      </span>
    </button>
  )
}
