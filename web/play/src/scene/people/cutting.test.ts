import { expect, it } from 'vitest'
import { buildPerson, cutFor } from './person'
import type { Mesh } from 'three'

it('cuts somebody a piece at a time, and they look the same', () => {
  const corners = (who: number) => { const all: number[] = []; buildPerson('#ffffff', who).root.traverse((o) => { const g = (o as Mesh).geometry; if (g) all.push(...g.getAttribute('position').array) }); return all }
  let times = 1
  // with no time at all, one piece each
  while (!cutFor(0, '#ffffff', 0.4711)) if (++times > 60) throw new Error('it never ends')
  expect(times).toBeGreaterThan(5)
  const began = corners(0.4711)
  expect(began.length).toBeGreaterThan(1000)
  expect(corners(0.4711)).toEqual(began)
  expect(cutFor(0, '#ffffff', 0.4711)).toBe(true)
})
