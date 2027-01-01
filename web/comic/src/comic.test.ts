/// <reference types="vite/client" />
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { check } from './check'
import { Comic, Front, type Leaf, numbers, plain, Script } from './index'

// every issue there is, wherever it is kept
const files = import.meta.glob<{ scenes: { pages: number; leaves?: Leaf[] }[] }>('../../../content/comics/*/issue.json', { eager: true, import: 'default' })
const ISSUES = Object.entries(files).map(([file, { scenes }]) => ({ name: file.split('/').at(-2)!, scenes, leaves: scenes.flatMap((s) => s.leaves ?? []) }))

test('there are issues to look at', () => expect(ISSUES.length).toBeGreaterThan(1))
test.each(ISSUES)('$name is whole', ({ leaves }) => expect(check(leaves)).toEqual([]))
// a scene says how long it is, so that one can count pages that aren't out yet
test.each(ISSUES)('$name has as many pages as it says', ({ scenes }) => { for (const s of scenes) if (s.leaves) expect(s.leaves.filter((l) => !l.cover).length * 2).toBe(s.pages) })
test.each(ISSUES)('$name can be read without its pictures', ({ leaves }) => {
  const text = renderToStaticMarkup(createElement(Script, { leaves })).replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&')
  for (const l of leaves) if (!l.cover) for (const p of l.panels) for (const w of p.words) expect(text).toContain(plain(w.text))
})
test('the pictures come from where the host keeps them', () => {
  const page = renderToStaticMarkup(createElement(Comic, { name: 'One', leaves: ISSUES[0]!.leaves, end: 'The end', pics: '/comics/one/' }))
  expect(page).toContain('src="/comics/one/')
  expect(page).not.toContain('/film/')
})
test('pages that somebody does not have are one blank sheet, and are counted', () => {
  const all = ISSUES.find((i) => i.name === 'a-quick-way-home')!.leaves
  const some = [all[0]!, { gap: 8, say: 'Look under the mat.' }, ...all.slice(5)]
  expect(numbers(some)).toEqual({ first: [1, 1, 9, 11, 13, 15, 17, 19, 21, 23, 25], all: 26 })
  expect(renderToStaticMarkup(createElement(Comic, { name: 'One', leaves: some, end: '' }))).toContain('26 pages')
  expect(renderToStaticMarkup(createElement(Comic, { name: 'One', leaves: some.slice(1), end: '' }))).toMatch(/Pages 1 to 8[^]*Look under the mat[^]*1–8 of 26/)
})
test('an issue that nobody knows says its number and nothing else', () => expect(renderToStaticMarkup(createElement(Front, { no: 4 })).replace(/<[^>]*>/g, '')).toBe('4'))
test('somebody notices what is missing', () => {
  const leaf: Leaf = { wide: { a: [0, 0, 160, 0, 160, 90] }, tall: {}, high: 100, sound: 'night', panels: [{ on: 'a', pic: 'x', size: [16, 9], seen: 'A hill.', words: [{ text: 'One *star.', at: [50, 50], to: [1, 1] }], loud: [{ text: '#9', at: [1, 1], high: 9, color: '#fff' }] }] }
  expect(check([leaf]).join('\n')).toMatch(/no place on a phone[^]*star too many[^]*nobody says[^]*letter "#"[^]*letter "9"/)
})
