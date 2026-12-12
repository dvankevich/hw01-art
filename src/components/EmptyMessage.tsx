export function EmptyMessage({ query }: { query: string }) {
  return (
    <p role="status" className="py-16 text-center text-stone-600 dark:text-stone-300">
      {query ? `No artworks found for "${query}".` : 'No artworks found.'}
    </p>
  )
}
