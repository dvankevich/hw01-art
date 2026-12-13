import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from './ThemeToggle'

afterEach(() => {
  document.documentElement.classList.remove('dark')
  document.documentElement.style.colorScheme = ''
  localStorage.clear()
})

describe('ThemeToggle', () => {
  it('switches between dark and light themes', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)

    const button = screen.getByRole('button', { name: 'Switch to dark theme' })
    expect(button).toHaveAttribute('title', 'Switch to dark theme')

    await user.click(button)

    expect(button).toHaveAccessibleName('Switch to light theme')
    expect(button).toHaveAttribute('title', 'Switch to light theme')
    expect(document.documentElement).toHaveClass('dark')

    await user.click(button)

    expect(button).toHaveAccessibleName('Switch to dark theme')
    expect(document.documentElement).not.toHaveClass('dark')
  })

  it('renders a decorative icon', () => {
    const { container } = render(<ThemeToggle />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
