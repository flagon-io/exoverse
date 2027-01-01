import * as T from 'three'
import { expect, it, vi } from 'vitest'
import type { Around } from '@/game/places/towns'
import { SEAT, within } from '@/rules/lab/labplan'
import { siteNamed } from '@/rules/space/planets'
import { NEW, QUESTS, type Story } from '@/rules/story/story'

/** The one whose lab it is. */
let told: Story = NEW
vi.mock('@/state/story', async (real) => ({ ...(await real<object>()), story: () => told }))

const upTo = (id: string, more: Partial<Story> = {}): Story => ({ ...NEW, begun: true, done: QUESTS.slice(0, QUESTS.findIndex((q) => q.id === id)).map((q) => q.id), lore: Object.fromEntries(['lab-wakes', 'door-seat', 'door-greenhouse', 'door-mother', 'door-range'].map((m) => [`moment/${m}`, 1])), ...more })
function browser() {
  const pen: unknown = new Proxy({}, { get: (_, k) => (k === 'measureText' ? (t: string) => ({ width: t.length * 40 }) : /create.*Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true })
  const canvas = () => ({ width: 1, height: 1, getContext: () => pen, style: {}, addEventListener() {} })
  vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, body: {}, documentElement: { dataset: {}, style: { setProperty() {} } }, addEventListener() {} })
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('window', {})
  vi.stubGlobal('EventSource', class { close() {} })
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: 'sans-serif' }))
}

it('has a door with a seat behind it, which one walks into and comes back out of', async () => {
  browser()
  const { startTown } = await import('@/game/places/towns')
  const gone: string[] = []
  const eyes = { x: 0, y: 5.4, z: 14, yaw: 0, afoot: true }
  const around = { go: (to: { site?: string }) => gone.push(to.site!), home: () => gone.push('home'), leave() {}, back: () => gone.push('today'), docked: () => false, to() {}, sound: new Proxy({}, { get: () => () => {} }), eyes: () => eyes, who: 1 } as unknown as Around
  const build = (site: string) => startTown(new T.Scene(), siteNamed(site)!, { height: () => 0, dark: () => 0 } as never, around)!
  const walk = (town: ReturnType<typeof build>, x: number, z: number) => { Object.assign(eyes, { x, z }); town.tick(x, z, 0.05, true) }
  const way = (town: ReturnType<typeof build>) => town.acts.find((a) => /in favor/.test(typeof a.hint === 'string' ? a.hint : a.hint()))

  told = upTo('row')
  expect(way(build('lab'))).toBeUndefined()

  told = upTo('row', { done: [...upTo('row').done, 'row'] })
  const lab = build('lab')
  walk(lab, 0, 14)
  expect(lab.own.marks!().map((m) => m.name)).toEqual([SEAT.name])
  expect(way(lab)!.r).toBeGreaterThan(0)
  for (let v = -14; v <= -1; v += 0.5) walk(lab, ...lab.push(...within(SEAT, 0, v), 0, 0.9))
  expect(gone).toEqual(['eighty'])

  // out of the back of it, one is in the lab, and in front of the door
  gone.length = 0
  const rome = build('eighty')
  rome.acts.find((a) => /go back to your lab/.test(typeof a.hint === 'string' ? a.hint : a.hint()))!.do()
  expect(gone).toEqual(['lab'])
  const again = build('lab')
  expect([again.own.begin!.x, again.own.begin!.z]).toEqual(within(SEAT, 0, -7))
  // it does not take one right back in
  for (let i = 0; i < 40; i++) walk(again, ...within(SEAT, 0, -4))
  expect(gone).toEqual(['lab'])
  // and only the first time: whoever comes through the hatch comes out of the gate
  expect(build('lab').own.begin!.z).toBeGreaterThan(20)

  // once hands are shaken there is a wall
  told = upTo('row', { done: [...upTo('row').done, 'row', 'opening', 'mess'] })
  expect(way(build('lab'))).toBeUndefined()
}, 120_000)

it('has a couch and an armchair that one sits down on as one does at home', async () => {
  browser()
  const { startTown } = await import('@/game/places/towns')
  const { labItems } = await import('@/state/labstore')
  const { seat, useOf } = await import('@/rules/home/uses')
  const eyes = { x: 0, y: 5.4, z: 14, yaw: 0, afoot: true }
  const around = { go() {}, home() {}, leave() {}, back() {}, docked: () => false, to() {}, sound: new Proxy({}, { get: () => () => {} }), eyes: () => eyes, who: 1 } as unknown as Around
  told = upTo('bureau')
  const lab = startTown(new T.Scene(), siteNamed('lab')!, { height: () => 0, dark: () => 0 } as never, around)!
  const seats = labItems().filter((i) => useOf(i.kind) === 'sit')
  expect(seats.map((i) => i.kind)).toEqual(expect.arrayContaining(['sofa', 'armchair']))
  for (const i of seats) {
    // from in front of it, looking at it
    const a = (i.turn * Math.PI) / 180
    const [x, z] = [i.x - Math.sin(a) * (i.d / 2 + 1.5), i.z + Math.cos(a) * (i.d / 2 + 1.5)]
    Object.assign(eyes, { x, z, yaw: Math.atan2(x - i.x, z - i.z) })
    lab.tick(x, z, 0.05, true, eyes.yaw)
    expect(lab.hint(), i.kind).toBe('E: sit down')
    expect(lab.use()).toBe(true)
    const sat = lab.sat()!
    expect(Math.hypot(sat.x - i.x, sat.z - i.z)).toBeLessThan(i.w / 2)
    expect(sat.y).toBeCloseTo(i.y + seat(i, [0, 0]).y)
    // with one's back to the back of it
    expect(-Math.sin(sat.yaw) * (x - i.x) - Math.cos(sat.yaw) * (z - i.z)).toBeGreaterThan(0)
    expect(lab.hint()).toBe('E: get up')
    lab.use()
    expect(lab.sat()).toBeNull()
    const [u, v] = lab.risen()!
    // and nobody ends up in something else, but for a step aside
    const [p, q] = lab.push(u, v, 0, 0.9)
    expect(Math.hypot(p - u, q - v), i.kind).toBeLessThan(1)
  }
}, 120_000)
