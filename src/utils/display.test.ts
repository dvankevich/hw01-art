import { describe, expect, it } from 'vitest'
import { displayValue, sanitizeHtml } from './display'

function toHtml(fragment: DocumentFragment): string {
  const container = document.createElement('div')
  container.append(fragment)
  return container.innerHTML
}

describe('displayValue', () => {
  it.each([
    ['text', 'text'],
    ['  padded  ', 'padded'],
    ['', null],
    ['   \n\t', null],
    [0, '0'],
    [1942, '1942'],
    [Number.NaN, null],
    [Number.POSITIVE_INFINITY, null],
    [null, null],
    [undefined, null],
    [true, null],
    [false, null],
    [{ a: 1 }, null],
    [['Monet', ' ', null, 'Renoir '], 'Monet, Renoir'],
    [[], null],
    [['', '  ', null], null],
    [[1, ['nested']], '1, nested'],
  ])('displayValue(%j) is %j', (value, expected) => {
    expect(displayValue(value)).toBe(expected)
  })
})

describe('sanitizeHtml', () => {
  it('returns null for non-strings', () => {
    expect(sanitizeHtml(null)).toBeNull()
    expect(sanitizeHtml(undefined)).toBeNull()
    expect(sanitizeHtml(42)).toBeNull()
  })

  it('returns null when nothing visible remains', () => {
    expect(sanitizeHtml('')).toBeNull()
    expect(sanitizeHtml('<p>  </p><br>')).toBeNull()
    expect(sanitizeHtml('<script>alert(1)</script>')).toBeNull()
    expect(sanitizeHtml('<img src="x" onerror="alert(1)">')).toBeNull()
  })

  it('keeps allowed tags and href', () => {
    const fragment = sanitizeHtml(
      '<p>A <em>b</em> <strong>c</strong> <a href="/x">d</a></p><ul><li>e</li></ul>',
    )
    expect(fragment).not.toBeNull()
    expect(toHtml(fragment as DocumentFragment)).toBe(
      '<p>A <em>b</em> <strong>c</strong> <a href="/x">d</a></p><ul><li>e</li></ul>',
    )
  })

  it('removes scripts, event handlers, styles and other attributes', () => {
    const fragment = sanitizeHtml(
      '<p onclick="alert(1)" class="c" style="color:red">Hi<script>alert(1)</script></p>' +
        '<a href="javascript:alert(1)" target="_self">link</a><div><span>kept text</span></div>',
    )
    const html = toHtml(fragment as DocumentFragment)
    expect(html).toBe('<p>Hi</p><a>link</a>kept text')
  })
})
