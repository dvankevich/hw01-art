import { type FormEvent, useState } from 'react'

interface SearchFormProps {
  onSearch: (query: string) => void
  /** Text the field starts with. Remount the form (with `key`) to apply a new value. */
  initialQuery?: string
}

export function SearchForm({ onSearch, initialQuery = '' }: SearchFormProps) {
  const [text, setText] = useState(initialQuery)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSearch(text.trim())
  }

  return (
    <search className="mb-8 block">
      <form onSubmit={handleSubmit} className="flex max-w-xl gap-2">
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-label="Search by title"
          placeholder="Search by title…"
          className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-4 py-2 text-stone-900 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-300 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-400 dark:focus:ring-stone-600"
        />
        <button
          type="submit"
          className="rounded-lg bg-stone-800 px-5 py-2 font-medium text-white hover:bg-stone-700 focus:outline-none focus:ring-2 focus:ring-stone-400 dark:bg-stone-200 dark:text-stone-900 dark:hover:bg-stone-300"
        >
          Search
        </button>
      </form>
    </search>
  )
}
