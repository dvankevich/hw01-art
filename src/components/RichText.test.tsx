import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { sanitizeHtml } from '../utils/display'
import { RichText, resolveLinkHref } from './RichText'

function fragmentOf(html: string): DocumentFragment {
  const template = document.createElement('template')
  template.innerHTML = html
  return template.content
}

describe('resolveLinkHref', () => {
  it.each([
    ['/artworks/1', 'https://www.artic.edu/artworks/1'],
    ['https://example.org/a?b=1', 'https://example.org/a?b=1'],
    ['http://example.org/', 'http://example.org/'],
    ['javascript:alert(1)', undefined],
    ['mailto:a@example.org', undefined],
    ['data:text/html,hi', undefined],
    ['http://[invalid', undefined],
    ['', undefined],
    ['   ', undefined],
    [null, undefined],
  ])('resolveLinkHref(%j) is %j', (href, expected) => {
    expect(resolveLinkHref(href)).toBe(expected)
  })
})

describe('RichText', () => {
  it('renders allowed tags as elements', () => {
    const { container } = render(
      <RichText fragment={fragmentOf('<p>One<br><em>two</em> <strong>three</strong></p><ol><li>four</li></ol>')} />,
    )
    expect(container.innerHTML).toBe(
      '<p>One<br><em>two</em> <strong>three</strong></p><ol><li>four</li></ol>',
    )
  })

  it('opens links in a new tab with a safe rel and resolves relative links', () => {
    render(<RichText fragment={fragmentOf('<a href="/artists/1">Hopper</a>')} />)
    const link = screen.getByRole('link', { name: 'Hopper' })
    expect(link).toHaveAttribute('href', 'https://www.artic.edu/artists/1')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renders a link without a safe href as plain text', () => {
    const { container } = render(
      <RichText fragment={fragmentOf('<a href="javascript:alert(1)">bad</a><a>none</a>')} />,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.innerHTML).toBe('<span>bad</span><span>none</span>')
  })

  it('keeps only the children of tags outside the allowlist', () => {
    const { container } = render(
      <RichText fragment={fragmentOf('<div onclick="x()">text <b>bold</b></div><!-- comment -->')} />,
    )
    expect(container.innerHTML).toBe('<span>text <b>bold</b></span>')
  })

  it('renders the output of sanitizeHtml', () => {
    const fragment = sanitizeHtml('<p>Safe<script>alert(1)</script></p>') as DocumentFragment
    const { container } = render(<RichText fragment={fragment} />)
    expect(container.innerHTML).toBe('<p>Safe</p>')
  })
})
