import DOMPurify from 'dompurify'

/**
 * Text to show for an API value, or null when there is nothing to show.
 * Strings are trimmed; empty strings, null, undefined, objects and booleans give null.
 * Arrays are joined with ", " after dropping empty items; an empty result gives null.
 */
export function displayValue(value: unknown): string | null {
  if (typeof value === 'string') {
    const text = value.trim()
    return text || null
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : null
  }
  if (Array.isArray(value)) {
    const items = value.map(displayValue).filter((item): item is string => item !== null)
    return items.length > 0 ? items.join(', ') : null
  }
  return null
}

// Keep in sync with src/components/RichText.tsx.
const ALLOWED_TAGS = ['p', 'br', 'em', 'i', 'strong', 'b', 'a', 'ul', 'ol', 'li']
const ALLOWED_ATTR = ['href']

/**
 * Sanitizes API HTML (e.g. `description`) to an allowlist of text tags.
 * Returns a DOM fragment (render it with RichText), or null when the input is not
 * a string or the result has no visible text.
 */
export function sanitizeHtml(html: unknown): DocumentFragment | null {
  if (typeof html !== 'string') return null
  const fragment = DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    RETURN_DOM_FRAGMENT: true,
  })
  return fragment?.textContent?.trim() ? fragment : null
}
