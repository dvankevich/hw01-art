import { describe, expect, it } from 'vitest'
import { buildUrlSearch, readUrlState } from './urlState'

describe('readUrlState', () => {
  it('reads the trimmed query and the page', () => {
    expect(readUrlState('?q=%20water+lilies%20&page=3')).toEqual({ query: 'water lilies', page: 3 })
  })

  it('defaults to an empty query and page 1', () => {
    expect(readUrlState('')).toEqual({ query: '', page: 1 })
  })

  it.each(['0', '-2', '1.5', 'abc', '', '1e400'])('uses page 1 for page=%s', (page) => {
    expect(readUrlState(`?page=${page}`).page).toBe(1)
  })
})

describe('buildUrlSearch', () => {
  it('builds the query and the page', () => {
    expect(buildUrlSearch({ query: 'cats & dogs', page: 2 })).toBe('?q=cats+%26+dogs&page=2')
  })

  it('leaves out page 1 and an empty query', () => {
    expect(buildUrlSearch({ query: 'cats', page: 1 })).toBe('?q=cats')
    expect(buildUrlSearch({ query: '', page: 4 })).toBe('?page=4')
    expect(buildUrlSearch({ query: '', page: 1 })).toBe('')
  })

  it('round-trips through readUrlState', () => {
    const state = { query: 'a/b?c', page: 12 }
    expect(readUrlState(buildUrlSearch(state))).toEqual(state)
  })
})
