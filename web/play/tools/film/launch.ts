/** Somebody else's rocket, from the outside and from the inside. */
import * as T from 'three'
import { daylight, frameAt, lightAt } from '@/scene/light/daylight'
import { still } from '@/scene/earth/land'
import { globeOf, paintEarth } from '@/scene/earth/globe'
import { body } from '@/rules/space/planets'
import { drawLandmark, drawPlain } from '@/scene/earth/landmarks'
import { meshOf, pen } from '@/engine/paint/solid'
import type { buildSky } from '@/scene/earth/sky'
import { buildCabin } from '@/game/places/launch/cabin'
import { startRide } from '@/game/places/launch/ride'
import { launchSet } from '@/game/places/launch/set'
import { boarding, fly, HIGH, LIFT, SEAT, type Flight, type Phase } from '@/rules/space/launch'
import { dolly, lens, mute, stars, type Shot, type V } from './stage'

type Outside = (hour: number, ground: string, shade: number, cover?: number) => { scene: T.Scene; sky: ReturnType<typeof buildSky>; flat: T.Mesh }
type Look = { from: V; to: V; look: V; onto?: V; fov?: number; shade?: number; hour?: number; focus?: V; far?: boolean }
/** The site as it stands there. The sun comes from where it does in the late afternoon. */
const site = (outside: Outside, o: Look) => async (): Promise<Shot> => {
  const shade = o.shade ?? 420
  const [lat, lon, hour] = [38, -98, o.hour ?? 17]
  lightAt(Date.UTC(2026, 5, 20, 0, 0) + (hour - lon / 15) * 3.6e6, lat, lon, frameAt(lat, lon, 73))
  const { scene, sky } = outside(hour, '#6f9a6a', shade, 0.3)
  const mesh = o.far ? drawPlain('launchpad')! : (await drawLandmark('launchpad')).mesh
  const all = new T.Group().add(...meshOf(mesh, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), still(pen(0.8))))
  const f = o.focus ?? [0, 0, 0]
  all.position.set(-f[0], -f[1], -f[2])
  scene.add(all)
  const camera = lens(o.fov ?? 55, 0.5, 90_000)
  const off = (v: V): V => [v[0] - f[0], v[1] - f[1], v[2] - f[2]]
  return { scene, camera, dark: daylight().dark, reach: shade * 3, tick(t, s) { dolly(camera, t / 6, off(o.from), off(o.to), off(o.look), o.onto && off(o.onto)); camera.updateMatrixWorld(); sky.tick(camera.position, s) } }
}
/** The cabin by itself, as one sits in it. */
const cabin = (from: Partial<Flight>, eye: V, look: V, onto: V = look, back = '#7fb8e8') => async (): Promise<Shot> => {
  const scene = new T.Scene()
  scene.background = new T.Color(back)
  const sun = new T.DirectionalLight('#fff3dc', Math.PI * 0.7)
  sun.position.set(3, 9, 6)
  scene.add(sun, new T.HemisphereLight('#fff4e4', '#a99fb8', Math.PI * 0.75))
  const c = buildCabin('#fff6e2')
  scene.add(c.root)
  const f = { ...boarding(), ...from }
  const camera = lens(62, 0.1, 1000)
  const me = new T.Vector3(...eye)
  return { scene, camera, dark: 0, reach: 30, tick(t, s) { f.t += s; dolly(camera, Math.min(1, t / 6), eye, eye, look, onto); c.tick(f, s, { flash: f.phase === 'one' ? 1 : 0, me, sun: new T.Vector3(-0.8, 0.35, -0.5).normalize() }) } }
}
/** The ride itself, from some moment on: whatever comes before it is only counted. */
let painted = false
const paintBall = async () => { if (painted) return; painted = true; const r = await fetch('/api/world/globe').catch(() => null); if (r?.ok) globeOf(body('earth')).redraw(await paintEarth(new Int16Array(await r.arrayBuffer()))) }
const ride = (phase: Phase, at: number, look: { yaw: number; pitch: number }, sit?: V) => async (): Promise<Shot> => {
  await paintBall()
  const scene = new T.Scene()
  const camera = lens(62, 0.12, 9e6)
  const r = startRide({ scene, camera, paper: '#fff6e2', short: false, spot: { lat: 28.5965, lon: -80.5885, turn: 73 }, sound: mute, tells: { step() {}, note() {} }, stars: stars(77, 5000) })
  const f = r.flight
  if (phase !== 'float') f.switched = true
  for (let i = 0; i < 40_000 && !(f.phase === phase && f.t >= at); i++) { if (f.phase === 'float' && phase !== 'float') f.looked += 0.1; fly(f, 0.05, f.phase === 'ask' || f.phase.startsWith('light')) }
  if (sit) r.seatAt.set(...sit)
  f.owed.length = 0
  Object.assign(window, { ride: r })
  const shot: Shot = { scene, camera, dark: 0.5, reach: 90, tick(_, s) { r.tick(s, { presses: 0, move: [0, 0, 0], look, calm: false, halt: false }); Object.assign(shot, r.draws()) } }
  return shot
}
/** What moves on the site, with somebody in the middle of it. steps: what they have done by then. goes: what they do, and where they are. */
const live = (outside: Outside, o: { at: V; yaw: number; pitch?: number; steps: string[]; use?: string; walk?: V; fov?: number }) => async (): Promise<Shot> => {
  const shot = await site(outside, { from: [0, 0, 0], to: [0, 0, 0], look: [0, 0, -1], fov: o.fov ?? 70, shade: 260, hour: 16.5 })()
  const camera = shot.camera as T.PerspectiveCamera
  const set = launchSet()
  shot.scene.add(set.root)
  const me = { x: o.at[0], y: o.at[1], z: o.at[2], yaw: o.yaw }
  const tick = shot.tick
  let time = 0
  const quiet = { door() {}, hum() {}, bell() {}, fire() {}, rock() {} }
  shot.tick = (t, s) => {
    tick(t, s)
    time += s
    if (o.walk) [me.x, me.y, me.z] = [me.x + o.walk[0] * s, me.y + o.walk[1] * s, me.z + o.walk[2] * s]
    set.tick({ me, spot: { x: 0, z: 0, turn: 0 }, ground: 0, past: (on) => o.steps.includes(on), ride: (dy) => void (me.y += dy) }, s, quiet)
    if (o.use && time > 0.6) set.use(o.use), (o.use = undefined)
    camera.position.set(me.x, me.y + 5.4, me.z); camera.rotation.set(o.pitch ?? 0, o.yaw, 0, 'YXZ'); camera.updateMatrixWorld()
  }
  return shot
}
const PAD_STEPS = ['pad:see', 'pad:badge', 'pad:carry', 'pad:ask']
const WINDOWS = { yaw: 0.72, pitch: 0.03 }
type Shots = Record<string, { seconds: number; make: () => Promise<Shot> }>
export const launchShots = (outside: Outside): Shots => ({
  'launch-pad': { seconds: 6, make: site(outside, { from: [150, 8, 420], to: [120, 8, 330], look: [0, 210, 0], fov: 62 }) },
  'launch-over': { seconds: 6, make: site(outside, { from: [620, 420, 900], to: [560, 380, 820], look: [0, 120, 150], fov: 50, shade: 760 }) },
  'launch-foot': { seconds: 6, make: site(outside, { from: [60, 30, 92], to: [50, 30, 80], look: [0, 190, 0], fov: 75 }) },
  'launch-arm': { seconds: 6, make: site(outside, { from: [-52, 318, 6], to: [-44, 318, 4], look: [0, 316, 3], fov: 70, shade: 200 }) },
  'launch-stand': { seconds: 6, make: site(outside, { from: [30, 7, 6920], to: [20, 7, 6900], look: [0, 190, 0], fov: 55, focus: [0, 0, 6860] }) },
  'launch-seat': { seconds: 6, make: cabin({ phase: 'ask' }, [SEAT.x, SEAT.y, SEAT.z], [-1.4, 4.4, -5], [-2.4, 4.4, -5]) },
  'launch-lift-off': { seconds: 6, make: ride('one', 1, WINDOWS) },
  'launch-rise': { seconds: 6, make: ride('one', 17, WINDOWS) },
  'launch-blue': { seconds: 6, make: ride('one', 38, WINDOWS) },
  'launch-black': { seconds: 6, make: ride('one', 58, WINDOWS) },
  // from outside: see outside() in rules/space/launch.ts
  'launch-fire': { seconds: 13, make: ride('count', 6.5, { ...WINDOWS }) },
  'launch-stage': { seconds: 6, make: ride('light1', 9.8, { ...WINDOWS }) },
  'launch-earth': { seconds: 8, make: ride('three', 14.6, { ...WINDOWS }) },
  'launch-two': { seconds: 6, make: ride('two', 25, WINDOWS) },
  'launch-float': { seconds: 6, make: ride('float', 40, WINDOWS) },
  'launch-moon': { seconds: 6, make: ride('cruise', 44, WINDOWS) },
  'launch-brake': { seconds: 6, make: ride('brake', 6, WINDOWS) },
  'launch-turn': { seconds: 9, make: ride('turn', 0, WINDOWS) },
  'launch-cabin': { seconds: 6, make: cabin({ phase: 'float', t: 5, g: 0 }, [-3, 6.4, 5.5], [1.5, 4, -3]) },
  'launch-back': { seconds: 6, make: cabin({ phase: 'ask' }, [1.5, 6.4, -4], [-1.5, 3, 4]) },
  'launch-lift': { seconds: 14, make: live(outside, { at: [LIFT.x - 1, LIFT.low, LIFT.z - 1], yaw: -2.2, pitch: -0.1, steps: [...PAD_STEPS, 'pad:suit'], use: 'lift' }) },
  'launch-lobby': { seconds: 6, make: live(outside, { at: [2, 1.1, 515], yaw: 0.25, steps: ['pad:see'] }) },
  'launch-crews': { seconds: 6, make: live(outside, { at: [6, 1.1, 503.5], yaw: 0, pitch: 0.1, steps: ['pad:see'] }) },
  'launch-corridor': { seconds: 6, make: live(outside, { at: [-13, 1.1, 481], yaw: 1.4, steps: PAD_STEPS }) },
  'launch-suits': { seconds: 6, make: live(outside, { at: [-31, 1.1, 462], yaw: 0.2, steps: PAD_STEPS }) },
  'launch-mirror': { seconds: 6, make: live(outside, { at: [-8, 1.1, 455], yaw: -Math.PI / 2, steps: [...PAD_STEPS, 'pad:suit'] }) },
  'launch-white': { seconds: 6, make: live(outside, { at: [-27, HIGH, 3], yaw: -Math.PI / 2, steps: [...PAD_STEPS, 'pad:suit', 'pad:lift'], walk: [0.8, 0, 0] }) },
  'launch-bus': { seconds: 6, make: live(outside, { at: [2, 2.8, 586], yaw: 0.3, steps: PAD_STEPS }) },
  'launch-far': { seconds: 6, make: site(outside, { from: [620, 420, 900], to: [560, 380, 820], look: [0, 120, 150], fov: 50, shade: 760, far: true }) },
})
