import { expect, it } from 'vitest'
import type { At, Bid, Party, Where } from '../base/answers'
import type { Point } from '../home/plan'
import type { OutAt } from '../base/here'
import { body, type BodyId } from '../space/planets'
import { among, gapOut, mapped, room, STANDS, standing, whereabouts } from './party'

const bid = (more: Partial<Bid> = {}): Bid => ({ party: 'p', by: { id: 'a', name: 'Ann' }, with: [], at: 1000, ...more })
const scene = (at: Where): Point => [at.e * 1000 + at.x, at.s * 1000 + at.z]
const say = { body: (id: string) => `the ${id}`, away: (feet: number) => `${Math.round(feet)} ft` }
const at = (more: Partial<Where> = {}): At => ({ spot: { e: 0, s: 0, x: 0, z: 0, ...more } })

it('offers what can still be answered', () => {
  expect(standing([bid()], 1000 + STANDS - 1)).toHaveLength(1)
  expect(standing([bid()], 1000 + STANDS)).toHaveLength(0)
})
it('counts those who were asked as well', () => {
  const one = { id: 'a', name: 'Ann' }
  const party: Party = { people: [one, one], asked: [one], bids: [], most: 4 }
  expect(room(party)).toBe(true)
  expect(room({ ...party, asked: [one, one] })).toBe(false)
})
it('says who else is in there', () => {
  expect(among(bid())).toBe('')
  expect(among(bid({ with: ['Ben'] }))).toBe(' with Ben')
  expect(among(bid({ with: ['Ben', 'Cleo'] }))).toBe(' with Ben and Cleo')
  expect(among(bid({ with: ['Ben', 'Cleo', 'Dan', 'Eve'] }))).toBe(' with Ben, Cleo and 2 more')
})
it('says where they are', () => {
  const here = { at: [0, 0] as Point }
  expect(whereabouts({}, here, scene, say)).toBe('Not playing')
  expect(whereabouts({ at: at({ x: 30, z: 40 }) }, here, scene, say)).toBe('50 ft')
  // what one sees is newer than what the server said last
  expect(whereabouts({ at: at({ x: 30, z: 40 }), live: [0, 7] }, here, scene, say)).toBe('7 ft')
  expect(whereabouts({ at: { out: 'moon' } }, here, scene, say)).toBe('By the moon')
  expect(whereabouts({ at: { out: 'moon' } }, { out: 'moon' }, scene, say)).toBe('By the moon')
  expect(whereabouts({ at: at() }, { out: 'moon' }, scene, say)).toBe('On the earth')
  expect(whereabouts({ at: at() }, null, scene, say)).toBe('Playing')
})
it('gives no distance to whoever may not know where they are', () => {
  for (const me of [{ at: [0, 0] as Point }, { out: 'moon' }, null]) {
    expect(whereabouts({ at: { home: true } }, me, scene, say)).toBe('At home')
    expect(whereabouts({ at: { place: 'visitors' } }, me, scene, say)).toBe('At a Visitors’ Bureau')
  }
  expect(whereabouts({ at: { place: 'Big Ben' } }, { at: [0, 0] }, scene, say)).toBe('At Big Ben')
  expect(whereabouts({ at: {} }, { at: [0, 0] }, scene, say)).toBe('Playing')
  // at a landmark everybody may know where they stand
  expect(whereabouts({ at: { ...at({ x: 30, z: 40 }), place: 'Big Ben' } }, { at: [0, 0] }, scene, say)).toBe('50 ft')
})
it('puts only those on the map whose spot one may know', () => {
  const one = (id: string, where?: At) => ({ id, name: id, at: where })
  const all = [one('me', at()), one('home', { home: true }), one('street', {}), one('bureau', { place: 'visitors' }), one('moon', { out: 'moon' }), one('tower', { ...at(), place: 'Big Ben' }), one('seen', at()), one('off')]
  expect(mapped(all, 'me', (id) => id === 'seen').map((p) => p.id)).toEqual(['tower'])
})
it('says how far off they are out there, or what they are close to', () => {
  expect(whereabouts({ off: 1200 }, { out: 'moon' }, scene, say)).toBe('1200 ft')
  expect(whereabouts({ at: { out: 'moon' }, off: 'aboard' }, { out: 'moon' }, scene, say)).toBe('With you')
  const out = (on: BodyId, spot: [number, number, number], site?: { id: string; lat: number; at: [number, number, number] }): OutAt => ({ on, at: spot, turn: [0, 0, 0, 1], pace: [0, 0, 0], power: 0, ...(site && { site: { lon: 0, yaw: 0, aboard: false, craft: null, ...site } }) })
  expect(gapOut(out('moon', [0, 0, 0]), out('moon', [3, 4, 0]))).toBe(5)
  expect(gapOut(out('moon', [0, 0, 0]), out('mars', [3, 4, 0]))).toBeNull()
  // on the same ground by that ground, and else by where on the globe each of them is
  const camp = { id: 'camp', lat: 0, at: [0, 0, 0] as [number, number, number] }
  expect(gapOut(out('moon', [0, 0, 0], camp), out('moon', [0, 0, 0], { ...camp, at: [30, 0, 40] }))).toBe(50)
  const pole = gapOut(out('moon', [0, 0, 0], camp), out('moon', [0, 0, 0], { ...camp, id: 'pole', lat: 90 }))!
  expect((pole * 0.0003048) / (body('moon').radius * Math.SQRT2)).toBeCloseTo(1, 3)
  expect(gapOut(out('moon', [0, 0, 0]), out('moon', [0, 0, 0], camp))! * 0.0003048).toBeCloseTo(body('moon').radius, 3)
})
