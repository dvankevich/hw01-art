import { useEffect, useId, useRef, useState } from 'react'
import type { Artwork, ArtworkDetail } from '../api/artworks'
import { useArtworkDetail } from '../hooks/useArtworkDetail'
import { displayValue, sanitizeHtml } from '../utils/display'
import { ErrorMessage } from './ErrorMessage'
import { Loader } from './Loader'
import { RichText } from './RichText'

interface ArtworkModalProps {
  /** The card data: shown while the details load. */
  artwork: Artwork
  /** Gets the focus back when the modal closes. */
  trigger: HTMLElement
  onClose: () => void
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function ArtworkModal({ artwork, trigger, onClose }: ArtworkModalProps) {
  const state = useArtworkDetail(artwork.id)
  const titleId = useId()
  const backdropRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  // Read the latest onClose in the listener without re-running the effect.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const title =
    displayValue(state.status === 'success' ? state.artwork.title : artwork.title) ?? 'Untitled'

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key === 'Tab') trapFocus(event)
    }

    function trapFocus(event: KeyboardEvent) {
      const panel = panelRef.current
      if (!panel) return
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const outside = !panel.contains(active)
      if (event.shiftKey && (active === first || active === panel || outside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || outside)) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      trigger.focus()
    }
  }, [trigger])

  // Backdrop click closes the modal. Esc is the keyboard way to do the same.
  useEffect(() => {
    const backdrop = backdropRef.current
    if (!backdrop) return
    // True when the current mouse press started on the backdrop.
    let pressStartedOnBackdrop = false

    function handleMouseDown(event: MouseEvent) {
      pressStartedOnBackdrop = event.target === backdrop
    }
    function handleClick(event: MouseEvent) {
      // A press that starts inside the panel (e.g. selecting text) and ends on the backdrop does not close.
      if (pressStartedOnBackdrop && event.target === backdrop) onCloseRef.current()
      pressStartedOnBackdrop = false
    }

    backdrop.addEventListener('mousedown', handleMouseDown)
    backdrop.addEventListener('click', handleClick)
    return () => {
      backdrop.removeEventListener('mousedown', handleMouseDown)
      backdrop.removeEventListener('click', handleClick)
    }
  }, [])

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-stone-200 bg-white shadow-xl focus:outline-none dark:border-stone-700 dark:bg-stone-800"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 rounded-lg border border-stone-300 bg-white/90 px-3 py-1 text-sm font-medium text-stone-700 hover:bg-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-400 dark:border-stone-600 dark:bg-stone-800/90 dark:text-stone-200 dark:hover:bg-stone-700"
        >
          Close
        </button>
        {state.status === 'success' ? (
          <ArtworkDetails artwork={state.artwork} title={title} titleId={titleId} />
        ) : (
          <div className="p-6 pt-14">
            <h2 id={titleId} className="text-2xl font-bold text-stone-900 dark:text-stone-100">
              {title}
            </h2>
            {state.status === 'loading' && <Loader label="Loading details…" />}
            {state.status === 'error' && (
              <div className="mt-6">
                <ErrorMessage title="Failed to load details" message={state.message} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function ArtworkDetails({
  artwork,
  title,
  titleId,
}: {
  artwork: ArtworkDetail
  title: string
  titleId: string
}) {
  const [imageFailed, setImageFailed] = useState(false)
  const showImage = artwork.imageUrl && !imageFailed
  const alt = displayValue(artwork.thumbnail?.alt_text) ?? title
  const description = sanitizeHtml(artwork.description) ?? sanitizeHtml(artwork.short_description)
  const onView =
    typeof artwork.is_on_view === 'boolean' ? (artwork.is_on_view ? 'Yes' : 'No') : null

  const rows = [
    { label: 'Artist', value: displayValue(artwork.artist_display) },
    { label: 'Date', value: displayValue(artwork.date_display) },
    { label: 'Place of origin', value: displayValue(artwork.place_of_origin) },
    { label: 'Medium', value: displayValue(artwork.medium_display) },
    { label: 'Dimensions', value: displayValue(artwork.dimensions) },
    { label: 'Credit line', value: displayValue(artwork.credit_line) },
    { label: 'Gallery', value: displayValue(artwork.gallery_title) },
    { label: 'On view', value: onView },
    { label: 'Type', value: displayValue(artwork.artwork_type_title) },
    { label: 'Department', value: displayValue(artwork.department_title) },
  ].filter((row): row is { label: string; value: string } => row.value !== null)

  return (
    <>
      <div className="flex h-[50vh] items-center justify-center bg-stone-100 dark:bg-stone-700">
        {showImage ? (
          <img
            src={artwork.imageUrl ?? undefined}
            alt={alt}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="text-sm text-stone-500 dark:text-stone-400">No image</div>
        )}
      </div>
      <div className="flex flex-col gap-4 p-6">
        <h2 id={titleId} className="text-2xl font-bold text-stone-900 dark:text-stone-100">
          {title}
        </h2>
        {rows.length > 0 && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-stone-500 dark:text-stone-400">{row.label}</dt>
                <dd className="whitespace-pre-line text-stone-800 dark:text-stone-200">{row.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {description && (
          <div className="space-y-3 text-stone-800 dark:text-stone-200 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
            <RichText fragment={description} />
          </div>
        )}
      </div>
    </>
  )
}
