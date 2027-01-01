import { expect, test } from 'vitest'
import { buildable, noBuild, tooSoon } from './basekit'
import { ORDER } from './outposts'
import { GODLY, NEW, type Story } from '../story/story'

const has = (...kit: Story['kit']): Story => ({ ...NEW, begun: true, kit: ['cutter', 'portalgun', ...kit] })
test('nobody builds on the first planet they see', () => {
  expect(buildable(has())).toEqual([])
  expect(noBuild(has(), 'dome')).toContain('nothing to build with')
})
test('the kits, and the first base, open up more of it', () => {
  expect(buildable(has('camp'))).toEqual(['dome', 'solar', 'pad', 'tank', 'lamp', 'chair'])
  expect(noBuild(has('camp'), 'rover')).toContain('heavy crate')
  expect(buildable({ ...has('camp'), done: ['camp'] })).toContain('flag')
  expect(buildable(GODLY)).toEqual(ORDER)
})
test('what stands already stays, but there is no more of it', () => {
  const dome = { id: 'a', kind: 'dome' as const, x: 0, z: 0, turn: 0 }
  expect(tooSoon(has(), [dome], [{ ...dome, x: 9 }])).toBe('')
  expect(tooSoon(has(), [dome], [dome, { ...dome, id: 'b' }])).not.toBe('')
})
