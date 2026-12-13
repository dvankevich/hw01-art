import { describe, expect, it } from 'vitest'
import { getPageItems } from './pagination'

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
