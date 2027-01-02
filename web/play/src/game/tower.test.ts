/** Lunch on the Eiffel Tower, without a screen: everything in it that has to happen for the story to go on does. */
import { beforeAll, expect, it, vi } from 'vitest'
import { save } from '@/engine/base/storage'
import { TOLD } from '@/rules/story/carried'
import { HOIST, MINE, SECOND } from '@/rules/places/eiffel'
import { NEW, QUESTS, stepOf } from '@/rules/story/story'

function blank() {
  const pen: unknown = new Proxy({}, { get: (_, k) => (k === 'measureText' ? (t: string) => ({ width: t.length * 40 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => {}), set: () => true })
  const canvas = () => ({ width: 1, height: 1, getContext: () => pen, style: {}, addEventListener() {} })
  const store = () => { const all = new Map<string, string>(); return { getItem: (k: string) => all.get(k) ?? null, setItem: (k: string, v: string) => void all.set(k, v), removeItem: (k: string) => void all.delete(k) } }
  vi.stubGlobal('exoverse_', { whose: 'nobody' })
  vi.stubGlobal('document', { createElement: canvas, createElementNS: canvas, body: {}, documentElement: { dataset: {}, style: { setProperty() {} } }, addEventListener() {} })
  vi.stubGlobal('Path2D', class {})
  for (const k of ['addEventListener', 'removeEventListener']) vi.stubGlobal(k, () => {})
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: 'sans-serif' }))
  vi.stubGlobal('localStorage', store()); vi.stubGlobal('sessionStorage', store())
  vi.stubGlobal('innerHeight', 800); vi.stubGlobal('devicePixelRatio', 1)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('fetch', () => new Promise(() => {}))
}
beforeAll(blank)

it('takes one from the tags on its feet to lunch, and glitters', async () => {
  vi.useFakeTimers()
  const tower = QUESTS.find((q) => q.id === 'tower')!
  save(TOLD, { ...NEW, begun: true, kit: ['cutter', 'portalgun'], done: QUESTS.slice(0, QUESTS.indexOf(tower)).map((q) => q.id) }, localStorage)
  const [{ runStop }, state, { STOPS }, { hud, setHud }, moments] = [await import('./stops'), await import('@/state/story'), await import('@/rules/story/stops'), await import('@/state/game'), await import('./moments')]
  const sound = new Proxy({}, { get: () => () => {} }) as never
  const me = { x: 480, z: 10, yaw: 0, afoot: true, y: 0 }
  const run = runStop(STOPS.find((s) => s.quest === 'tower')!, { paper: '#fff', height: () => 0, land: () => 0, ground: () => 0, spot: () => ({ x: 0, z: 0, turn: 0 }), ride: (dy) => void (me.y += dy) }, sound)
  const at = () => tower.steps[stepOf(state.story(), tower).i]?.on[0]
  const wait = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) { run.tick(me, 0.05); moments.roll(0.05, false); vi.advanceTimersByTime(50) } }
  const talked = (n: number) => { for (let i = 0; i < 12 && hud().talk; i++) state.answer(hud().talk!.options ? `Digit${n}` : 'KeyE') }
  moments.hostedBy({ stood: () => ({ x: me.x, y: me.y + 5, z: me.z, yaw: me.yaw, pitch: 0 }), put: () => {} })
  setHud({ over: null })
  expect(at()).toBe('visit:eiffel')
  wait(5); expect(at()).toBe('tower:lunch')
  wait(6); expect(hud().talk?.by).toBe('ear'); talked(2); expect(at()).toBe('tower:tag')
  // the hoist doesn't go before one has asked
  Object.assign(me, { x: 0, z: 0, yaw: 0, y: HOIST.low }); wait(0.1)
  expect([run.key('KeyE'), at()]).toEqual([true, 'tower:tag']); wait(3); expect(me.y).toBe(HOIST.low)
  state.did('tower:tag', 4); state.did('tower:reason')
  wait(0.1); run.key('KeyE'); wait(HOIST.takes + 0.5)
  expect(me.y).toBeCloseTo(SECOND, 1)
  Object.assign(me, { x: 30, z: 0 }); wait(0.1); expect(at()).toBe('tower:tune')
  state.did('tower:tune')
  // whoever wants to be alone for a while is, and is asked again
  wait(6); talked(3); expect([at(), hud().talk]).toEqual(['tower:company', null])
  wait(20); expect(hud().talk).toBeNull()
  wait(17); expect(hud().talk?.say).toContain('It’s me again'); talked(1); expect(at()).toBe('tower:wait')
  Object.assign(me, { x: MINE[0] + 5, z: MINE[1], yaw: Math.PI / 2, y: SECOND + 2 }); wait(0.1); expect(run.key('KeyE')).toBe(true)
  expect([run.seat()?.x, moments.playing()]).toEqual([MINE[0], true])
  Object.assign(me, { x: MINE[0], yaw: 0 }); wait(16); expect([moments.playing(), at()]).toEqual([false, 'tower:why'])
  run.key('KeyE'); expect(hud().talk?.say).toContain('Egg. As ordered'); talked(1); expect(at()).toBe('tower:told')
  wait(0.1); run.key('KeyE'); talked(1)
  expect(state.story().done).toContain('tower')
  wait(0.1); expect(state.calmed()).toBe(true)
  run.rise(); expect(run.seat()).toBeNull()
  run.dispose()
  vi.useRealTimers()
})
