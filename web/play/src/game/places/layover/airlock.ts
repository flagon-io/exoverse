/** The round door of the Layover, the way in behind it, and whoever moves over when one comes in for the first time (rules/story/airlock.ts). */
import * as T from 'three'
import { airlock, ASIDE, BEFORE, INSIDE, moves, opens, told, turns } from '@/rules/story/airlock'
import { LAYOVER, QUESTS, wants } from '@/rules/story/story'
import { buildAlien } from '@/scene/people/aliens'
import { made } from '@/engine/paint/finishes'
import { hud, note } from '@/state/game'
import { still } from '@/scene/earth/land'
import { free, play, timeOf, unseen } from '@/game/moments'
import type { startSound } from '@/engine/sound/sound'
import { keep, story } from '@/state/story'
import { bar } from '@/scene/space/surface'
import { board, type Stage } from '@/game/places/towns'
import { orb } from '@/scene/kit/exoparts'
import { box, paint, Pile } from '@/scene/kit/kit'

const [STEEL, PALE, DARK, BRASS, LAMP, CARD, INK] = ['#aab3bc', '#98a2ac', '#3d4a58', '#d9a03c', '#ffc766', '#fff6d8', '#23202b'].map(paint)
/** How far it is up to the middle of the door, and how large that is. */
const [MIDDLE, R] = [8, 8.2]
/** How long somebody waits who can't see it, in seconds, before they are only told. */
const PATIENCE = 4

export function startAirlock(s: Stage, { floor, at }: { floor: number; at: number }, sound: ReturnType<typeof startSound>) {
  // two halves, which slide away behind the wall
  const halves = [-1, 1].map((k) => {
    const o = new Pile().put((q) => {
      const rim = Array.from({ length: 17 }, (_, i): [number, number] => { const a = -Math.PI / 2 + (i / 16) * Math.PI; return [k * Math.cos(a) * R, MIDDLE + Math.sin(a) * R] })
      for (const [z, c] of [[-0.35, made('plates', STEEL, { size: 3, wear: 2 })], [0.35, STEEL]] as const) for (let i = 1; i < rim.length; i++) q.triangles([[0, MIDDLE, z], [...rim[i - 1], z], [...rim[i], z]], c)
      q.triangles([[0, MIDDLE - R, -0.35], [0, MIDDLE + R, -0.35], [0, MIDDLE + R, 0.35], [0, MIDDLE - R, -0.35], [0, MIDDLE + R, 0.35], [0, MIDDLE - R, 0.35]], BRASS)
      q.line([0, MIDDLE - R, -0.36], [0, MIDDLE + R, -0.36]); q.line([0, MIDDLE - R, 0.36], [0, MIDDLE + R, 0.36])
      for (let i = 0; i < 5; i++) for (const z of [-0.75, 0.35]) { const y = 2.4 + i * 2.5; const w = Math.sqrt(R * R - 3 - (y + 1 - MIDDLE) ** 2); box(q, k > 0 ? 0.3 : -w, y, z, w - 0.3, 2, 0.4, i % 2 ? made('plates', '#8c97a4', { wear: 2 }) : PALE) }
      // what one turns it with, on the side of whoever comes in
      bar(q, [k * 1.4, MIDDLE - 2.2, 1.2], [k * 1.4, MIDDLE + 2.2, 1.2], 0.45, BRASS); for (const y of [-2.2, 2.2]) bar(q, [k * 1.4, MIDDLE + y, 0.5], [k * 1.4, MIDDLE + y, 1.2], 0.4, BRASS)
    }).build(new T.Group(), { shadow: false })
    o.position.set(0, floor, at + 1)
    s.root.add(o)
    return o
  })
  // the way in is only there for as long as one comes through it
  const way = new T.Group()
  new Pile().put((q) => {
    const [n, long] = [20, 16]
    const [shell, dark] = [made('corrugated', DARK, { size: 2, wear: 2 }), paint('#2c3643')]
    const p = (i: number, z: number): [number, number, number] => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * 9, MIDDLE + Math.sin(a) * 9, z] }
    for (let i = 0; i < n; i++) { const [a, b, c, d] = [p(i, 0.6), p(i + 1, 0.6), p(i + 1, long), p(i, long)]; q.triangles([a, b, c, a, c, d], i % 2 ? shell : dark); q.triangles([[0, MIDDLE, long], c, d], dark) }
    for (const z of [3, 6.5]) for (let i = 0; i < n; i++) bar(q, p(i, z), p(i + 1, z), 0.7, i % 4 ? STEEL : BRASS)
    box(q, -6.5, 0, 0.4, 13, 0.4, long - 1, made('plates', '#6f7883', { wear: 2 }))
  }).build(way, { shadow: false })
  new Pile().put((q) => { for (const z of [1.6, 5]) for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * Math.PI * 2; orb(q, Math.cos(a) * 8.3, MIDDLE + Math.sin(a) * 8.3, z, 0.34, LAMP, 7) } }).build(way, { lit: true })
  way.position.set(0, floor, at)
  way.visible = false
  s.root.add(way)

  // somebody from the Bureau, in the jacket that one knows, and without anything over their eyes
  const who = buildAlien('stilt', '#c79ad6', '#c9a873', undefined, (b) => {
    const tag = new T.Group()
    for (const [w, h, z, color] of [[1.1, 0.56, -0.01, INK], [1.04, 0.5, 0, CARD]] as const) tag.add(new T.Mesh(new T.PlaneGeometry(w, h).translate(0, 0, z), still(new T.MeshBasicMaterial({ color }))))
    for (const [text, high, y] of [['VISITORS’ BUREAU', 0.15, 0.13], ['STAFF', 0.25, -0.09]] as const) { const o = board(text, high, '#23202b', null); o.position.set(0, y, 0.01); tag.add(o) }
    // on the slope of the coat, on their left
    tag.position.set(-0.5, 5.2, -0.7)
    tag.rotation.set(-0.2, Math.PI + 0.34, 0, 'YXZ')
    b.body.add(tag)
  })
  const stands = { x: -ASIDE, z: 14 - BEFORE, face: Math.PI }
  who.root.position.set(stands.x, floor, stands.z)
  s.root.add(who.root)
  const over = s.own.over
  s.own.over = () => { over?.(); who.dispose() }
  const body = { o: who.root, kind: 'fixture', x: stands.x, z: stands.z, r: 1.3 }
  s.things.push(body)

  const step = QUESTS.find((q) => q.id === 'layover')!.steps[0].then!
  const { during, after } = told(step)
  /** Whether it is still to come, and for how long nothing has come of it. */
  const first = () => unseen('layover') && (wants(story(), `land:${LAYOVER.site}`) || wants(story(), 'mechanic'))
  let [coming, late, before, spoken] = [first(), 0, 0, false]
  if (coming) keep(step)
  const eyes = new T.Vector3()
  s.turns.push((seconds) => {
    if (coming) {
      if (free() && play(airlock({ floor, gate: at, all: step }, {
        locks: () => sound.clang(12),
        gives: () => sound.thump(6),
        parts: () => sound.garage(),
        greets: () => sound.mumble(false),
        // whoever skipped it is told all of it
        lands: () => note(spoken ? after : step, 'story'),
      }))) coming = false
      else if ((late += seconds) > PATIENCE) { coming = false; note(step, 'story') }
    }
    const t = timeOf('layover')
    // skipping it runs what is left of it as well, so only what was on the screen counts as said
    if (t !== null && hud().talk?.say === during[1]) spoken = true
    const apart = t === null ? 0 : opens(t)
    halves.forEach((o, i) => (o.position.x = (i ? 1 : -1) * apart * 9.4))
    way.visible = t !== null && t < INSIDE
    if (t !== null) sound.crowd(0.75 * apart + (t > 5 ? 0.3 : 0), 0)
    // they are in the way, turn around, and move over
    const [turn, aside] = t === null ? [1, 1] : [turns(t), moves(t)]
    ;[body.x, body.z] = [stands.x * aside + (1 - aside) * 0.4, stands.z]
    who.root.position.set(body.x, floor, body.z)
    const near = Math.hypot(s.me.x - body.x, s.me.z - body.z) < 24
    who.root.rotation.y = turn * (near ? Math.atan2(body.x - s.me.x, body.z - s.me.z) : stands.face)
    who.look(near && turn > 0.5 ? eyes.set(s.me.x, floor + 5.4, s.me.z) : null)
    who.tick(seconds, seconds > 0 ? Math.min(4, (Math.abs(aside - before) * ASIDE) / seconds) : 0, t !== null && turn > 0.9 && aside < 0.1)
    before = aside
  })
  /** Nobody of the crowd walks where the eyes go while it plays, nor right before it. */
  const free_ = ([x, y, z]: readonly [number, number, number]) => Math.abs(x) < 8.5 && y > floor - 3 && z > -4 && z < at
  return { keeps: () => (coming || timeOf('layover') !== null ? free_ : null) }
}
