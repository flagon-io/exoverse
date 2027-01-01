import { describe, expect, test } from 'vitest'
import { dateOf, monthOf, MONTHS, monthsLike, partsOf } from './months'

describe('a month that somebody types', () => {
  test('is the same by its number, its name and the start of it', () => {
    for (const t of ['1', '01', 'jan', 'Jan.', 'JANUARY', ' january ']) expect(monthOf(t), t).toBe(1)
    MONTHS.forEach((name, i) => { for (const t of [name, name.slice(0, 3), String(i + 1), String(i + 1).padStart(2, '0')]) expect(monthOf(t), t).toBe(i + 1) })
    expect(monthOf('sept')).toBe(9)
  })
  test('is none for anything else', () => {
    for (const t of ['', ' ', '0', '00', '13', '123', 'x', 'janet', 'ary']) expect(monthOf(t), t).toBeUndefined()
  })
  test('shows what it may still become', () => {
    expect(monthsLike('1')).toEqual([1, 10, 11, 12])
    expect(monthsLike('j')).toEqual([1, 6, 7])
    expect(monthsLike('')).toHaveLength(12)
  })
})

test('a date can be pasted whole', () => {
  for (const t of ['2001-02-03', '2/3/2001', '02.03.2001', 'Feb 3, 2001', 'February 3rd 2001']) expect(partsOf(t), t).toEqual({ month: 'February', day: '3', year: '2001' })
  for (const t of ['3', 'hello', '13/13/2001', '2001']) expect(partsOf(t), t).toBeNull()
})

test('only days there were are dates', () => {
  expect(dateOf('1', '5', '1990')).toBe('1990-01-05')
  expect(dateOf('February', '29', '2004')).toBe('2004-02-29')
  for (const t of [['feb', '30', '2001'], ['', '1', '2001'], ['1', '', '2001'], ['1', '1', '90'], ['1', '1', '']]) expect(dateOf(t[0], t[1], t[2]), t.join()).toBeNull()
})
