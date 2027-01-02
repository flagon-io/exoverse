/** One's own mailbox, which opens, and Gus, who fills it. The box itself is one of the toys on the street; this is what moves on it. */
import * as T from 'three'
import { HOME, rect, turned } from '@/rules/home/house'
import { GUS, type Letter, SMALL_TALK, waiting } from '@/rules/story/mail'
import { aside } from '@/rules/home/placing'
import type { Point } from '@/rules/home/plan'
import { wants } from '@/rules/story/story'
import { type Eyes, frontOf, homeSpot, lookedAt } from '@/scene/homes/around'
import { hud, note, setHud } from '@/state/game'
import { nest } from '@/state/me'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { GUS as HIM } from '@/scene/people/cast'
import { round } from '@/state/gus'
import { buildPerson, type Person } from '@/scene/people/person'
import type { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { deed, speak, story } from '@/state/story'
import { quiet } from '@/state/track'
import { DRAW } from '@/scene/things/toys'

const paint = (c: string) => new T.Color(c)
const DOOR = (s: Solid) => { s.prism(rect(-0.4, 0, 0.8, 0.05), 0, 0.88, paint('#d9d5c8')); s.prism(rect(-0.08, 0.05, 0.16, 0.05), 0.6, 0.7, paint('#33363f')) }
const FLAG = (s: Solid) => { s.prism(rect(-0.03, -0.05, 0.05, 0.1), 0, 0.75, paint('#b3271c')); s.prism(rect(-0.03, -0.05, 0.05, 0.42), 0.48, 0.78, paint('#e0402f')) }
const LETTERS_ = (s: Solid) => { s.prism(rect(-0.28, -0.6, 0.56, 0.9), 0.04, 0.12, paint('#fbf6e6')); s.prism(rect(-0.2, -0.5, 0.5, 0.8), 0.12, 0.17, paint('#f3d9a4')); s.prism(rect(0.05, 0.12, 0.14, 0.14), 0.17, 0.19, paint('#d5402f')) }

export type Box = { x: number; z: number; turn: number; /** Whether nobody else draws it: no map has a box anywhere near, so it is put up beside the way out of the house. */ ours?: boolean }
/** One's own mailbox: where the plan has it, or the next one on the street, or one of ours where there is no street. Null until the map is there. */
export function mailboxOf(hood: Neighborhood): Box | null {
  const h = hood.home()
  const own = HOME.plan.site.mailbox
  if (!nest() && own) { const [x, z] = turned(h.x, h.z, h.turn, own); return { x, z, turn: h.turn } }
  const at = homeSpot(hood)
  let [best, far]: [Box | null, number] = [null, 170]
  for (const c of hood.charts()) for (const p of c.fun.props) if (p.kind === 'mailbox') {
    const [x, z] = [p.x + c.at[0], p.z + c.at[1]]
    const d = Math.hypot(x - at.x, z - at.z)
    if (d < far) [best, far] = [{ x, z, turn: p.turn }, d]
  }
  if (best || hood.arrival(at.x, at.z).share < 1) return best
  const front = frontOf(hood)
  const spot = aside(front.at, front.turn, 1.6)
  return spot && { x: spot.x, z: spot.z, turn: spot.turn, ours: true }
}

export function startMail(scene: T.Scene, hood: Neighborhood, sound: ReturnType<typeof startSound>, paper: string) {
  const root = new T.Group()
  scene.add(root)
  const [door, flag, stack] = [hood.thing('mail door', DOOR), hood.thing('mail flag', FLAG), hood.thing('mail letters', LETTERS_)]
  const post = hood.thing('mailbox', DRAW.mailbox)
  root.add(door, flag, stack, post)
  let box: Box | null = null
  let look = 0
  let [ajar, open, up] = [0, false, 0]
  let aim: 'box' | 'gus' | null = null
  /** Gus on his way: along the street to the box, a moment there, and on. */
  let gus: { who: Person; at: Point; to: Point[]; wait: number; brings: string; said: boolean } | null = null
  let known = new Set(waiting(story()).map((l) => l.id))
  let talked = 0
  let begun = false

  const find = () => mailboxOf(hood)
  const near = (u: number, v: number): Point => turned(box!.x, box!.z, box!.turn, [u, v])
  function send(brings: string) {
    // there is only one of him, and somebody waits for a parcel
    if (gus || !box || round.by || round.next) return
    round.by = 'mail'
    const who = buildPerson(paper, HIM)
    const at = near(-70, -3.2)
    root.add(who.root)
    gus = { who, at, to: [near(-3, -3.2), near(1.7, 1.9), near(-3, -3.2), near(70, -3.2)], wait: 0, brings, said: false }
  }
  const leave = () => { if (!gus) return; gus.who.root.removeFromParent(); gus.who.dispose(); gus = null; round.by = null }
  /** What lies in the box by now: a letter counts once Gus was here with it. */
  const inside_ = (): Letter[] => waiting(story()).filter((l) => known.has(l.id))
  function read(l: Letter) {
    setHud({ letter: l })
    if (!deed({ do: 'read', letter: l.id })) return
    sound.step(true, false)
  }
  return {
    /** Where the story sends one, for a letter that is there or will be in a moment. */
    where: (): Point[] => (box && !quiet('mail') && wants(story(), 'mail') && waiting(story()).length ? [[box.x, box.z]] : []),
    /** Where a letter lies that nobody has to read. */
    extra: (): Point | null => (box && !wants(story(), 'mail') && inside_().length ? [box.x, box.z] : null),
    /** Where the box stands, which one may always walk up to. */
    box: () => box,
    key(code: string): boolean {
      if (hud().letter && code === 'KeyE') return setHud({ letter: null }), sound.step(true, false), true
      if (code !== 'KeyE' || !aim) return false
      if (aim === 'gus') return speak(GUS, [SMALL_TALK[talked++ % SMALL_TALK.length]]), true
      if (!open) { open = true; sound.clang(4); return true }
      const first = inside_()[0]
      if (first) read(first)
      else { open = false; sound.tock(0.6) }
      return true
    },
    hint(): { say: string; hint: string } | null {
      if (aim === 'gus') return { say: 'Gus, the mailman', hint: 'E to say hello' }
      if (aim !== 'box') return null
      const n = inside_().length
      return { say: 'Your mailbox', hint: !open ? 'E to open it' : n ? `E to read ${n > 1 ? `one of ${n} letters` : 'the letter'}` : gus && gus.to.length > 2 ? 'nothing in it yet. Gus is coming up the street' : 'empty. E to close it' }
    },
    tick(eyes: Eyes, seconds: number) {
      if ((look -= seconds) < 0) {
        look = 0.6
        box = find()
        const fresh = waiting(story()).filter((l) => !known.has(l.id))
        // what came while nobody was at home is simply there
        const seen = !!box && Math.hypot(box.x - eyes.x, box.z - eyes.z) < 220
        if (fresh.length && (!seen || !begun)) for (const l of fresh) known.add(l.id)
        else if (fresh.length && !gus) send(fresh[0].id)
        begun = true
      }
      root.visible = !!box
      const mail = inside_().length > 0
      if (mail !== hud().post) {
        setHud({ post: mail })
        if (mail && gus) note('Gus was here. The flag on your mailbox is up', 'mail')
      }
      if (!box) return
      ajar += ((open ? 1 : 0) - ajar) * (1 - Math.exp(-9 * seconds))
      up += ((mail ? 1 : 0) - up) * (1 - Math.exp(-6 * seconds))
      const a = (-box.turn * Math.PI) / 180
      const at = (o: T.Object3D, u: number, y: number, v: number) => { const [x, z] = near(u, v); o.position.set(x, y, z); o.rotation.set(0, a, 0, 'YXZ') }
      post.visible = !!box.ours
      at(post, 0, 0, 0)
      at(door, 0, 2.72, 0.85)
      door.rotation.x = ajar * 1.9
      at(flag, 0.45, 3.1, -0.3)
      flag.rotation.x = (1 - up) * 1.45
      at(stack, 0, 2.74, 0.35)
      stack.visible = mail && ajar > 0.05
      if (open && Math.hypot(box.x - eyes.x, box.z - eyes.z) > 16) { open = false; sound.tock(0.3) }
      if (gus) {
        const g = gus
        const to = g.to[0]
        const [dx, dz] = [to[0] - g.at[0], to[1] - g.at[1]]
        const far = Math.hypot(dx, dz)
        const o = g.who.root
        const close = Math.hypot(eyes.x - g.at[0], eyes.z - g.at[1]) < 9 && eyes.afoot
        const pause = g.wait > 0 || (close && hud().talk?.who === GUS)
        const pace = pause ? 0 : Math.min(5.2, far * 5 + 0.4)
        if (pace) g.at = [g.at[0] + (dx / (far || 1)) * pace * seconds, g.at[1] + (dz / (far || 1)) * pace * seconds]
        if (g.wait > 0) g.wait -= seconds
        const face = close && pause ? Math.atan2(g.at[0] - eyes.x, g.at[1] - eyes.z) : g.wait > 0 ? Math.atan2(g.at[0] - box.x, g.at[1] - box.z) : Math.atan2(-dx, -dz)
        o.rotation.y += Math.atan2(Math.sin(face - o.rotation.y), Math.cos(face - o.rotation.y)) * Math.min(1, seconds * 7)
        o.position.set(g.at[0], 0, g.at[1])
        g.who.stride(seconds, pace, true)
        if (hud().talk?.who === GUS) g.who.talk(true)
        if (far < 0.35 && !pause) {
          g.to.shift()
          if (g.to.length === 2) {
            // at the box
            g.wait = 1.6
            for (const l of waiting(story())) known.add(l.id)
            sound.clang(3)
          }
          if (!g.to.length) leave()
        }
      }
      const spots = [{ what: 'box' as const, x: box.x, y: 0, z: box.z, mid: 3.1 }, ...(gus ? [{ what: 'gus' as const, x: gus.at[0], y: 0, z: gus.at[1], mid: 4.4, reach: 9 }] : [])]
      aim = lookedAt(eyes, spots, 7.5, undefined, 0.9)?.what ?? null
    },
    shift([x, z]: Point) {
      if (box) box = { ...box, x: box.x - x, z: box.z - z }
      if (gus) { gus.at = [gus.at[0] - x, gus.at[1] - z]; gus.to = gus.to.map(([a, b]): Point => [a - x, b - z]) }
    },
    dispose() { leave(); setHud({ letter: null, post: false }); root.removeFromParent() },
  }
}
