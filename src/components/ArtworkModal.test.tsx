import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Artwork, type ArtworkDetail, fetchArtworkDetail } from '../api/artworks'
import { deferred } from '../test/utils'
import { ArtworkModal } from './ArtworkModal'

vi.mock('../api/artworks', () => ({ fetchArtworkDetail: vi.fn() }))

const fetchMock = vi.mocked(fetchArtworkDetail)

const card: Artwork = {
  id: 1,
  title: 'Card title',
  artist_title: 'Card artist',
  date_display: '1900',
  image_id: 'abc',
  imageUrl: '/iiif/2/abc/full/843,/0/default.jpg',
}

const fullDetail: ArtworkDetail = {
  id: 1,
  title: 'Detail title',
  artist_display: 'Edward Hopper\nAmerican, 1882–1967',
  date_display: '1942',
  place_of_origin: 'United States',
  medium_display: 'Oil on canvas',
  dimensions: '84.1 × 152.4 cm',
  description: '<p>A <em>famous</em> painting. <a href="/artists/1">Artist</a></p>',
  short_description: 'Short text',
  credit_line: 'Friends of American Art Collection',
  gallery_title: 'Gallery 262',
  is_on_view: true,
  artwork_type_title: 'Painting',
  department_title: 'Arts of the Americas',
  image_id: 'abc',
  thumbnail: { alt_text: 'A diner at night' },
  imageUrl: '/iiif/2/abc/full/843,/0/default.jpg',
}

const emptyDetail: ArtworkDetail = {
  id: 1,
  title: '  ',
  artist_display: null,
  date_display: '',
  place_of_origin: '   ',
  medium_display: null,
  dimensions: '',
  description: '<p> </p>',
  short_description: null,
  credit_line: null,
  gallery_title: null,
  is_on_view: null,
  artwork_type_title: null,
  department_title: null,
  image_id: null,
  thumbnail: null,
  imageUrl: null,
}

let trigger: HTMLButtonElement

beforeEach(() => {
  fetchMock.mockReset()
  trigger = document.createElement('button')
  trigger.textContent = 'Card'
  document.body.append(trigger)
  trigger.focus()
})

afterEach(() => {
  trigger.remove()
  document.body.style.overflow = ''
})

function renderModal(onClose = vi.fn()) {
  const utils = render(<ArtworkModal artwork={card} trigger={trigger} onClose={onClose} />)
  return { ...utils, onClose }
}

/** Term → definition pairs of the details list. */
function detailRows(): Record<string, string> {
  const rows: Record<string, string> = {}
  for (const term of document.querySelectorAll('dt')) {
    rows[term.textContent ?? ''] = term.nextElementSibling?.textContent ?? ''
  }
  return rows
}

describe('ArtworkModal', () => {
  describe('content', () => {
    it('shows the card title and a loader while the details load', () => {
      fetchMock.mockReturnValue(deferred<ArtworkDetail>().promise)
      renderModal()

      expect(screen.getByRole('dialog', { name: 'Card title' })).toHaveAttribute('aria-modal', 'true')
      expect(screen.getByRole('status')).toHaveTextContent('Loading details…')
      expect(fetchMock).toHaveBeenCalledWith(1, expect.any(AbortSignal))
    })

    it('shows all details', async () => {
      fetchMock.mockResolvedValue(fullDetail)
      renderModal()

      expect(await screen.findByRole('dialog', { name: 'Detail title' })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Detail title' })).toBeInTheDocument()
      expect(screen.getByRole('img', { name: 'A diner at night' })).toHaveAttribute(
        'src',
        fullDetail.imageUrl,
      )
      expect(detailRows()).toEqual({
        Artist: 'Edward Hopper\nAmerican, 1882–1967',
        Date: '1942',
        'Place of origin': 'United States',
        Medium: 'Oil on canvas',
        Dimensions: '84.1 × 152.4 cm',
        'Credit line': 'Friends of American Art Collection',
        Gallery: 'Gallery 262',
        'On view': 'Yes',
        Type: 'Painting',
        Department: 'Arts of the Americas',
      })
      expect(screen.getByText('famous').tagName).toBe('EM')
      expect(screen.getByRole('link', { name: 'Artist' })).toHaveAttribute(
        'href',
        'https://www.artic.edu/artists/1',
      )
      expect(screen.queryByText('Short text')).toBeNull()
    })

    it('shows "No" for an artwork that is not on view', async () => {
      fetchMock.mockResolvedValue({ ...fullDetail, is_on_view: false })
      renderModal()
      await screen.findByRole('heading', { name: 'Detail title' })
      expect(detailRows()['On view']).toBe('No')
    })

    it('uses the title as alt text and short_description as the description fallback', async () => {
      fetchMock.mockResolvedValue({
        ...fullDetail,
        thumbnail: { alt_text: '  ' },
        description: null,
        short_description: 'Short text',
      })
      renderModal()

      expect(await screen.findByRole('img', { name: 'Detail title' })).toBeInTheDocument()
      expect(screen.getByText('Short text')).toBeInTheDocument()
    })

    it('hides empty values and never shows "undefined", "null" or "[object Object]"', async () => {
      fetchMock.mockResolvedValue(emptyDetail)
      const { container } = renderModal()

      // An empty detail title falls back to "Untitled", not to the card title.
      await screen.findByRole('heading', { name: 'Untitled' })
      expect(container.querySelector('dl')).toBeNull()
      expect(container.querySelector('dt, dd')).toBeNull()
      expect(screen.getByText('No image')).toBeInTheDocument()
      expect(screen.queryByRole('img')).toBeNull()
      expect(document.body.textContent).not.toMatch(/undefined|null|\[object Object\]/)
    })

    it('shows a placeholder when the image fails to load', async () => {
      fetchMock.mockResolvedValue(fullDetail)
      renderModal()

      fireEvent.error(await screen.findByRole('img'))

      expect(screen.queryByRole('img')).toBeNull()
      expect(screen.getByText('No image')).toBeInTheDocument()
    })

    it('shows the error message when the details fail to load', async () => {
      fetchMock.mockRejectedValue(new Error('HTTP 404: Not found'))
      renderModal()

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Failed to load details')
      expect(alert).toHaveTextContent('HTTP 404: Not found')
      expect(screen.getByRole('heading', { name: 'Card title' })).toBeInTheDocument()
    })
  })

  describe('closing', () => {
    beforeEach(() => {
      fetchMock.mockResolvedValue(fullDetail)
    })

    it('closes with the Close button', async () => {
      const { onClose } = renderModal()
      await userEvent.click(screen.getByRole('button', { name: 'Close' }))
      expect(onClose).toHaveBeenCalledOnce()
    })

    it('closes with Escape', async () => {
      const { onClose } = renderModal()
      await userEvent.keyboard('{Escape}')
      expect(onClose).toHaveBeenCalledOnce()
    })

    it('closes on a backdrop click', async () => {
      const { onClose } = renderModal()
      const backdrop = screen.getByRole('dialog').parentElement as HTMLElement

      await userEvent.click(backdrop)

      expect(onClose).toHaveBeenCalledOnce()
    })

    it('does not close on a click inside the panel', async () => {
      const { onClose } = renderModal()
      await userEvent.click(await screen.findByRole('heading', { name: 'Detail title' }))
      expect(onClose).not.toHaveBeenCalled()
    })

    it('does not close when a press starts in the panel and ends on the backdrop', () => {
      const { onClose } = renderModal()
      const panel = screen.getByRole('dialog')
      const backdrop = panel.parentElement as HTMLElement

      fireEvent.mouseDown(panel)
      fireEvent.mouseUp(backdrop)
      fireEvent.click(backdrop)

      expect(onClose).not.toHaveBeenCalled()
    })

    it('calls the latest onClose after a re-render', async () => {
      const first = vi.fn()
      const second = vi.fn()
      const { rerender } = render(<ArtworkModal artwork={card} trigger={trigger} onClose={first} />)
      rerender(<ArtworkModal artwork={card} trigger={trigger} onClose={second} />)

      await userEvent.keyboard('{Escape}')

      expect(first).not.toHaveBeenCalled()
      expect(second).toHaveBeenCalledOnce()
    })
  })

  describe('focus and scroll', () => {
    it('locks page scroll while open and restores it on close', () => {
      fetchMock.mockReturnValue(deferred<ArtworkDetail>().promise)
      document.body.style.overflow = 'auto'

      const { unmount } = renderModal()
      expect(document.body.style.overflow).toBe('hidden')

      unmount()
      expect(document.body.style.overflow).toBe('auto')
    })

    it('moves focus into the dialog and returns it to the trigger on close', () => {
      fetchMock.mockReturnValue(deferred<ArtworkDetail>().promise)

      const { unmount } = renderModal()
      expect(screen.getByRole('dialog')).toHaveFocus()

      unmount()
      expect(trigger).toHaveFocus()
    })

    it('keeps Tab and Shift+Tab inside the dialog', async () => {
      const user = userEvent.setup()
      fetchMock.mockResolvedValue(fullDetail)
      renderModal()
      const close = screen.getByRole('button', { name: 'Close' })
      const link = await screen.findByRole('link', { name: 'Artist' })

      await user.tab()
      expect(close).toHaveFocus()
      await user.tab()
      expect(link).toHaveFocus()
      await user.tab()
      expect(close).toHaveFocus()
      await user.tab({ shift: true })
      expect(link).toHaveFocus()
    })

    it('moves Shift+Tab from the dialog itself to the last item', async () => {
      const user = userEvent.setup()
      fetchMock.mockResolvedValue(fullDetail)
      renderModal()
      const link = await screen.findByRole('link', { name: 'Artist' })
      expect(screen.getByRole('dialog')).toHaveFocus()

      await user.tab({ shift: true })

      expect(link).toHaveFocus()
    })

    it('brings focus back into the dialog when it is outside', async () => {
      const user = userEvent.setup()
      fetchMock.mockReturnValue(deferred<ArtworkDetail>().promise)
      renderModal()

      trigger.focus()
      await user.tab()

      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    })

    it('keeps focus on the dialog when it has no focusable items', async () => {
      fetchMock.mockReturnValue(deferred<ArtworkDetail>().promise)
      renderModal()
      const dialog = screen.getByRole('dialog')
      const close = screen.getByRole('button', { name: 'Close' })
      close.remove()

      const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
      document.dispatchEvent(event)

      expect(event.defaultPrevented).toBe(true)
      await waitFor(() => expect(dialog).toHaveFocus())
      dialog.prepend(close)
    })
  })
})
