import { createElement, type ReactNode } from 'react'

// Must match the DOMPurify allowlist in src/utils/display.ts.
const ALLOWED_TAGS = new Set(['p', 'br', 'em', 'i', 'strong', 'b', 'a', 'ul', 'ol', 'li'])
const VOID_TAGS = new Set(['br'])
// Description HTML comes from the AIC website: relative links point there, not to this app.
const LINK_BASE = 'https://www.artic.edu'

/** Absolute http(s) URL for a description link, or undefined (the link renders without href). */
export function resolveLinkHref(href: string | null): string | undefined {
  if (!href?.trim()) return undefined
  try {
    const url = new URL(href, LINK_BASE)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined
  } catch {
    return undefined
  }
}

/**
 * Renders a sanitized DOM fragment (from sanitizeHtml) as React elements, without innerHTML.
 * Text nodes become strings; allowed elements become React elements; anything else keeps only its children.
 */
export function RichText({ fragment }: { fragment: DocumentFragment }) {
  return <>{toReactNodes(fragment.childNodes)}</>
}

function toReactNodes(nodes: NodeListOf<ChildNode>): ReactNode[] {
  return Array.from(nodes, (node, index) => toReactNode(node, index))
}

function toReactNode(node: ChildNode, key: number): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent
  if (!(node instanceof Element)) return null

  const tag = node.tagName.toLowerCase()
  const children = toReactNodes(node.childNodes)
  if (!ALLOWED_TAGS.has(tag)) return createElement('span', { key }, children)
  if (VOID_TAGS.has(tag)) return createElement(tag, { key })
  if (tag === 'a') {
    const href = resolveLinkHref(node.getAttribute('href'))
    // Without href the element is plain text: no new tab to open.
    if (!href) return createElement('span', { key }, children)
    return createElement('a', { key, href, target: '_blank', rel: 'noopener noreferrer' }, children)
  }
  return createElement(tag, { key }, children)
}
