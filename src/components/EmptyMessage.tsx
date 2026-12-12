export function EmptyMessage({ query }: { query: string }) {
  return (
    <p role="status" className="py-16 text-center text-stone-600">
      {query ? `No artworks found for "${query}".` : 'No artworks found.'}
    </p>
  )
}
