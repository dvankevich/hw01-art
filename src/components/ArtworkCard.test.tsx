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

    expect(screen.getByText('Nighthawks')).toBeInTheDocument()
    expect(screen.getByRole('article')).toHaveTextContent('ArtistEdward Hopper')
    expect(screen.getByRole('article')).toHaveTextContent('Date1942')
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
    expect(screen.getByRole('article')).toHaveTextContent(/^Untitled$/)
    expect(screen.getByRole('button', { name: 'Untitled' })).toBeInTheDocument()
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

  it('has one button: the image, named by the title', () => {
    const { container } = render(<ArtworkCard artwork={artwork} onOpen={vi.fn()} />)

    const button = screen.getByRole('button', { name: 'Nighthawks' })
    expect(screen.getAllByRole('button')).toEqual([button])
    expect(button).toContainElement(container.querySelector('img'))
    expect(button).not.toHaveTextContent('Nighthawks')
  })

  it('calls onOpen with the artwork and the image button on an image click', async () => {
    const onOpen = vi.fn()
    const { container } = render(<ArtworkCard artwork={artwork} onOpen={onOpen} />)

    await userEvent.click(container.querySelector('img') as HTMLImageElement)

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(artwork, screen.getByRole('button'))
  })

  it('opens from the "No image" placeholder', async () => {
    const onOpen = vi.fn()
    render(<ArtworkCard artwork={{ ...artwork, image_id: null, imageUrl: null }} onOpen={onOpen} />)

    await userEvent.click(screen.getByText('No image'))

    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('does not open on a click on the title or the fields', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(<ArtworkCard artwork={artwork} onOpen={onOpen} />)

    await user.click(screen.getByText('Nighthawks'))
    await user.click(screen.getByText('Edward Hopper'))
    await user.click(screen.getByText('1942'))

    expect(onOpen).not.toHaveBeenCalled()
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
