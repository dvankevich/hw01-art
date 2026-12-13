import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Artwork } from '../api/artworks'
import { FeaturedArtwork } from './FeaturedArtwork'

const artwork: Artwork = {
  id: 7,
  title: 'The Bedroom',
  artist_title: 'Vincent van Gogh',
  date_display: '1889',
  image_id: 'abc',
  imageUrl: '/iiif/2/abc/full/843,/0/default.jpg',
}

function renderFeatured(state: Parameters<typeof FeaturedArtwork>[0]['state']) {
  const onNext = vi.fn()
  const onOpen = vi.fn()
  const view = render(<FeaturedArtwork state={state} onNext={onNext} onOpen={onOpen} />)
  return { ...view, onNext, onOpen }
}

describe('FeaturedArtwork', () => {
  it('shows the image, the title, the artist and the date in a labelled section', () => {
    const { container } = renderFeatured({ status: 'success', artwork })

    expect(screen.getByRole('region', { name: 'Random artwork' })).toBeInTheDocument()
    const button = screen.getByRole('button', { name: /The Bedroom/ })
    expect(button).toHaveTextContent('Vincent van Gogh')
    expect(button).toHaveTextContent('1889')
    expect(container.querySelector('img')).toHaveAttribute('src', artwork.imageUrl)
  })

  it('leaves out empty values and names an untitled work', () => {
    renderFeatured({ status: 'success', artwork: { ...artwork, title: ' ', artist_title: null, date_display: '' } })
    const button = screen.getByRole('button', { name: 'Untitled' })
    expect(button.textContent).toBe('Untitled')
  })

  it('opens the artwork with a click and from the keyboard', async () => {
    const user = userEvent.setup()
    const { onOpen } = renderFeatured({ status: 'success', artwork })
    const button = screen.getByRole('button', { name: /The Bedroom/ })

    await user.click(button)
    button.focus()
    await user.keyboard('{Enter}')
    await user.keyboard(' ')

    expect(onOpen).toHaveBeenCalledTimes(3)
    expect(onOpen).toHaveBeenCalledWith(artwork, button)
  })

  it('shows another artwork on request', async () => {
    const user = userEvent.setup()
    const { onNext } = renderFeatured({ status: 'success', artwork })
    await user.click(screen.getByRole('button', { name: 'Show another' }))
    expect(onNext).toHaveBeenCalledOnce()
  })

  it('shows a loader and disables the button while loading', () => {
    renderFeatured({ status: 'loading' })
    expect(screen.getByRole('status')).toHaveTextContent('Loading artwork…')
    expect(screen.getByRole('button', { name: 'Show another' })).toBeDisabled()
  })

  it('shows the error and lets the user try again', async () => {
    const user = userEvent.setup()
    const { onNext } = renderFeatured({ status: 'error', message: 'HTTP 500' })

    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load the artwork')
    expect(screen.getByRole('alert')).toHaveTextContent('HTTP 500')
    await user.click(screen.getByRole('button', { name: 'Show another' }))
    expect(onNext).toHaveBeenCalledOnce()
  })

  it('shows a placeholder when the image fails to load, and the image again for the next artwork', () => {
    const { container, rerender, onNext, onOpen } = renderFeatured({ status: 'success', artwork })
    fireEvent.error(container.querySelector('img') as HTMLImageElement)
    expect(screen.getByText('No image')).toBeInTheDocument()

    rerender(
      <FeaturedArtwork
        state={{ status: 'success', artwork: { ...artwork, id: 8 } }}
        onNext={onNext}
        onOpen={onOpen}
      />,
    )
    expect(container.querySelector('img')).toBeInTheDocument()
  })
})
