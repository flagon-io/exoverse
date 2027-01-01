import { expect, it } from 'vitest'
import { after, type Deed } from './deeds'
import { leavable, MUG } from './leaving'
import { NEW, QUESTS, type Story } from './story'

/** Somebody in front of the funnel. */
const there: Story = { ...NEW, begun: true, kit: ['cutter', 'portalgun'], done: QUESTS.filter((q) => q.id !== 'red' && q.id !== 'downstairs' && !q.soon).map((q) => q.id), at: { red: [1] } }
const leave = (s: Story, what: string) => after(s, { do: 'leave', what } as Deed)?.story ?? null

it('takes one thing for good, wherever it was', () => {
  const s: Story = { ...there, things: { gnome: 2, coal: 1 }, decor: [{ what: 'lamp', x: 1, y: 0, z: 1, turn: 0 }], bought: ['halo', 'chair'], on: ['halo'] }
  expect(leavable(s)).toEqual(['halo', 'lamp', 'gnome', MUG])
  expect(leave(s, 'gnome')).toMatchObject({ left: 'gnome', things: { gnome: 1, coal: 1 } })
  expect(leave(s, 'lamp')).toMatchObject({ left: 'lamp', decor: [] })
  expect(leave(s, 'halo')).toMatchObject({ left: 'halo', bought: ['chair'], on: [] })
  // not theirs, not theirs to give, and not there
  expect(['duck', 'coal', 'chair'].map((what) => leave(s, what))).toEqual([null, null, null])
  expect(leave(leave(s, 'gnome')!, 'lamp')).toBe(null)
})
it('never asks for what nobody has, and gives what can not be bought', () => {
  expect(leavable(there)).toEqual([MUG])
  expect(leave({ ...there, at: {} }, MUG)).toBe(null)
  expect(after(there, { do: 'tell', what: 'leave', many: 1 })).toBe(null)
  const steps = QUESTS.find((q) => q.id === 'downstairs')!.steps
  const done = after({ ...leave(there, MUG)!, at: { downstairs: steps.slice(0, -1).map((t) => t.many ?? 1) } }, { do: 'tell', what: 'below:stamp', many: 1 })!.story
  expect([done.left, done.things]).toEqual([MUG, { coal: 1, closed: 1 }])
  expect(after({ ...done, cash: 1e6 }, { do: 'mail', what: 'coal' })).toBe(null)
})
