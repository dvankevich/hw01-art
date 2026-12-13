import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SearchForm } from './SearchForm'

describe('SearchForm', () => {
  it('submits the trimmed text with the button', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchForm onSearch={onSearch} />)

    await user.type(screen.getByRole('searchbox', { name: 'Search by title' }), '  water lilies ')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(onSearch).toHaveBeenCalledExactlyOnceWith('water lilies')
  })

  it('submits with Enter, including an empty query', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchForm onSearch={onSearch} />)

    await user.type(screen.getByRole('searchbox'), '   {Enter}')

    expect(onSearch).toHaveBeenCalledExactlyOnceWith('')
  })

  it('starts with the initial query', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<SearchForm onSearch={onSearch} initialQuery="cats" />)

    expect(screen.getByRole('searchbox')).toHaveValue('cats')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('cats')
  })

  it('is inside a <search> element', () => {
    // Testing Library does not map <search> to the search role yet, so query the tag.
    const { container } = render(<SearchForm onSearch={vi.fn()} />)
    expect(container.querySelector('search')).toContainElement(screen.getByRole('searchbox'))
  })
})
