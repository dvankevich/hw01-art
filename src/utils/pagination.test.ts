import { describe, expect, it } from 'vitest'
import { getPageItems, pageForLimit } from './pagination'

describe('getPageItems', () => {
  it.each([
    [1, 1, [1]],
    [1, 3, [1, 2, 3]],
    [3, 5, [1, 2, 3, 4, 5]],
    [1, 10, [1, 2, 'ellipsis-end', 10]],
    [3, 10, [1, 2, 3, 4, 'ellipsis-end', 10]],
    [5, 10, [1, 'ellipsis-start', 4, 5, 6, 'ellipsis-end', 10]],
    [8, 10, [1, 'ellipsis-start', 7, 8, 9, 10]],
    [10, 10, [1, 'ellipsis-start', 9, 10]],
  ])('page %i of %i → %j', (current, total, expected) => {
    expect(getPageItems(current, total)).toEqual(expected)
  })
})

describe('pageForLimit', () => {
  it.each([
    [1, 6, 9, 1], // first card 1
    [3, 6, 9, 2], // first card 13 → page 2 of 9 (cards 10–18)
    [2, 9, 6, 2], // first card 10 → page 2 of 6 (cards 7–12)
    [4, 3, 15, 1], // first card 10 → page 1 of 15
    [5, 6, 6, 5],
  ])('page %i of %i cards → page %i of %i cards', (page, oldLimit, newLimit, expected) => {
    expect(pageForLimit(page, oldLimit, newLimit)).toBe(expected)
  })
})
