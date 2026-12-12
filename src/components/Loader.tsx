export function Loader({ label = 'Loading artworks…' }: { label?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-16 text-stone-600 dark:text-stone-300">
      <span
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-stone-300 border-t-stone-800 dark:border-stone-600 dark:border-t-stone-100"
      />
      <span>{label}</span>
    </div>
  )
}
