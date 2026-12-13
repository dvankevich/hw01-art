import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Pagination } from './Pagination'

function renderPagination(page: number, totalPages: number) {
  const onPageChange = vi.fn()
  const view = render(<Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />)
  return { ...view, onPageChange }
}

describe('Pagination', () => {
  it('renders nothing for a single page', () => {
    const { container } = renderPagination(1, 1)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows Prev, the page buttons with ellipses and Next in a navigation landmark', () => {
    renderPagination(5, 10)

    const nav = screen.getByRole('navigation', { name: 'Pagination' })
    expect(within(nav).getAllByRole('button').map((button) => button.textContent)).toEqual([
      '‹ Prev',
      '1',
      '4',
      '5',
      '6',
      '10',
      'Next ›',
    ])
    expect(within(nav).getAllByText('…')).toHaveLength(2)
  })

  it('marks the current page', () => {
    renderPagination(2, 3)
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Page 1' })).not.toHaveAttribute('aria-current')
  })

  it('disables Prev on the first page and Next on the last page', () => {
    const { rerender, onPageChange } = renderPagination(1, 3)
    expect(screen.getByRole('button', { name: '‹ Prev' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next ›' })).toBeEnabled()

    rerender(<Pagination page={3} totalPages={3} onPageChange={onPageChange} />)
    expect(screen.getByRole('button', { name: '‹ Prev' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Next ›' })).toBeDisabled()
  })

  it('calls onPageChange with the previous, next and clicked page', async () => {
    const user = userEvent.setup()
    const { onPageChange } = renderPagination(5, 10)

    await user.click(screen.getByRole('button', { name: '‹ Prev' }))
    await user.click(screen.getByRole('button', { name: 'Next ›' }))
    await user.click(screen.getByRole('button', { name: 'Page 10' }))

    expect(onPageChange.mock.calls).toEqual([[4], [6], [10]])
  })

  it('works from the keyboard', async () => {
    const user = userEvent.setup()
    const { onPageChange } = renderPagination(1, 3)

    await user.tab() // Prev is disabled, so focus goes to page 1
    await user.tab()
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2)
  })
})
