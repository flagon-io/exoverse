/**
 * Somebody else's rocket, from the inside, all the way: the arm swings away, they ask everybody, and then the ground gets smaller until it is
 * a ball in a window, and another one comes. What happens when is in rules/space/launch.ts. The cabin stands still in the middle of this scene, and
 * the world turns and falls away around it. The last mile is flown over the real ground: see landing.ts.
 */
import * as T from 'three'
import { RADIUS } from '@/rules/base/ball'
import { body } from '@/rules/space/planets'
import { ARM, between, boarding, CABIN, type Flight, FRONT, gaze, head, heard, HIGH, IDLE, lasts, leads, MOON, moonFar, outside, push, type RideStep, roars, rose, sat, SEAT, shakes, skip, SPOTS, SWITCH, THEM, THROATS, toward, under, type V3 } from '@/rules/space/launch'
import { buildAir } from '@/scene/earth/air'
import { frameAt, lightAt, lightThen } from '@/scene/light/daylight'
import { setHud } from '@/state/game'
import { globeOf } from '@/scene/earth/globe'
import { still } from '@/scene/earth/land'
import { Kit } from '@/scene/earth/landmarks'
import { theQuilt } from '@/scene/earth/quilt'
import { meshOf, pen } from '@/engine/paint/solid'
import { scrap } from '@/scene/space/surface'
import { rush, type Steps, warm } from '@/engine/render/warm'
import { buildCabin } from './cabin'
import { buildPlume } from './plume'
import { AWAY, BELLS, buildOutside, type From } from './outside'
import { arm, first, launchpadBare, second, third } from './site'
import type { Roar } from './sound'

const { sin, cos, exp, max, min, PI, abs, hypot, sqrt } = Math
const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v))
const ease = (k: number) => { const v = clamp(k); return v * v * (3 - 2 * v) }
const Y = new T.Vector3(0, 1, 0)
/** How far the cabin has turned around itself by the time it lies on its side, so that whoever sits next to the crate sees what is below. */
const ROLL = 0.86
/** While it climbs it leans the other way a little: whoever looks out sees the edge of the world, and the sky go out over it. */
const CLIMB = -0.6
/** Its half turns on the way: at the end of them the window looks where it is going. */
const SPINS = 3 * PI
/** Where one sees it from, while it isn't the seat. */
const FROM = { pad: 'The pad', water: 'Across the water', stage: 'Twenty miles up', earth: 'Everybody but five people' } as const
export type Look = { yaw: number; pitch: number }
export type Riding = { /** How often one has pressed since the last time. */ presses: number; /** Where one floats to, from -1 to 1. */ move: [right: number, forward: number, up: number]; look: Look; calm: boolean; halt: boolean; /** The moon isn't ready yet: the last turn takes a moment longer. */ wait?: boolean }
export type Hears = { rocket: (now: Roar | null) => void; clang: (force: number) => void; tock: (force: number) => void; click: () => void; mumble: (loud: boolean) => void; sing: (hz: number, seconds: number, force?: number) => void; beep: (last: boolean) => void; thump: (force: number) => void }
export type Tells = { step: (on: RideStep) => void; note: (text: string) => void }

/** One's eyes and hands in the seat next to the crate, the same on the way up and where it comes down. */
export function buildSeat(c: ReturnType<typeof buildCabin>, short: boolean) {
  /** Where one is in the cabin, for as long as nothing holds one there. */
  const at = new T.Vector3(SEAT.x, SEAT.y, SEAT.z)
  const v = new T.Vector3()
  const eyes = new T.Vector3()
  const jolt = new T.Vector3()
  let [time, press, bob, line] = [0, 0, 0, '']
  let neck: ReturnType<typeof head> | null = null
  return {
    at, eyes,
    /** Turns `look` to what there is to see, unless somebody looks around by themselves. */
    lead(f: Flight, look: Look, seconds: number, busy = false) {
      const to = gaze(f)
      leads((neck ??= head(look)), look, to === 'front' ? FRONT : to === 'crew' ? THEM : toward(at, to === 'switch' ? SWITCH : c.window), seconds, busy)
    },
    pressing() { press = 1 },
    /** shake: from 0 to 1. Says where the eyes are, in the frame of the cabin. */
    tick(f: Flight, seconds: number, o: { look: Look; move: Riding['move']; shake: number; calm: boolean; flash?: number; sun?: T.Vector3 | null; moon?: number; night?: number }) {
      time += seconds
      press = max(0, press - seconds * 4)
      const free = f.phase === 'float' || f.phase === 'cruise' || f.phase === 'sit'
      if (free && !short) {
        const [r, fw, up] = o.move
        const [s, k] = [sin(o.look.yaw), cos(o.look.yaw)]
        const flat = cos(o.look.pitch)
        v.x += (r * k - fw * s * flat) * 3 * seconds; v.z += (-r * s - fw * k * flat) * 3 * seconds; v.y += (up + fw * sin(o.look.pitch)) * 2.6 * seconds
        // the straps come loose, and one comes up a little by oneself. Whoever just hangs there drifts to the window
        const idle = f.phase === 'float' && (neck?.idle ?? 0) >= IDLE
        if (idle && f.t > 5) v.addScaledVector(eyes.copy(c.window).addScaledVector(c.out, -3.1).setY(5).sub(at).clampLength(0, 1.4), 0.22 * seconds)
        v.multiplyScalar(exp(-0.55 * seconds)).clampLength(0, 2.4)
        at.addScaledVector(v, seconds)
        const out = hypot(at.x, at.z)
        if (out > CABIN.r - 1.7) { const [x, z] = [at.x / out, at.z / out]; const d = v.x * x + v.z * z; at.x = x * (CABIN.r - 1.7); at.z = z * (CABIN.r - 1.7); if (d > 0) { v.x -= 1.3 * d * x; v.z -= 1.3 * d * z } }
        if (at.z < -3.1) { at.z = -3.1; if (v.z < 0) v.z *= -0.3 }
        if (at.y > 8.2) { at.y = 8.2; if (v.y > 0) v.y *= -0.3 }
        if (at.y < 3.4) { at.y = 3.4; if (v.y < 0) v.y *= -0.3 }
      } else {
        // and back into the seat, as they say
        v.set(0, 0, 0)
        at.lerp(eyes.set(SEAT.x, SEAT.y, SEAT.z), 1 - exp(-(short ? 9 : 1.7) * seconds))
      }
      const much = o.calm ? 0 : o.shake
      // it shakes in three ways at once, none of them fast enough to blur
      jolt.set(sin(time * 37) * 0.6 + sin(time * 23.7) * 0.5, sin(time * 41.3) * 0.8 + sin(time * 19.1) * 0.6, sin(time * 29.9) * 0.4).multiplyScalar(0.034 * much)
      bob += ((free ? 0.05 * sin(time * 0.8) : -0.09 * clamp(f.g - 1, 0, 3)) - bob) * (1 - exp(-4 * seconds))
      eyes.copy(at).add(jolt); eyes.y += bob
      c.tick(f, seconds, { flash: o.flash, sun: o.sun, moon: o.moon, night: o.night, press, me: eyes })
      return eyes
    },
    /** Turns the head of whoever sits there. much: the shaking. */
    turn(camera: T.Camera, look: Look, much: number, f: Flight) { const drift = f.g < 0.05 && !short ? 0.012 * sin(time * 0.5) : 0; camera.rotation.set(look.pitch + 0.006 * much * sin(time * 33) - 0.02 * clamp(f.g - 1.5, 0, 2), look.yaw + 0.004 * much * sin(time * 27.3), 0.007 * much * sin(time * 31.7) + drift, 'YXZ') },
    /** What they say, and what one could do. */
    says(f: Flight, hint: string, title = 'The seat next to the crate') {
      const l = heard(f)
      const now = `${l?.say ?? ''}|${hint}`
      if (now === line) return false
      const fresh = !!l && !line.startsWith(`${l.say}|`)
      line = now
      setHud({ space: { title: l ? l.who : title, say: l ? `“${l.say}”` : '', hint } })
      return fresh
    },
  }
}

type Ways = { scene: T.Scene; camera: T.PerspectiveCamera; paper: string; short: boolean; /** Where the site stands. */ spot: { lat: number; lon: number; turn: number }; sound: Hears; tells: Tells; /** Stars, if somebody has them already. */ stars?: T.Object3D | null; /** How large the drawing is. */ earth?: boolean }
export type Ride = ReturnType<typeof startRide>
export const startRide = (o: Ways) => rush(layRide(o))
/** The same, a little at a time: whoever is still in the lift doesn't notice. */
export function* layRide(o: Ways) {
  const { scene, camera, sound, tells } = o
  const f = boarding(o.short)
  const cabin = buildCabin(o.paper)
  yield
  const seat = buildSeat(cabin, o.short)
  scene.add(cabin.root)
  // ---------- light ----------
  const frame = frameAt(o.spot.lat, o.spot.lon, o.spot.turn)
  // in the late afternoon, whatever hour it is for whoever is there: the coast has shadows then
  const hour = Date.UTC(2026, 3, 14) + (16.2 - o.spot.lon / 15) * 3.6e6
  const lit = lightThen(hour, o.spot.lat, o.spot.lon, frame, (d) => ({ key: d.key.clone().applyQuaternion(frame).normalize(), color: d.keyColor.clone(), power: d.keyPower, haze: d.hue.low.clone(), day: d.day }))
  const sun = new T.DirectionalLight(lit.color, PI * lit.power)
  const [dome, all] = [new T.HemisphereLight('#fff4e4', '#a99fb8', PI * 0.62), new T.AmbientLight('#ffffff', PI * 0.1)]
  scene.add(sun, sun.target, dome, all)
  scene.background = new T.Color('#0b0820')
  const disc = new T.Mesh(new T.SphereGeometry(1, 24, 16), still(new T.MeshBasicMaterial({ color: '#fffbe6', fog: false, depthTest: false, depthWrite: false })))
  disc.renderOrder = -58; disc.scale.setScalar(70)
  const air = buildAir(8700, false)
  air.mesh.renderOrder = -95
  scene.add(disc, air.mesh)
  const stars = new T.Group()
  if (o.stars) stars.add(o.stars)
  const shine = new Map<T.PointsMaterial, T.Color>()
  stars.traverse((c) => { const m = (c as T.Points).material as T.PointsMaterial | undefined; if (m) shine.set(m, m.color.clone()) })
  scene.add(stars)

  // ---------- the world that falls away ----------
  /** Turns and moves with the ground under the pad, whose middle is its 0. */
  const world = new T.Group()
  scene.add(world)
  const paints = { faces: still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), lines: still(pen(0.8)) }
  const drawn = (draw: (k: Kit) => void, x = 0, y = 0, z = 0) => { const k = new Kit(); draw(k); const g = new T.Group().add(...meshOf(k.s.arrays(), paints.faces, paints.lines)); g.children.forEach((c) => c.position.set(-x, -y, -z)); g.position.set(x, y, z); g.traverse((c) => void (c.frustumCulled = false)); return g }
  const site = new T.Group()
  site.add(drawn(launchpadBare))
  yield
  const swing = drawn(arm, ARM.x0, 0, 3)
  site.add(swing)
  world.add(site)
  const mids = [HIGH - 100, HIGH - 220]
  const stages = [drawn(first, 0, 100, 0), drawn(second, 0, 220, 0)]
  for (const [i, s] of stages.entries()) { s.position.set(0, -mids[i], 0); s.visible = false; scene.add(s) }
  const gone: number[] = [-1, -1]
  /** What the others see of the ship itself. Whoever sits in it needs it for a few moments only. */
  let shell: T.Group | null = drawn((k) => third(k, false), 0, HIGH, 0)
  shell.position.set(0, 0, 0); shell.visible = false
  scene.add(shell)
  yield
  const film = buildOutside(camera)
  let view: From | null = null
  const kept_: Look = { yaw: 0, pitch: 0 }
  const plume = buildPlume({ path: (t) => [0, BELLS + rose(t - 3, o.short)], r: 15, foot: 12, until: 60, clear: PI / 2 })
  plume.light(0.5 + 0.5 * lit.day)
  world.add(plume.root)
  yield
  // clouds that one goes past: puffs in small heaps, in a layer
  const heaps = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), still(plume.paint.clone()), 260)
  heaps.material.onBeforeCompile = plume.paint.onBeforeCompile; heaps.material.customProgramCacheKey = plume.paint.customProgramCacheKey
  heaps.frustumCulled = false
  {
    const roll = (n: number) => { const v = sin(n * 91.7 + 1.3) * 43758.5; return v - Math.floor(v) }
    const m = new T.Matrix4()
    for (let i = 0; i < 26; i++) {
      // most of them on the side that the window is on
      const [a, r] = [PI + (roll(i) - 0.5) * 3.4 + 0.4, 900 + 6200 * roll(i + 40) ** 0.8]
      const [x, z, y] = [cos(a) * r, sin(a) * r, 4200 + 2600 * roll(i + 80)]
      for (let j = 0; j < 10; j++) { const s = 130 + 210 * roll(i * 10 + j) * (1 - abs(j - 4.5) / 7); m.makeScale(s * 1.5, s * 0.8, s).setPosition(x + (j - 4.5) * 105 + 50 * roll(j + i), y + (j % 3) * 60 * roll(i + j * 3), z + (roll(i + j * 7) - 0.5) * 260); heaps.setMatrixAt(i * 10 + j, m) }
    }
    world.add(heaps)
  }
  const quilt = theQuilt()
  let was = quilt.root.parent
  let seen = quilt.root.visible
  // the two globes are those of everywhere else, and go back there
  const [earth, moon] = [globeOf(body('earth')), globeOf(body('moon'))]
  const homesNow = () => [earth, moon].map((g) => ({ g, parent: g.root.parent, shown: g.root.visible }))
  let homes = homesNow()
  yield

  // ---------- which way everything is ----------
  const [upward, right] = [Y.clone().applyQuaternion(frame).toArray() as V3, new T.Vector3(1, 0, 0).applyQuaternion(frame).toArray() as V3]
  const front = new T.Vector3(0, 0, 1).applyQuaternion(frame)
  let lens: { near: number; far: number } | null = null
  const [turn, back, spin, q] = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
  const [here, eye, p, sunny, down, q3] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
  let rolled = 0
  const place = () => {
    const g = under(upward, right, f.range, f.high)
    const [u, r] = [new T.Vector3(...g.up), new T.Vector3(...g.right)]
    // the cabin in the frame of the globe: its nose leans over to its left
    const lean = f.lean
    const up = u.clone().multiplyScalar(cos(lean)).addScaledVector(r, -sin(lean))
    const side = r.clone().multiplyScalar(cos(lean)).addScaledVector(u, sin(lean))
    back.setFromRotationMatrix(new T.Matrix4().makeBasis(side, up, front)).multiply(q.setFromAxisAngle(Y, rolled))
    turn.copy(back).invert()
    here.set(...g.at)
    down.copy(u).negate().applyQuaternion(turn)
  }
  place()
  /** Where the moon is, as seen from the cabin before it turns: on the other side of the earth. */
  const ahead = new T.Vector3()
  let [settled, throat, dropped, beat, humming, time, told, called] = [0, 0, 0, 0, 0, 0, 0, '']
  let done = false
  let [hushed, flipped] = [-9, false]
  let [kept, begun] = [false, false]
  let known = false

  return {
    flight: f, cabin, seat, seatAt: seat.at,
    /** Whether it is over: from here on the ground is the real one. */
    over: () => done,
    /** The cabin and whoever sits in it go on: to where the ground is. */
    hand(look: Look): { cabin: typeof cabin; seat: typeof seat; flight: Flight; look: Look } { kept = true; cabin.root.removeFromParent(); return { cabin, seat, flight: f, look } },
    /** For whoever has seen it already. */
    skip() { if (f.phase !== 'turn' && f.phase !== 'down') skip(f) },
    draws: () => { const l = film.lens(); return { dark: 0.4 + 0.6 * ease((f.high - 60_000) / 200_000), reach: l?.reach ?? 60 + 600 * (1 - ease((f.high - 20_000) / 60_000)) } },
    /** Has the graphics card get to know all of it, before anybody sits down. */
    *ready(renderer: T.WebGLRenderer): Steps {
      // what belongs to everybody is only here for as long as a step takes
      const borrow = () => {
        const back = [quilt.root, earth.root, moon.root].map((r) => [r, r.parent, r.visible] as const)
        for (const [r] of back) scene.add(r)
        return () => { for (const [r, parent, shown] of back) { if (parent) parent.add(r); else r.removeFromParent(); r.visible = shown } }
      }
      for (const g of [earth, moon]) { g.near(1); yield }
      yield* warm(renderer, scene, camera, { borrow })
      known = true
    },
    tick(seconds: number, i: Riding) {
      if (done) return
      if (!begun) { begun = true; was = quilt.root.parent; seen = quilt.root.visible; homes = homesNow(); lens = { near: camera.near, far: camera.far }; lightAt(hour, o.spot.lat, o.spot.lon, frame) }
      const real = i.halt ? 0 : seconds
      time += real
      if (!view && camera.near !== 0.12) { Object.assign(camera, { near: 0.12, far: 9e6 }); camera.updateProjectionMatrix() }
      // ---------- the button, and what is looked at ----------
      // seen from outside nobody presses anything, and their head stays where it was
      if (view) Object.assign(i.look, kept_)
      const move: Riding['move'] = view ? [0, 0, 0] : i.move
      seat.lead(f, i.look, real, hypot(...move) > 0.1)
      const way = new T.Vector3(-sin(i.look.yaw) * cos(i.look.pitch), sin(i.look.pitch), -cos(i.look.yaw) * cos(i.look.pitch))
      const aim = cabin.aim(seat.eyes, way)
      const before = f.phase
      const { now, does } = real > 0 && !(i.wait && f.phase === 'turn' && f.t + real >= lasts(f)!) ? sat(f, real, view ? 0 : i.presses, view ? null : aim) : { now: null, does: null }
      if (does === 'early') { seat.pressing(); if (time - hushed > 3) hushed = time, tells.note(THROATS[throat++ % THROATS.length]), sound.mumble(false) }
      // somebody of the crew reaches over, if one doesn't do it oneself
      if (now && (before === 'ask' || before === 'light1' || before === 'light2')) { seat.pressing(); sound.click(); sound.tock(0.8) }
      // it goes down, and nothing happens. Something hums back
      if (f.switched && !flipped) { flipped = true; sound.click(); sound.sing(98, 4, 0.5); setTimeout(() => done || sound.sing(147, 5, 0.35), 900) }
      for (const on of f.owed.splice(0)) tells.step(on)
      if (now) {
        if (before === 'ask') sound.mumble(true)
        if (now === 'drop1' || now === 'drop2') { const n = now === 'drop1' ? 0 : 1; gone[n] = 0; sound.clang(22); sound.thump(9); dropped = 1 }
        if (now === 'two' || now === 'three') sound.thump(7)
        if (now === 'one') sound.clang(16), sound.thump(9)
        if (now === 'cruise') ahead.copy(down).negate()
        if (now === 'down') { done = true; return }
      }
      dropped = max(0, dropped - real * 1.6)
      {
        // by itself, and never in a hurry
        const to = f.dropped > 1 ? ROLL : CLIMB * ease((f.lean - 0.15) / 0.9)
        rolled += (o.short || !settled ? to - rolled : max(-0.11 * real, min(0.11 * real, to - rolled)))
      }
      if (f.phase === 'count') { const s = Math.ceil(lasts(f)! - f.t); if (s !== beat) { beat = s; if (s < 10 && s > 0) sound.beep(false) } }
      place()
      Object.assign(kept_, i.look)
      const cut = outside(f) as From | null
      if (!cut && view && shell && (view.view === 'earth' || o.short)) { shell.children.forEach((c) => (c as T.Mesh).geometry.dispose()); shell.removeFromParent(); shell = null }
      view = cut
      cabin.root.visible = !view

      // ---------- the ground, the map and the ball ----------
      const high = f.high
      const g0 = quilt.ground(o.spot.lat, o.spot.lon) ?? 4
      const spun = f.phase === 'cruise' ? ease(f.t / lasts(f)!) * SPINS : ['brake', 'turn'].includes(f.phase) ? SPINS + (f.phase === 'turn' ? ease(f.t / (lasts(f)! * 0.7)) * 1.75 : 0) : 0
      spin.setFromAxisAngle(Y, spun)
      // the world of the pad, for as long as one can see it
      world.visible = high < 90_000
      if (world.visible) {
        world.quaternion.copy(turn).multiply(frame)
        world.position.set(...upward).multiplyScalar(RADIUS + g0).sub(p.copy(here).multiplyScalar(1 + g0 / here.length())).applyQuaternion(turn)
        // straight below that is a small difference between two large numbers
        if (f.range === 0 && f.lean === 0) world.position.set(0, -high, 0)
      }
      sunny.copy(lit.key).applyQuaternion(turn)
      film.set(view, { world, down, sun: sunny, clock: f.phase === 'count' ? f.t - (lasts(f)! - 3) : f.clock, calm: i.calm })
      const eyes = view ? film.eye : seat.eyes
      // from there one sees all of it at once, which is a little further off than the ship is
      eye.copy(eyes).applyQuaternion(back).add(view?.view === 'earth' ? p.copy(here).setLength(RADIUS + AWAY) : here)
      eye.addScaledVector(p.copy(eye).normalize(), g0)
      const above = max(2, eye.length() - RADIUS)
      site.visible = high < 60_000
      heaps.visible = high < 90_000
      const lit_ = f.phase === 'count' || f.clock > 0 ? (f.phase === 'count' ? f.t - (lasts(f)! - 3) : f.clock) : -1
      plume.tick(high < 60_000 ? lit_ : -1, 0, f.phase === 'count' || f.clock < 15 ? push(f) : 0, BELLS + high - HIGH)
      const cloud = exp(-(((high - 5400) / 700) ** 2))
      cabin.glass.opacity = 0.002 + 0.045 * (1 - ease((high - 60_000) / 200_000)) + 0.75 * cloud
      // how much of it is what it really looks like, and not what a day down there does
      const really = clamp((high - 90_000) / 1.4e6) ** 0.7
      // on the way it all turns into the light: nobody flies to a moon that is dark
      if (f.way > 0) sunny.lerp(p.copy(ahead).multiplyScalar(-0.62).addScaledVector(Y, 0.34).addScaledVector(q3.crossVectors(ahead, Y), 0.72).normalize(), ease(f.way * 1.6)).normalize()
      sunny.applyQuaternion(spin)
      const scale = min(1, 4e6 / (sqrt(2 * RADIUS * above + above * above) + 1e5))
      const share = 1 - clamp((above - 3.2e6) / 6e6)
      const upHere = p.copy(eye).normalize().clone()
      const over = upHere.clone().applyQuaternion(turn).applyQuaternion(spin)
      const deep = f.way > 0
      if (deep && !ahead.lengthSq()) ahead.copy(down).negate()
      quilt.root.visible = share > 0 && !deep
      if (quilt.root.visible) {
        if (quilt.root.parent !== scene) scene.add(quilt.root)
        const haze = lit.haze.clone().lerp(new T.Color('#9fd4ff'), really)
        quilt.mood({ haze, near: 4000 + above * 8, far: 60_000 + above * 60, hole: 0, day: lit.day, real: really, sun: lit.key, share })
        quilt.tick({ eye: eye.toArray() as V3, turn, at: eyes, scale, camera, ground: g0 }, max(0.001, seconds))
      }
      air.set(eyes, over, above, lit.day, deep ? 1 - clamp(f.way * 5) : 1, lit.haze.clone().lerp(new T.Color('#9fd4ff'), really))
      for (const { g } of homes) if (g.root.parent !== scene) scene.add(g.root)
      const way_ = between(f.way)
      const hidden = f.phase === 'turn' && f.t > lasts(f)! * 0.75
      // the earth
      earth.root.visible = above > 3.2e6 && share < 1 && !hidden
      if (earth.root.visible) {
        const dist = deep ? way_.earth + RADIUS : eye.length()
        const s = deep ? min(1, 4e6 / dist) : scale
        earth.root.position.copy(deep ? p.copy(ahead).negate().applyQuaternion(spin).multiplyScalar(dist) : p.copy(eye).negate().applyQuaternion(turn)).multiplyScalar(s).add(eyes)
        earth.root.scale.setScalar(RADIUS * s)
        earth.root.quaternion.copy(turn).premultiply(spin)
        earth.near(Math.asin(min(1, RADIUS / dist)))
        earth.clouds(clamp((above - 1.6e6) / 3e6)); earth.live(real, eyes); earth.light(sunny)
      }
      moon.root.visible = deep && !hidden
      if (moon.root.visible) {
        const dist = moonFar(f) + MOON.radius
        const s = min(1, 4e6 / dist)
        // a little off the line, so that they are never in front of one another
        p.copy(ahead).applyAxisAngle(Y, 0.1).applyQuaternion(spin).multiplyScalar(dist * s).add(eyes)
        moon.root.position.copy(p); moon.root.scale.setScalar(MOON.radius * s)
        moon.root.quaternion.setFromAxisAngle(front, 0.4).premultiply(spin).multiply(q.setFromAxisAngle(Y, 1.2 + time * (f.phase === 'cruise' ? 0.004 : 0.022)))
        moon.near(Math.asin(min(1, MOON.radius / dist))); moon.live(real, eyes); moon.light(sunny)
      }
      // the first picture has both of them in it, too small to see: what takes a moment to get ready does so while one sits down
      if (!known) for (const [n, g] of [earth, moon].entries()) { known = true; g.root.visible = true; g.root.scale.setScalar(0.01); g.root.position.copy(eyes).addScaledVector(way, 300); g.root.position.x += n; g.near(1); g.light(sunny) }
      // ---------- light, sky and stars ----------
      sun.position.copy(sunny).multiplyScalar(100)
      const dark = ease((above - 30_000) / 300_000)
      sun.intensity = PI * (lit.power + (1 - lit.power) * dark)
      sun.color.copy(lit.color).lerp(new T.Color('#fff3dc'), dark)
      disc.position.copy(sunny).multiplyScalar(8000).add(eyes)
      const night = ease((above - 60_000) / 260_000)
      for (const [m, c] of shine) m.color.set('#0b0820').lerp(c, night)
      stars.visible = night > 0
      stars.quaternion.copy(turn).premultiply(spin); stars.position.copy(eyes)

      // ---------- what falls off, and what swings away ----------
      swing.rotation.y = -1.75 * ease((f.phase === 'poll' ? (f.t - 6) / (o.short ? 0.01 : 9) : 1))
      for (const [n, s] of stages.entries()) {
        if (gone[n] >= 0) gone[n] += real
        const t = gone[n]
        s.visible = (t >= 0 && t < 26) || (!!view && n >= f.dropped)
        if (!s.visible) continue
        if (t < 0) { s.position.set(0, -mids[n], 0); s.rotation.set(0, 0, 0); continue }
        // the first one is seen from outside: it simply stays behind, and begins to turn over
        if (n === 0 && !o.short) { s.position.set(3 * t, -mids[n] - 9 * t - 5 * t * t, 0); s.rotation.set(0.05 * t * t * 0.4, 0, 0.035 * t * t); continue }
        // it is pushed to the side a little, and turns over as slowly as something that large does
        const out = 26 * t * t / (1 + t * 0.12)
        s.position.set(cabin.out.x * out * 0.95 - 60 * min(1, t), -mids[n] + 36 * t - 9 * max(0, t - 4) ** 2, cabin.out.z * out - 0.55 * out)
        s.rotation.set(0.24 * t, 0.05 * t, 0.36 * t)
      }

      if (shell) shell.visible = !!view

      // ---------- oneself ----------
      const shake = shakes(f) + dropped * 0.9
      settled += real
      seat.tick(f, max(real, 0.0001), { look: i.look, move, shake, calm: i.calm, flash: f.phase === 'count' || f.phase === 'one' || f.phase === 'two' || f.phase === 'three' ? push(f) * (f.phase === 'one' || f.phase === 'count' ? 0.9 : 0.35) : 0, sun: above > 9000 || f.phase === 'poll' || f.phase === 'ask' ? sunny : null, moon: moonFar(f), night: deep ? 0.5 : 0 })
      if (!view) { camera.position.copy(seat.eyes); seat.turn(camera, i.look, i.calm ? 0 : shake, f) }
      camera.updateMatrixWorld()

      // ---------- what one hears, and reads ----------
      humming += ((f.phase === 'float' || f.phase === 'cruise' || f.phase === 'sit' ? 1 : 0.35) - humming) * (1 - exp(-0.8 * seconds))
      const quiet = f.phase === 'float' && f.switched && f.looked > 0
      const lit_s = f.phase === 'count' ? f.t - (lasts(f)! - 3) : f.clock
      sound.rocket(i.halt ? { push: 0, inside: true, air: 0, hum: 0 }
        : view?.view === 'pad' ? { push: roars(lit_s, SPOTS.pad[2]), inside: false, air: 1, hum: 0 }
        : view?.view === 'water' ? { push: 0.8 * roars(lit_s, SPOTS.water[2]), inside: false, air: 1, hum: 0 }
        : view ? { push: 0, inside: false, air: 0, hum: 0 } : { push: push(f) * (f.phase === 'one' || f.phase === 'count' ? 1 : 0.4), inside: true, air: exp(-max(0, high - HIGH) / 42_000), hum: quiet ? 0.3 : humming })
      if ((told -= seconds) < 0) {
        told = 0.1
        const hint = view ? '' : o.short ? (f.phase !== 'turn' && time < 14 ? 'hold Space to be there already' : '')
          : f.phase === 'ask' ? (aim === 'button' ? 'E: GO' : 'The button next to your seat. E: GO')
          : f.phase.startsWith('light') ? 'E: let go of it'
          : f.phase === 'float' && !f.switched ? (aim === 'switch' ? 'E: flip it' : f.t > 9 ? 'W A S D to float. Up on the right is a switch with a light around it' : f.t > 5 ? 'W A S D to float' : '')
          : f.phase === 'float' ? (aim === 'window' ? '' : 'The window') : ''
        if (seat.says(f, hint, view ? FROM[view.view] : undefined) && heard(f)) { const who = heard(f)!.say; if (who !== called) called = who, sound.mumble(false) }
      }
    },
    dispose() {
      sound.rocket(null)
      if (begun) {
        quilt.root.removeFromParent()
        if (was) was.add(quilt.root)
        quilt.root.visible = seen
        for (const { g, parent, shown } of homes) { g.root.removeFromParent(); if (parent) parent.add(g.root); g.root.visible = shown }
        earth.clouds(1)
      }
      air.dispose(); plume.dispose()
      heaps.geometry.dispose(); heaps.material.dispose(); heaps.dispose()
      scrap(stars)
      if (!kept) cabin.dispose()
      scrap(world); for (const s of stages) scrap(s)
      paints.faces.dispose(); paints.lines.dispose()
      for (const l of [sun, sun.target, dome, all, disc, stars]) l.removeFromParent()
      disc.geometry.dispose(); disc.material.dispose()
      if (shell) { scrap(shell); shell.removeFromParent() }
      film.set(null, { world, down, sun: sunny, clock: 0, calm: true })
      if (lens) { Object.assign(camera, lens); camera.updateProjectionMatrix() }
    },
  }
}
