import { expect, it } from 'vitest'
import { beaconsOf, faces, famousAround, marked } from './beacons'
import { LANDMARKS } from '../earth/landmarks'
import { body, onGlobe, SITES } from './planets'

const post = (site: string, who: string, on = 'moon' as const) => ({ site, on, lat: 10, lon: 20, name: `Camp of ${who}`, who })
it('marks every known place of a globe, and the bases of whoever looks', () => {
  const all = beaconsOf('moon', [post('moon 10 20', 'me'), post('moon 30 20', 'you')], 'me')
  expect(all.filter((b) => b.kind === 'own').map((b) => b.name)).toEqual(['Camp of me'])
  expect(all.find((b) => b.id === 'tycho')?.kind).toBe('town')
  expect(all).toHaveLength(SITES.filter((s) => s.on === 'moon').length + 1)
  expect(beaconsOf('mars', [post('moon 10 20', 'me')], 'me').some((b) => b.kind === 'own')).toBe(false)
})
it('marks a base at a known place once, and the sun not at all', () => {
  expect(beaconsOf('moon', [post('tycho', 'me')], 'me').filter((b) => b.id === 'tycho')).toMatchObject([{ kind: 'own' }])
  expect(beaconsOf('sun', [])).toEqual([])
})
it('leaves out what is around the back', () => {
  expect(faces(onGlobe(0, 0), [3, 0, 0])).toBe(true)
  expect(faces(onGlobe(0, 180), [3, 0, 0])).toBe(false)
  expect(faces(onGlobe(0, 89), [1.1, 0, 0])).toBe(false)
})
it('tells of a globe only from close by, and of none without ground', () => {
  expect(marked('moon', body('moon').radius * 3)).toBe(true)
  expect(marked('moon', body('moon').radius * 100)).toBe(false)
  expect(marked('jupiter', body('jupiter').radius * 3)).toBe(false)
})
it('knows the famous things around, and which way they are', () => {
  const eiffel = LANDMARKS.find((l) => l.id === 'eiffel')!
  const [first, ...rest] = famousAround({ lat: eiffel.lat - 0.1, lon: eiffel.lon })
  expect(rest).toEqual([])
  expect(first.name).toBe('Eiffel Tower')
  expect(Math.abs(first.way[0])).toBeLessThan(1)
  expect(first.way[1]).toBeLessThan(-30_000)
  // nothing at sea
  expect(famousAround({ lat: 0, lon: -30 })).toEqual([])
})
