import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyMessage } from './EmptyMessage'
import { ErrorMessage } from './ErrorMessage'
import { Loader } from './Loader'

describe('Loader', () => {
  it('shows the default label in a status region', () => {
    render(<Loader />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading artworks…')
  })

  it('shows a custom label', () => {
    render(<Loader label="Loading details…" />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading details…')
  })
})

describe('ErrorMessage', () => {
  it('shows the default title and the message in an alert', () => {
    render(<ErrorMessage message="HTTP 500" />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Failed to load artworks')
    expect(alert).toHaveTextContent('HTTP 500')
  })

  it('shows a custom title', () => {
    render(<ErrorMessage title="Failed to load details" message="HTTP 404" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load details')
  })
})

describe('EmptyMessage', () => {
  it('names the query', () => {
    render(<EmptyMessage query="unicorn" />)
    expect(screen.getByRole('status')).toHaveTextContent('No artworks found for "unicorn".')
  })

  it('shows a generic text without a query', () => {
    render(<EmptyMessage query="" />)
    expect(screen.getByRole('status')).toHaveTextContent(/^No artworks found\.$/)
  })
})
