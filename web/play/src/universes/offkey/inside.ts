/** Offkey, under construction: a street of karaoke houses, and at the end of it the big stage, which is done, but for its curtain. One microphone is plugged in. */
import * as T from 'three'
import { rect } from '@/rules/home/house'
import { worksAt } from '@/rules/universes/works'
import { made } from '@/engine/paint/finishes'
import type { Corner } from '@/engine/paint/solid'
import { type Maker, pick } from '@/game/places/towns'
import { hoop, tube } from '@/scene/kit/exoparts'
import { box, type Draw, paint, Pile, poly, posed, say, sheet } from '@/scene/kit/kit'
import { barrier, BLACK, boards, buckets, can, CHALK, cloud, foreman, onWall, orb, rod, round, sacks, set, skeleton, slab, STEEL, YELLOW } from '@/game/places/site'

const [PINK, TEAL, PLUM, CREAM] = ['#ff5fa2', '#37cfc4', '#5a2f6e', '#fff0dc']
/** Where the stage is, its floor, and half of how wide it is. */
const STAGE = { z: -176, up: 4.5, half: 34, deep: 30 }

/** A house of which the ground floor is open for business, or would be. Its front is at z 0. */
const parlor = (w: number, wall: string, c: string, up: number): Draw => (q, f) => {
  const [plaster, trim, dark, bright] = [made('plaster', wall, { wear: 0 }), paint(CREAM), paint('#2b1f3d'), paint(c)]
  const d = 24
  box(q, -w / 2, 0, -d, w, 15, d, plaster)
  box(q, -w / 2 - 0.4, 14, -d - 0.4, w + 0.8, 1.6, d + 1.4, trim)
  // a window with a booth in it, and a padded door
  const pane = (x: number, wide: number) => { box(q, x - 0.5, 2.2, 0, wide + 1, 8.4, 0.5, trim); sheet(q, x, 2.8, 0.54, wide, 7.2, dark); poly(q, [[x + wide * 0.1, 2.8, 0.58], [x + wide * 0.32, 2.8, 0.58], [x + wide * 0.62, 10, 0.58], [x + wide * 0.4, 10, 0.58]], paint('#4a3768'), false); f.line([x + wide / 2, 2.8, 0.6], [x + wide / 2, 10, 0.6]) }
  pane(-w / 2 + 2, w / 2 - 5); pane(3.2, w / 2 - 5)
  box(q, -2.8, 0, 0, 5.6, 10.6, 0.7, trim); box(q, -2.2, 0, 0.1, 4.4, 9.6, 0.8, bright)
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) orb(q, -1.1 + i * 2.2, 1.8 + j * 2.1, 0.95, 0.2, paint(CREAM), 6)
  // an awning in stripes
  const n = Math.round(w / 2.4)
  for (let i = 0; i < n; i++) { const [a, b] = [-w / 2 + (i * w) / n, -w / 2 + ((i + 1) * w) / n]; poly(q, [[a, 13.4, 0.2], [b, 13.4, 0.2], [b, 11.4, 4], [a, 11.4, 4]], i % 2 ? bright : trim, false); poly(q, [[a, 11.4, 4], [b, 11.4, 4], [b, 10.6, 4], [a, 10.6, 4]], i % 2 ? bright : trim, false) }
  q.line([-w / 2, 13.4, 0.2], [-w / 2, 11.4, 4], [-w / 2, 10.6, 4], [w / 2, 10.6, 4], [w / 2, 11.4, 4], [w / 2, 13.4, 0.2]); q.line([-w / 2, 11.4, 4], [w / 2, 11.4, 4])
  if (up) {
    box(q, -w / 2 + 1, 15.6, -d + 1, w - 2, up * 12, d - 2, plaster, true, trim)
    for (let j = 0; j < up; j++) for (let i = 0; i < 3; i++) { const x = (i - 1) * (w / 3.4); box(q, x - 2.6, 18 + j * 12, -1, 5.2, 7, 0.5, trim); sheet(q, x - 2.1, 18.5 + j * 12, -0.46, 4.2, 6, (i + j) % 3 ? dark : paint('#ffd98a')); f.line([x, 18.5 + j * 12, -0.42], [x, 24.5 + j * 12, -0.42]) }
    box(q, -w / 2 + 0.4, 15.6 + up * 12, -d + 0.4, w - 0.8, 1.4, d - 0.8, trim)
  }
}
/** A microphone as high as a house. */
const MIKE: Draw = (q) => {
  const [grip, net] = [paint('#3a3350'), paint('#cfd2e2')]
  q.add(new T.CylinderGeometry(2, 1.2, 13, 16).translate(0, 6.5, 0), grip, 40)
  can(q, 0, 12.6, 0, 2.7, 1.4, YELLOW, 18)
  q.add(new T.SphereGeometry(3.6, 18, 12).translate(0, 16.8, 0), net, 60)
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI; q.line(...Array.from({ length: 25 }, (_, k): Corner => { const t = (k / 24) * Math.PI * 2; return [Math.cos(a) * Math.cos(t) * 3.64, 16.8 + Math.sin(t) * 3.64, Math.sin(a) * Math.cos(t) * 3.64] })) }
  for (const y of [-1.8, 0, 1.8]) { const r = Math.sqrt(3.64 ** 2 - y * y); q.line(...Array.from({ length: 25 }, (_, k): Corner => { const t = (k / 24) * Math.PI * 2; return [Math.cos(t) * r, 16.8 + y, Math.sin(t) * r] })) }
}
/** A box with a big ear in it, or rather a mouth. */
const speaker = (w: number, h: number): Draw => (q) => {
  box(q, -w / 2, 0, -2.4, w, h, 4.8, BLACK)
  q.line([-w / 2 + 0.4, 0.4, 2.44], [w / 2 - 0.4, 0.4, 2.44], [w / 2 - 0.4, h - 0.4, 2.44], [-w / 2 + 0.4, h - 0.4, 2.44], [-w / 2 + 0.4, 0.4, 2.44])
}
const cone_ = (r: number): Draw => (q) => { q.add(new T.CylinderGeometry(r, r * 0.4, 0.5, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.1), paint('#5b5670'), 40); q.add(new T.CircleGeometry(r * 0.4, 16).translate(0, 0, -0.12), paint(PINK), 40); q.add(new T.TorusGeometry(r, 0.14, 6, 24).translate(0, 0, 0.36), STEEL, 60) }

export const offkey: Maker = (s, a) => {
  const w = worksAt('offkey')!
  const b = set(s, a, w, {
    sky: {
      bands: [['#ffb36b', 0.18], ['#ff7f8f', 0.4], ['#b9569e', 0.7], ['#5c3a8f', 1]],
      until: (t) => 74 + 12 * Math.sin(t * 2 + 0.9) + 9 * Math.sin(t * 5 + 2),
      more: (q) => {
        // hills, a town that only stands on the wall, and a moon with a note on it, up to where the ladder ends
        const [far, near] = ['#8a4a86', '#5b3470'].map(paint)
        for (let i = 0; i < 90; i++) { const t = (i / 90) * Math.PI * 2; const [h, k] = [12 + ((i * 37) % 17), (Math.PI * 2) / 90]; poly(q, [onWall(t, 0, 0.6), onWall(t + k, 0, 0.6), onWall(t + k, h, 0.6), onWall(t, h, 0.6)], far, i % 2 === 0); if (i % 3) poly(q, [onWall(t + k * 0.3, 0, 1), onWall(t + k * 1.1, 0, 1), onWall(t + k * 1.1, h * 0.55, 1), onWall(t + k * 0.3, h * 0.55, 1)], near) }
        round(q, -0.62, 74, 15, paint('#ffe6a6'), { high: 80 })
        cloud(q, 0.72, 50, 11, paint('#ffc0b4')); cloud(q, -1.5, 46, 13, paint('#ffb0b0')); cloud(q, 2.2, 52, 12, paint('#ffc0b4'))
      },
    },
    sign: [-38, -27, 0.6], lunch: [38, -24], painter: 0.42,
    cones: [[-12, -36], [12, -38], [-13, -92], [13, -118], [9, -142], [-24, -8], [25, 6]],
    crew: [
      foreman('We are nearly there. We have been nearly there since March', 'I run all four sites. It is one crew. Don’t tell the others', 'The curtain left the shop on a Tuesday. Nobody said which one'),
      { name: 'Ampersand, on sound', shape: 'lug', skin: '#5fb5ad', wear: '#c0603a', lines: ['One microphone is plugged in. It is the good one. The other forty are also good, but in a box', 'I hear with my hands. So please, no clapping near me', 'There will be rooms for strangers, rooms for friends, and one with very thick walls, for my brother'] },
      { name: 'Petal', shape: 'chins', skin: '#f0c8b0', wear: '#8a2f4a', lines: ['I have a ticket for the opening. I came early', 'I shall sing something from my youth. It has eleven verses, and I know nine', 'Is that the curtain? No. That is a tea towel'] },
    ],
    scaffolds: [[-37, -112, Math.PI / 2, 4, 4], [52, -166, -0.35, 2, 5]],
    heaps: [[boards, 22, -56, 1.4, 4], [sacks, -24, -62, 0.5, 4.4], [buckets('#ff5fa2', '#37cfc4', '#ffc93a', '#5a2f6e'), 21, -88, 0.3, 2.4]],
    spots: [[-30, -152, 0.9], [30, -150, -0.9], [-60, -18, 2.6]],
  })
  const { still, shine, signs } = b

  // ---------- the street ----------
  still.put(slab(0, -76, 38, 142, made('concrete', '#c9a49c', { wear: 1 })))
  still.put(slab(0, -76, 22, 142, made('cobbles', '#8d6a86', { wear: 1, size: 1.5 }), 0.2))
  still.put((q) => { for (const k of [-1, 1]) box(q, k * 11.4 - 0.4, 0, -147, 0.8, 0.5, 142, paint('#e9cfc0')) })
  const east = -Math.PI / 2
  const west = Math.PI / 2
  /** One on either side, looking at the street. */
  const front = (x: number, z: number, wide: number, what: Draw, high: number) => { still.put(what, x, 0, z, x < 0 ? west : east); s.wall(x + Math.sign(x) * 12, z, 24, wide, high) }
  front(-20, -62, 34, parlor(34, '#d98ab0', TEAL, 1), 29)
  front(20, -66, 32, parlor(32, '#8f7fd0', PINK, 0), 15.6)
  front(-20, -112, 34, skeleton(34, 24, 3), 39)
  front(20, -112, 34, parlor(34, '#f0b27a', '#d5402f', 2), 41)
  // on the flat roof there is as much of the second floor as there was money for
  still.put(skeleton(30, 20, 1, 12), 21.6, 15.6, -66, east)
  still.put(barrier(8), -18, 0.2, -104, west); still.put(barrier(8), -18, 0.2, -118, west)
  still.put(MIKE, -30, 28.6, -62, west)
  // on the wall that one sees first, for whoever has not turned to the sign yet
  signs.push({ text: 'LOUD ROOMS', high: 4.4, ink: '#fff0dc', at: [32, 8.6, -49.9], most: 21 }, { text: 'QUIET ROOMS ON REQUEST', high: 1.7, ink: '#fff0dc', at: [32, 5, -49.9], most: 21 })
  const sign = (text: string, x: number, y: number, z: number, high: number, ink: string, most: number) => signs.push({ text, high, ink, under: '#2b1f3d', frame: ink, at: [x, y, z], turn: x < 0 ? west : east, most })
  sign('THE HIGH NOTE', -18.6, 17.8, -62, 4, '#7ff0e4', 27); sign('ROOM FOR TWO', 18.6, 17.8, -66, 4, '#ff9ac6', 26); sign('SHOWER ACOUSTICS', 18.6, 17.8, -112, 4, '#ffc27a', 29)
  signs.push({ text: 'HERE: THE HUM. BRING YOUR OWN WORDS', high: 1.8, ink: '#2a2733', under: '#fff8ea', at: [-19.2, 7, -112], turn: west, most: 24 })
  shine.put((q) => { for (const [x, z, c] of [[-14.8, -62, TEAL], [14.8, -66, PINK], [14.8, -112, '#ffb23e']] as const) tube(q, [[x, 10.4, z - 14], [x, 10.4, z + 14]], c, 0.3) })
  for (const [x, z, t, name] of [[-19, -62, west, 'the high note'], [19, -66, east, 'room for two'], [19, -112, east, 'shower acoustics']] as const) s.act(x + Math.sin(t) * 5, z, 4.6, 'E: listen at the door', () => { a.sound.mumble(true); say(pick([`Behind it somebody practices ${name === 'the high note' ? 'one note. It is not that one' : 'the bit where nobody knows the words'}`, 'It is locked. The sign says: OPEN, BUT NOT YET', 'Somebody in there is counting to four, and never gets further'])) })
  // a line of lamps over the street, of which some have come
  for (const [i, z] of [-44, -86, -134].entries()) {
    const at = (k: number): Corner => [-18 + 36 * k, 19 - 5 * Math.sin(k * Math.PI), z]
    still.put((q) => { for (let k = 0; k < 14; k++) q.line(at(k / 14), at((k + 1) / 14)); for (const x of [-18, 18]) if (i !== 1) rod(q, [x, 0, z], [x, 19.4, z], 0.5, BLACK) })
    shine.put((q) => { for (let k = 1; k < 14; k++) if ((k * 5 + i) % 4) { const [x, y] = at(k / 14); orb(q, x, y - 0.6, z, 0.5, paint(['#ffd76a', '#ff9ac6', '#7ff0e4'][k % 3]), 8) } })
  }

  // ---------- the stage ----------
  const { z: Z, up: UP, half: H, deep: D } = STAGE
  const wood = made('planks', '#c9824f', { turn: 90 })
  still.put((q, f) => {
    const [plum, cream] = [PLUM, CREAM].map(paint)
    q.prism(rect(-H, Z - D, H * 2, D), 0, UP, wood, plum)
    for (let i = 0; i < 17; i++) sheet(q, -H + 1 + i * 4, 0.7, Z + 0.05, 2.6, 3, i % 2 ? paint(PINK) : cream)
    // steps in the middle
    for (let i = 0; i < 6; i++) box(q, -6, 0, Z + i * 1.4, 12, UP - i * 0.75, 1.4, cream)
    // the arch: three ribs, one inside the other, each a shell further back
    for (const [k, r, c] of [[0, 34, PLUM], [1, 30, '#8a3f86'], [2, 26, '#c9568f']] as const) {
      const [z0, z1] = [Z - 2 - k * 7, Z - 9 - k * 7]
      const p = (t: number, out: number, z: number): Corner => [-Math.cos(t) * (r + out), UP + Math.sin(t) * (r + out) * 0.98, z]
      for (let i = 0; i < 22; i++) {
        const [t0, t1] = [i, i + 1].map((n) => (n / 22) * Math.PI)
        poly(q, [p(t0, 0, z0), p(t1, 0, z0), p(t1, 3.4, z0), p(t0, 3.4, z0)], cream, false)
        poly(q, [p(t0, 0, z0), p(t1, 0, z0), p(t1, 0, z1), p(t0, 0, z1)], paint(c), false)
        poly(q, [p(t0, 3.4, z0), p(t1, 3.4, z0), p(t1, 3.4, z1), p(t0, 3.4, z1)], paint(c), false)
        q.line(p(t0, 0, z0), p(t1, 0, z0)); q.line(p(t0, 3.4, z0), p(t1, 3.4, z0)); f.line(p(t0, 0, z0), p(t0, 0, z1))
      }
    }
    // its back: a wall with a sun of rays, that somebody finished before anything else
    const zb = Z - D + 0.6
    for (let i = 0; i < 18; i++) { const [t0, t1] = [i, i + 1].map((n) => (n / 18) * Math.PI); poly(q, [[0, UP, zb], [-Math.cos(t0) * 25, UP + Math.sin(t0) * 25, zb], [-Math.cos(t1) * 25, UP + Math.sin(t1) * 25, zb]], paint(i % 2 ? '#ffb36b' : '#ff7f8f')) }
    // the rail, with all of its rings and nothing on them but a tea towel
    rod(q, [-30, UP + 21.4, Z - 1], [30, UP + 21.4, Z - 1], 0.5, STEEL)
    for (let i = 0; i < 26; i++) { const x = -28 + (i * 56) / 25; q.add(new T.TorusGeometry(0.6, 0.12, 5, 12).rotateY(Math.PI / 2).translate(x, UP + 21, Z - 1), YELLOW, 60) }
    for (let i = 0; i < 4; i++) sheet(q, 11 + i * 1.1, UP + 16.6, Z - 1, 1.1, 3.8, i % 2 ? paint('#d5402f') : CHALK)
    q.line([11, UP + 20.4, Z - 0.96], [15.4, UP + 20.4, Z - 0.96], [15.4, UP + 16.6, Z - 0.96], [11, UP + 16.6, Z - 0.96], [11, UP + 20.4, Z - 0.96])
    // the box that the other forty are in, and a cable from the one that isn't
    box(q, 17, UP, Z - 12, 6, 3, 4, made('planks', '#b98a58')); for (let i = 0; i < 8; i++) { const x = 18 + (i % 4) * 1.3; rod(q, [x, UP + 2.6, Z - 11 + Math.floor(i / 4) * 1.6], [x + 0.3, UP + 4.2, Z - 11 + Math.floor(i / 4) * 1.6], 0.3, BLACK); orb(q, x + 0.35, UP + 4.5, Z - 11 + Math.floor(i / 4) * 1.6, 0.4, STEEL, 8) }
    const lead: Corner[] = Array.from({ length: 26 }, (_, i) => { const k = i / 25; return [k * -20 + Math.sin(k * 14) * 2 * (1 - k), UP + 0.12, Z - 9 - k * 6 + Math.sin(k * 9) * 1.6] })
    lead.slice(1).forEach((p, i) => rod(q, lead[i], p, 0.2, BLACK))
    box(q, -21.4, UP, Z - 16.4, 2.4, 2.2, 1.6, YELLOW)
    can(q, 0, UP, Z - 9, 1.3, 0.24, BLACK, 16); rod(q, [0, UP, Z - 9], [0, UP + 4.7, Z - 9], 0.2, STEEL); orb(q, 0, UP + 5.1, Z - 8.9, 0.42, paint('#cfd2e2'), 12, 1.15); can(q, 0, UP + 4.4, Z - 8.95, 0.22, 0.5, paint(PINK), 10)
  })
  for (const k of [-1, 1]) { still.put(speaker(9, 13), k * 42, 0, Z - 2, -k * 0.35); still.put(speaker(7, 8), k * 42, 13, Z - 2, -k * 0.35); s.wall(k * 42, Z - 2, 9, 6, 21, k * 20) }
  signs.push({ text: 'FRAGILE: 40 MICROPHONES', high: 0.9, ink: '#2a2733', under: '#fff8ea', at: [20, UP + 1.5, Z - 7.9], most: 5.4 })
  // one can get up there
  s.decks.push((x, z) => (Math.abs(x) < H && z < Z && z > Z - D ? [UP] : []))
  s.floors.push({ x: 0, z: Z + 4.2, w: 12, d: 8.4, turn: 180, y: UP / 2, slope: UP / 8.4 })
  s.wall(-20, Z - D / 2, 28, D, UP - 0.7); s.wall(20, Z - D / 2, 28, D, UP - 0.7); s.wall(0, Z - D / 2 - 1.5, 12, D - 3, UP - 0.9)
  s.wall(0, Z - D, H * 2, 1.6, 40)
  for (const k of [-1, 1]) s.wall(k * (H + 1), Z - 12, 4, 20, 26)

  // bulbs along the arch: every other one is lit, and then the others
  const bulbs = [0, 1].map((o) => { const g = new T.Group(); s.root.add(g); return { o, g } })
  for (const { o, g } of bulbs) for (const on of [true, false]) {
    const all: Draw = (q) => { for (let i = 0; i < 34; i++) if (i % 2 === o) { const t = ((i + 0.5) / 34) * Math.PI; q.add(new T.SphereGeometry(on ? 0.62 : 0.5, 7, 5).translate(-Math.cos(t) * 35.7, UP + Math.sin(t) * 35, Z - 1.5), paint(on ? '#fff0a8' : '#c99a6a'), 90) } }
    const m = new T.Group(); m.name = on ? 'on' : 'off'; g.add(m)
    new Pile().put(all).build(m, { lit: true })
  }
  // what the speakers have in them, which jumps when they have something to say
  const mouths: { i: number; at: [number, number, number]; turn: number; r: number }[] = []
  for (const k of [-1, 1]) for (const [y, r] of [[4, 3], [10, 2], [17, 2.4]] as const) { const t = -k * 0.35; mouths.push({ i: b.live.add(posed(cone_(r))), at: [k * 42 + Math.sin(t) * 2.4, y, Z - 2 + Math.cos(t) * 2.4], turn: t, r }) }
  let [loud, singing] = [0, 0]
  s.turns.push((dt, t) => {
    loud = Math.max(0, loud - dt * 1.6)
    singing = Math.max(0, singing - dt)
    const beat = Math.floor(t * (singing ? 5 : 0.8)) % 2
    for (const { o, g } of bulbs) for (const m of g.children) m.visible = (m.name === 'on') === (o === beat)
    for (const m of mouths) b.live.set(m.i, ...m.at, m.turn, 1 + 0.16 * loud * Math.abs(Math.sin(t * 34)))
  })
  // the only one that is plugged in. It never listens to whoever really sits there
  let busy = false
  const TRIES: [you: string, them: string, notes: number[]][] = [
    ['One, two', 'Two. One. No, wait', [262, 330, 330, 262]], ['Hello?', 'HELLO, says the left one. The right one says: who is it?', [392, 294, 392]],
    ['La', 'LA, half a note lower. They think that is the right one', [440, 415, 415]], ['Is this on', 'YES, all of the street says, and a window breaks somewhere', [523, 523, 392, 523]],
  ]
  let n = 0
  s.act(0, Z - 6.4, 5, () => (busy ? 'The speakers are thinking' : 'E: test the microphone'), () => {
    if (busy) return
    busy = true
    const [you, them, notes] = TRIES[n++ % TRIES.length]
    say(`You, into the microphone: “${you}”`)
    a.sound.tock(0.6)
    s.later(1.5, () => { singing = 3; notes.forEach((hz, i) => s.later(i * 0.34, () => { loud = 1; a.sound.sing(hz, 0.3, 0.8) })); say(`The speakers, a little late: “${them}”`) })
    s.later(4.5, () => (busy = false))
  }, UP)
  s.act(20, Z - 6, 4, 'E: look into the box', () => say('Forty microphones, and a note: DO NOT PLUG IN ALL OF THEM AGAIN'), UP)
  shine.put((q) => { hoop(q, 0, UP + 13, Z - D + 1.2, 6, '#fff0a8', 0.5); tube(q, [[2, UP + 10, Z - D + 1.4], [2, UP + 17, Z - D + 1.4], [5, UP + 15.4, Z - D + 1.4]], '#fff0a8', 0.6); orb(q, 0.8, UP + 10, Z - D + 1.4, 1.5, paint('#fff0a8'), 12, 0.8) })
  b.done()
}
