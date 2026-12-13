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
    // The image covers the button, so the focus ring goes around the whole card.
    <article className="flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm has-[button:focus-visible]:ring-2 has-[button:focus-visible]:ring-stone-500 has-[button:focus-visible]:ring-offset-2 has-[button:focus-visible]:ring-offset-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:has-[button:focus-visible]:ring-stone-300 dark:has-[button:focus-visible]:ring-offset-stone-900">
      {/* Only the image opens the modal. A native button: Enter and Space open it without extra key handlers. */}
      <button
        type="button"
        aria-label={title}
        onClick={(event) => onOpen(artwork, event.currentTarget)}
        className="group block aspect-[4/3] cursor-pointer overflow-hidden bg-stone-100 focus-visible:outline-none dark:bg-stone-700"
      >
        {showImage ? (
          <img
            src={artwork.imageUrl ?? undefined}
            // Decorative: the button is named by the title.
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-stone-500 dark:text-stone-400">
            No image
          </span>
        )}
      </button>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-lg font-semibold leading-snug text-stone-900 dark:text-stone-100">{title}</p>
        {(artist || date) && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            {artist && (
              <>
                <dt className="text-stone-500 dark:text-stone-400">Artist</dt>
                <dd className="text-stone-800 dark:text-stone-200">{artist}</dd>
              </>
            )}
            {date && (
              <>
                <dt className="text-stone-500 dark:text-stone-400">Date</dt>
                <dd className="text-stone-800 dark:text-stone-200">{date}</dd>
              </>
            )}
          </dl>
        )}
      </div>
    </article>
  )
}
