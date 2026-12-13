import { getPageItems } from '../utils/pagination'

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

const BUTTON =
  'min-w-10 rounded-lg border px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-stone-400 disabled:cursor-not-allowed disabled:opacity-40'
const IDLE =
  'border-stone-300 bg-white text-stone-700 enabled:hover:bg-stone-100 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:enabled:hover:bg-stone-700'
const CURRENT =
  'border-stone-800 bg-stone-800 text-white dark:border-stone-200 dark:bg-stone-200 dark:text-stone-900'

/** Prev / page numbers / Next. Renders nothing when there is only one page. */
export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="Pagination" className="mt-10">
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <li>
          <button
            type="button"
            className={`${BUTTON} ${IDLE}`}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            ‹ Prev
          </button>
        </li>
        {getPageItems(page, totalPages).map((item) =>
          typeof item === 'string' ? (
            <li key={item} aria-hidden="true" className="px-1 text-stone-500 dark:text-stone-400">
              …
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                className={`${BUTTON} ${item === page ? CURRENT : IDLE}`}
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            </li>
          ),
        )}
        <li>
          <button
            type="button"
            className={`${BUTTON} ${IDLE}`}
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next ›
          </button>
        </li>
      </ul>
    </nav>
  )
}
