import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../api/artworks'
import { ArtworkCard } from './ArtworkCard'

const artwork: Artwork = {
  id: 1,
  title: 'Nighthawks',
  artist_title: 'Edward Hopper',
  date_display: '1942',
  image_id: 'abc',
  imageUrl: '/iiif/2/abc/full/843,/0/default.jpg',
}

describe('ArtworkCard', () => {
  it('shows the image, title, artist and date', () => {
    const { container } = render(<ArtworkCard artwork={artwork} onOpen={vi.fn()} />)

    const button = screen.getByRole('button')
    expect(button).toHaveTextContent('Nighthawks')
    expect(button).toHaveTextContent('ArtistEdward Hopper')
    expect(button).toHaveTextContent('Date1942')
    const image = container.querySelector('img')
    expect(image).toHaveAttribute('src', artwork.imageUrl)
    expect(image).toHaveAttribute('alt', '')
    expect(screen.queryByText('No image')).toBeNull()
  })

  it('shows "Untitled" and no empty fields when values are missing', () => {
    render(
      <ArtworkCard
        artwork={{ ...artwork, title: '  ', artist_title: null, date_display: '' }}
        onOpen={vi.fn()}
      />,
    )
    const button = screen.getByRole('button')
    expect(button).toHaveTextContent(/^Untitled$/)
    expect(screen.queryByText('Artist')).toBeNull()
    expect(screen.queryByText('Date')).toBeNull()
  })

  it('shows only the field that has a value', () => {
    render(<ArtworkCard artwork={{ ...artwork, artist_title: null }} onOpen={vi.fn()} />)
    expect(screen.queryByText('Artist')).toBeNull()
    expect(screen.getByText('Date')).toBeInTheDocument()
  })

  it('shows a placeholder without an image URL', () => {
    const { container } = render(
      <ArtworkCard artwork={{ ...artwork, image_id: null, imageUrl: null }} onOpen={vi.fn()} />,
    )
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('No image')).toBeInTheDocument()
  })

  it('shows a placeholder when the image fails to load', () => {
    const { container } = render(<ArtworkCard artwork={artwork} onOpen={vi.fn()} />)

    fireEvent.error(container.querySelector('img') as HTMLImageElement)

    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('No image')).toBeInTheDocument()
  })

  it('calls onOpen with the artwork and the card on click', async () => {
    const onOpen = vi.fn()
    render(<ArtworkCard artwork={artwork} onOpen={onOpen} />)

    await userEvent.click(screen.getByRole('button'))

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(artwork, screen.getByRole('button'))
  })

  it('opens from the keyboard with Enter and Space', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(<ArtworkCard artwork={artwork} onOpen={onOpen} />)

    await user.tab()
    expect(screen.getByRole('button')).toHaveFocus()
    await user.keyboard('{Enter}')
    await user.keyboard(' ')

    expect(onOpen).toHaveBeenCalledTimes(2)
  })
})
