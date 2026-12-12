import { useState } from 'react'
import type { Artwork } from '../api/artworks'

const UNKNOWN = 'Unknown'

export function ArtworkCard({ artwork }: { artwork: Artwork }) {
  const title = artwork.title || 'Untitled'
  // The image URL can be missing (no image_id) or fail to load (e.g. HTTP 404).
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = artwork.imageUrl && !imageFailed

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="aspect-[4/3] overflow-hidden bg-stone-100">
        {showImage ? (
          <img
            src={artwork.imageUrl ?? undefined}
            alt={title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-stone-500">
            No image
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="text-lg font-semibold leading-snug text-stone-900">{title}</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-stone-500">Artist</dt>
          <dd className="whitespace-pre-line text-stone-800">
            {artwork.artist_display || UNKNOWN}
          </dd>
          <dt className="text-stone-500">Date</dt>
          <dd className="text-stone-800">{artwork.date_display || UNKNOWN}</dd>
          <dt className="text-stone-500">Type</dt>
          <dd className="text-stone-800">{artwork.artwork_type_title || UNKNOWN}</dd>
        </dl>
      </div>
    </article>
  )
}
