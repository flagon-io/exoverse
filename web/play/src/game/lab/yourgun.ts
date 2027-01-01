/**
 * The day one gets a portal gun of one's own. Tilda stands at the workbench, and has hers on her belt, where it stays. She splits the one splinter of
 * blue glass there is, melts the one half, builds a gun around it while one looks on, and holds it out. It only happens once, and whoever can't watch gets it all the same.
 */
import * as T from 'three'
import type { Item } from '@/rules/home/layout'
import { turned } from '@/rules/home/house'
import type { V3 } from '@/rules/space/planets'
import { waitsFor } from '@/rules/people/voices'
import { TILDA, wants } from '@/rules/story/story'
import { BLUE, TANK } from '@/rules/things/fluids'
import { TILDA as HER } from '@/scene/people/cast'
import { buildPerson } from '@/scene/people/person'
import { shown } from '@/scene/things/guns/gun'
import { lit, type Stage } from '@/game/places/towns'
import { type Belted, belted, laid, type Offered, offered } from '@/game/hands/guns/belted'
import { take } from '@/game/hands/tools'
import { free, play, timeOf, unseen } from '@/game/moments'
import { did, hearFrom, speak, story } from '@/state/story'
import type { startSound } from '@/engine/sound/sound'
import { bar, thing } from '@/scene/space/surface'
import { paint } from '@/scene/kit/kit'

const ID = 'your-gun'
/** On the bench as it stands: where it is put together, and where she is. In feet, from the middle of the bench, and its front is +z. */
const [WORK, SHE, TOP] = [[1.5, 2.95], [2.85, 4.7], 3.2] as const
/** When what happens, in seconds. */
const [SPLITS, FIRST, WHOLE, HUMS] = [3.4, 5.6, 8.2, 9]
const GREETS = [
  'There you are. With two of them.',
  'Everybody I worked for wanted to know what one can take. You went to the far side of a door for a sock that isn’t even yours, and you brought it back.',
  'So I have been at your bench since lunch. You are getting a portal gun. No, not mine. I’m used to mine. One of your own.',
  'There is only one thing in it that one can’t buy: a splinter of blue glass, from the gate at the Office. I have exactly one. Stand back a little.',
]
const GIVES = [
  'Look at my hands. They shake these days. So you had better have your own, and look after it.',
  'It shoots blue. Blue takes you home from anywhere, and to every gate that has stamped your hand. It doesn’t run out. But a gate you have never been to won’t know you.',
  'Shoot at a wall, walk in, and pick one. My door upstairs stays open without me: I put a brick in it. Don’t move the brick.',
  'And not a word. Until lunch there was one of these. Now there are two, and that is one more than I know how to hide.',
]
const AFTER = ['Go on. Shoot something. Not the kettle.', 'Mine is a little jealous. It will get over it.', 'I made the grip a bit smaller. I looked at your mugs.']
const ease = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t) }

export function startYourGun(s: Stage, bench: Item, sound: ReturnType<typeof startSound>) {
  if (!wants(story(), 'gun:take')) return null
  const at = (u: number, v: number, y = 0): V3 => { const [x, z] = turned(bench.x, bench.z, bench.turn, [u, v]); return [x, bench.y + y, z] }
  const she = at(...SHE)
  const p = buildPerson('#fff6e2', HER)
  p.root.position.set(...she)
  s.root.add(p.root)
  s.wall(she[0], she[2], 1.5, 1.5, bench.y + 5.6, 0, bench.y)
  const hers: Belted = belted(p)
  const work = new T.Group()
  work.position.set(...at(...WORK, TOP))
  work.rotation.y = -bench.turn * (Math.PI / 180)
  s.root.add(work)
  work.add(thing((q) => { q.add(new T.BoxGeometry(2.1, 0.03, 1.3), paint('#3f8a86'), 40); q.add(new T.BoxGeometry(1.9, 0.034, 1.1), paint('#59aba5'), 40) }))

  // ---------- what it is made of, and where each of them lies until it is its turn ----------
  const steel = paint('#c3ccd4')
  const brass = paint('#d8a441')
  const bits = ([
    [[-0.78, -0.3], 0.4, (q) => q.add(new T.TorusGeometry(0.17, 0.045, 8, 14, 2.4).rotateX(Math.PI / 2), steel, 40)],
    [[-0.42, -0.36], 2.6, (q) => q.add(new T.TorusGeometry(0.17, 0.045, 8, 14, 2.4).rotateX(Math.PI / 2), steel, 40)],
    [[0.72, -0.28], 0.5, (q) => { q.add(new T.CylinderGeometry(0.12, 0.12, 0.42, 16).rotateZ(Math.PI / 2), paint('#bfe6ee'), 40); for (const k of [-1, 1]) q.add(new T.CylinderGeometry(0.135, 0.135, 0.06, 16).rotateZ(Math.PI / 2).translate(k * 0.21, 0, 0), brass, 40) }],
    [[0.7, 0.24], 1.1, (q) => { q.add(new T.BoxGeometry(0.42, 0.13, 0.2), paint('#8a5a3c'), 40); bar(q, [-0.2, 0.08, 0], [0.16, 0.08, 0], 0.04, brass) }],
    [[-0.74, 0.26], 0, (q) => { q.add(new T.TorusGeometry(0.12, 0.035, 8, 20).rotateX(Math.PI / 2), brass, 40); bar(q, [0, 0, 0], [0.1, 0, 0], 0.03, brass) }],
  ] as [[number, number], number, Parameters<typeof thing>[0]][]).map(([[x, z], turn, draw], n) => { const o = thing(draw); o.position.set(x, 0.12, z); o.rotation.y = turn; work.add(o); return { o, x, z, turn, from: FIRST + n * 0.42 } })
  // one lump of glass, in two halves that still lie together
  const halves = [-1, 1].map((k) => { const g = new T.Group(); g.add(lit((q) => q.add(new T.ConeGeometry(0.075, 0.3, 5).rotateZ(-k * (Math.PI / 2)).translate(k * 0.15, 0, 0), new T.Color(BLUE.color), 20))); work.add(g); return { g, k } })
  const ring = lit((q) => q.add(new T.TorusGeometry(0.3, 0.018, 6, 36).rotateX(Math.PI / 2), new T.Color('#dff3ff'), 40))
  ring.visible = false
  work.add(ring)
  let left = 0
  const gun = laid(() => ({ ...shown('own', [], BLUE.color, 0, 'Home')(), pour: { fluid: 'blue', color: BLUE.color, left } }))
  gun.root.rotation.set(0, Math.PI / 2, 0)
  gun.root.visible = false
  work.add(gun.root)

  let phase: 'waits' | 'plays' | 'ready' | 'done' = 'waits'
  let gives: Offered | null = null
  let [said, talks] = [0, 0]
  /** All of it is there, and she holds it out. */
  const ready = () => { if (phase === 'ready' || phase === 'done') return; phase = 'ready'; work.visible = false; gives = offered(p, 'own') }
  const builds = () => {
    phase = 'plays'
    const look = (u: number, v: number, y: number) => (): V3 => at(u, v, y)
    const plays = free() && unseen(ID) && play({
      id: ID, seconds: 13.4, still: 10.6,
      eyes: [[0.9, look(0.5, 5.1, 5.3), look(1.6, 2.9, 3.4)], [4.6, look(0.8, 4.9, 5.0), look(1.55, 2.95, 3.35)], [9.2, look(0.9, 5, 5.0), look(1.6, 2.9, 3.4)], [10.8, look(-0.2, 7, 5.5), look(2.7, 4.6, 4.7)], [12.6, look(-0.3, 7.2, 5.5), look(2.7, 4.6, 4.6)]],
      says: [[0.5, 'A stone only ever opens on its other half. That’s why they build a ring around it, and that’s why a ring goes to one place.', TILDA], [4, 'So I melted one. In a saucepan. It took me eleven years to think of that.', TILDA], [6.6, 'A tank. A grip. Two jaws, so that it has something to bite with.', TILDA], [9.3, 'There. It’s wet, so it has no other half. It goes where you point it.', TILDA]],
      cues: [[SPLITS, () => { sound.tock(1); sound.chime(true) }], ...bits.map((b): [number, () => void] => [b.from + 0.5, () => sound.clang(2)]), [WHOLE, () => sound.click()], [HUMS, () => sound.warp('charge')], [10.9, ready]],
    })
    if (!plays) ready()
  }
  /** Whether she already knows what comes next. She is right here, so nobody has to go and look for her in front of the house. */
  const more = () => waitsFor(story(), TILDA).length > 0
  const act: (typeof s.acts)[number] = {
    x: she[0], y: she[1], z: she[2], r: 6.4,
    get hint() { return phase === 'ready' ? 'E: take it' : phase === 'done' && more() ? 'E: Tilda has something to say' : 'E: talk to Tilda' },
    do() {
      if (phase === 'waits') return speak(TILDA, GREETS, builds)
      if (phase === 'ready') return speak(TILDA, GIVES, () => { if (phase !== 'ready') return; phase = 'done'; gives?.dispose(); gives = null; did('gun:take'); take('portalgun') })
      if (phase === 'done' && hearFrom(TILDA)) return
      if (phase === 'done') { talks = 2.4; sound.mumble(false); speak(TILDA, [AFTER[said++ % AFTER.length]]) }
    },
  }
  s.acts.push(act)

  return {
    /** Where she is, for whoever looks for her. */
    at: { x: she[0], y: she[1], z: she[2] },
    /** What E does as long as she has something to give. The whole bench does it then: whoever walks straight up to it means her, and not a list of parts. */
    act: () => (phase === 'done' && !more() ? null : act),
    tick(dt: number, time: number) {
      const t = timeOf(ID)
      const o = p.root
      const [fx, fz] = phase === 'plays' && t !== null && t < 10.4 ? [at(...WORK)[0], at(...WORK)[2]] : [s.me.x, s.me.z]
      const face = Math.atan2(o.position.x - fx, o.position.z - fz)
      o.rotation.y += Math.atan2(Math.sin(face - o.rotation.y), Math.cos(face - o.rotation.y)) * Math.min(1, dt * 5)
      p.stride(dt, 0, true)
      if (talks > 0) { talks -= dt; p.talk(true) }
      gives?.tick(dt)
      if (phase !== 'plays' && phase !== 'waits') return
      const k = t ?? 0
      // the glass: it hums, it cracks, and one half goes back to where it came from
      const off = ease((k - SPLITS) / 0.5) * 0.17
      const [mine, back] = [ease((k - WHOLE + 0.7) / 0.6), ease((k - SPLITS - 0.9) / 0.9)]
      for (const { g, k: side } of halves) {
        const own = side < 0
        g.visible = own ? k < WHOLE : back < 1
        g.position.set(side * off + (own ? 0.17 * mine : back * 0.9), 0.24 + Math.sin(time * 3 + side) * 0.012 * (k > SPLITS ? 1 : 0) + (own ? 0 : Math.sin(back * Math.PI) * 0.35), own ? 0 : back * 1.25)
        g.rotation.y = side * off * 1.6
        g.scale.setScalar(1 + (k > SPLITS - 1 && k < SPLITS ? Math.sin(time * 60) * 0.05 : 0))
      }
      const wave = (k - SPLITS) / 0.7
      ring.visible = wave > 0 && wave < 1
      ring.position.y = 0.24
      ring.scale.setScalar(0.4 + ease(wave) * 4)
      for (const b of bits) {
        const j = ease((k - b.from) / 0.55)
        b.o.position.set(b.x * (1 - j), 0.12 + Math.sin(j * Math.PI) * 0.4 + j * 0.12, b.z * (1 - j))
        b.o.rotation.y = b.turn + j * (Math.PI * 2 - b.turn)
        b.o.visible = k < WHOLE
      }
      gun.root.visible = k >= WHOLE
      const pop = (k - WHOLE) / 0.45
      gun.root.scale.setScalar(1.15 * (pop < 1 ? 1 + 0.22 * Math.sin(Math.max(0, pop) * Math.PI) : 1))
      gun.root.position.y = 0.3 + 0.12 * ease((k - HUMS) / 1)
      left = TANK * ease((k - HUMS) / 1.2)
      gun.tick(dt)
    },
    dispose() { gives?.dispose(); hers.dispose(); gun.dispose(); p.dispose() },
  }
}
