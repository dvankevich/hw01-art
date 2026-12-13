/** A page number, or a gap before (`ellipsis-start`) or after (`ellipsis-end`) the current page. */
export type PageItem = number | 'ellipsis-start' | 'ellipsis-end'

/**
 * Page buttons to show: the first and last page, and the current page with one
 * neighbour on each side. A gap of one page shows that page; a longer gap shows an ellipsis.
 */
export function getPageItems(current: number, total: number): PageItem[] {
  const pages = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)

  const items: PageItem[] = []
  let previous = 0
  for (const page of pages) {
    if (page - previous === 2) items.push(previous + 1)
    else if (page - previous > 2) items.push(page <= current ? 'ellipsis-start' : 'ellipsis-end')
    items.push(page)
    previous = page
  }
  return items
}

/** The page that holds the first card of `page` after the page size changes from `oldLimit` to `newLimit`. */
export function pageForLimit(page: number, oldLimit: number, newLimit: number): number {
  return Math.floor(((page - 1) * oldLimit) / newLimit) + 1
}
