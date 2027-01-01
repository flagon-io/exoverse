import { describe, expect, it } from 'vitest'
import { heard, type Line, pagesOf, QUIET, reads, TOLD, told, without } from './caption'
import { veiled } from './tongues'
import { QUESTS } from '../story/story'

const t = (id: number, text = `line ${id}`, key?: string) => ({ id, text, key })
const says = (l: Line) => l.all.map((o) => o.id)

describe('a caption', () => {
  it('has pages of three lines, with every word of the story on one of them', () => {
    for (const s of QUESTS.flatMap((q) => q.steps)) {
      const text = s.then ?? ''
      const pages = pagesOf(text)
      expect(pages.join(' ')).toBe(text.replace(/\s+/g, ' '))
      for (const p of pages) expect(p.length, p).toBeLessThanOrEqual(TOLD.page)
      if (pages.length > 1) for (const p of pages) expect(p.length, pages.join(' | ')).toBeGreaterThan(10)
    }
  })
  it('breaks between sentences where it can', () => {
    expect(pagesOf('One is here. Two is there. Three is gone.', 27)).toEqual(['One is here. Two is there.', 'Three is gone.'])
  })
  it('leaves script in one piece', () => { const s = `${veiled('a '.repeat(90))} four.`; expect(pagesOf(s)).toEqual([s]) })
  it('is told one at a time, in order, and each gets its time', () => {
    let l = told(told(QUIET, t(1)), t(2), t(3))
    expect(says(l)).toEqual([1, 2, 3])
    l = heard(l, reads('line 1') - 1); expect(says(l)).toEqual([1, 2, 3])
    l = heard(l, 1); expect(says(l)).toEqual([2, 3]); expect(l.left).toBe(reads('line 2'))
    expect(heard(heard(l, 9999), 9999)).toBe(QUIET)
  })
  it('gives way to what comes under the same key, unless it is the story', () => {
    expect(says(told(told(QUIET, t(1, 'a', 'stop')), t(2, 'b', 'stop')))).toEqual([2])
    expect(says(told(told(QUIET, t(1, 'a', 'story')), t(2, 'b', 'story')))).toEqual([1, 2])
  })
  it('keeps what a colon announces on the same page', () => {
    const line = 'Each of them has a smudge in the middle. Nine smudges on top of each other are a line that you can read: PLEASE CALL FOR IT HERE. It goes on for a while'
    expect(pagesOf(line).some((p) => p.endsWith(':'))).toBe(false)
    expect(pagesOf(`${'word '.repeat(23)}said: “${'other '.repeat(24)}”`).some((p) => p.endsWith(':'))).toBe(false)
  })
  it('doesn’t take an initial for the end of a sentence', () => {
    const line = 'A blue door, bolted to the floor. Next to it hangs a permit: WALKED. ASKED. STILL THERE. L. F., and a small wheel, drawn with one line. Somebody presses a warm lump into your hand'
    expect(pagesOf(line).some((p) => p.includes('L. F.'))).toBe(true)
  })
  it('answers at once, or as soon as one had a glance at what is there, and tells the rest later', () => {
    const l = told(QUIET, t(1, 'a', 'story'), t(2, 'b', 'story'))
    const soon = told(l, t(3, 'c', 'stop'))
    expect(says(soon)).toEqual([1, 3, 2])
    expect(soon.left).toBeLessThan(l.left)
    expect(says(told(heard(l, 2500), t(3, 'c', 'stop')))).toEqual([3, 2])
    // and the next answer doesn't wait for the last one
    expect(says(told(told(heard(l, 2500), t(3, 'c', 'stop')), t(4, 'd', 'stop')))).toEqual([4, 2])
  })
  it('drops what belonged to the last step, and nothing else', () => {
    const l = told(told(told(QUIET, t(3, 'c', 'stop')), t(1, 'a', 'story')), t(2))
    expect(says(without(l, ['story', 'stop']))).toEqual([2])
    expect(without(l, ['other'])).toBe(l)
  })
  it('never lets a long line of them wait', () => {
    let l: Line = QUIET
    for (let i = 0; i < 20; i++) l = told(l, t(i))
    expect(says(l)).toEqual([0, 15, 16, 17, 18, 19])
  })
})
