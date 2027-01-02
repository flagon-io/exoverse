/**
 * The two ends of the avenue on Exo. To the north the great stage and the Pit in front of it, where it is always the last song. To the south
 * Backstage: every set there ever was, stacked up and still lit, since nobody told the lamps. Over all of it hangs the Booth.
 */
import * as T from 'three'
import { turned } from '@/rules/home/house'
import { dice } from '@/rules/base/rough'
import { made } from '@/engine/paint/finishes'
import { still } from '@/scene/earth/land'
import { earn, feat } from '@/state/purse'
import { TUNE } from '@/rules/story/sameroom'
import { wants } from '@/rules/story/story'
import { did, story } from '@/state/story'
import type { Corner, Solid } from '@/engine/paint/solid'
import { bar, thing } from '@/scene/space/surface'
import { type Around, pick, type Stage } from '@/game/places/towns'
import { can, hoop, orb } from '@/scene/kit/exoparts'
import { dress, glow, HOURS } from '@/scene/kit/hours'
import { box, type Draw, frame, paint, type Pile, poly, posed, say, sheet, type Sign, stranger, type Troupe, caught, later } from '@/scene/kit/kit'
import type { Steps } from '@/engine/render/warm'

export const SHOW = { z: -408, wide: 84, deep: 34, high: 5, arch: { z: -438, y: 116, r: 140 } }

export function* pit(s: Stage, { sound }: Around, p: Pile, signs: Sign[], live: Troupe): Steps {
  const { z: Z, wide, deep, high, arch } = SHOW
  const BLACK = paint('#3a3350')
  // the one who listens swims in the sky: long as a mountain range, with a lantern, and ears like sails
  const beast = new T.Group()
  const part = (draw: (q: Solid) => void) => { const o = thing(draw); o.traverse((c) => { if (c instanceof T.Mesh) dress(c.material as T.Material); if (c instanceof T.LineSegments) (c.material as T.LineBasicMaterial).fog = false }); beast.add(o); return o }
  const [skin, belly, ear] = ['#5a9ad8', '#d6ecf0', '#ff9db3'].map(paint)
  part((q) => {
    q.add(new T.SphereGeometry(6, 28, 18).scale(2.6, 1, 1.1), skin, 40)
    q.add(new T.SphereGeometry(5.7, 28, 16).scale(2.5, 0.8, 1.08).translate(0, -1.6, 0.4), belly, 40)
    q.triangles([[-14, 0.6, 0], [-22, 5, 1], [-20, 0, 0], [-14, -0.6, 0], [-20, 0, 0], [-22, -5, 1]], skin); q.line([-14, 0.6, 0], [-22, 5, 1], [-20, 0, 0], [-22, -5, 1], [-14, -0.6, 0])
    for (let i = 0; i < 5; i++) { const [x, y, z, r] = [8 + i * 1.3, 1.9 - Math.abs(i - 2) * 0.35, 5.6 - i * 0.55, 0.62 - Math.abs(i - 2) * 0.1]; orb(q, x, y, z, r, paint('#1d1526'), 12); orb(q, x - 0.18, y + 0.22, z + r * 0.8, r * 0.26, glow('#fff'), 7) }
    q.line(...Array.from({ length: 12 }, (_, i): Corner => [15 - i * 0.55, -1.2 - Math.sin(i / 3.6) * 0.5, 2.6 + i * 0.33]))
    bar(q, [11, 5, 1], [17, 10, 2], 0.25, skin)
    for (const [x, y] of [[-4, 2.5], [-1, 3.6], [-7, 1.2], [2, 2.7]]) q.add(new T.SphereGeometry(0.9, 9, 6).scale(1, 1, 0.3).translate(x, y, 5.4 - Math.abs(y - 1) * 0.35), glow('#ffe45c'), 60)
    for (let i = 0; i < 7; i++) { const x = -9 + i * 2.6; q.line([x, -4.6 - Math.sin(i * 0.5) * 0.6, 4.4], [x + 0.6, -6, 2.6]) }
  })
  const lamp = part((q) => q.add(new T.IcosahedronGeometry(1.3, 1).translate(17, 10, 2), glow('#ffe45c'), 40))
  const ears = [-1, 1].map((k) => { const o = part((q) => { q.triangles([[0, 0, 0], [-5, 8, k * 5], [2.5, 7, k * 4], [0, 0, 0], [-7, 3, k * 5], [-5, 8, k * 5]], ear); q.line([0, 0, 0], [-7, 3, k * 5], [-5, 8, k * 5], [2.5, 7, k * 4], [0, 0, 0]) }); o.position.set(4, 4.4, k * 2.4); o.scale.setScalar(0.62); return o })
  beast.scale.setScalar(27)
  s.root.add(beast)
  let [mood, loud] = [0, 0]
  s.turns.push((dt, t) => {
    loud = Math.max(0, loud - dt)
    // it lifts its ears for what it likes, and folds them for what it doesn't
    ears.forEach((o, i) => { const to = (i ? -1 : 1) * (mood < 0 ? 0.9 : mood > 0 ? -0.35 : 0.2); o.rotation.x += (to + Math.sin(t * 0.8) * 0.06 - o.rotation.x) * Math.min(1, dt * 3) })
    beast.rotation.set(Math.sin(t * 0.21) * 0.05, Math.sin(t * 0.13) * 0.12 - 0.1, Math.sin(t * 0.33) * 0.05 + (loud ? Math.sin(t * 7) * 0.02 : 0))
    beast.position.set(330 + Math.sin(t * 0.05) * 60, 560 + Math.sin(t * 0.25) * 16, -1250)
    lamp.visible = mood >= 0 || Math.sin(t * 9) > 0
  })
  yield
  // the stage, and the ring that stands around it
  p.put((q, f) => {
    const [boards, dark, red, metal] = [made('planks', '#c98458', { size: 2, wear: 1 }), paint('#6a3a52'), paint('#b83a5a'), paint('#8a84a8')]
    const [x0, z0] = [-wide / 2, Z - deep / 2]
    box(q, x0, 0, z0, wide, high, deep, dark, true, boards)
    for (let i = 0; i < 3; i++) box(q, -11, 0, Z + deep / 2 + i * 3, 22, high - (i + 1) * 1.25, 3, dark, true, boards)
    for (let i = 0; i < 21; i++) orb(q, x0 + 2 + i * 4, high - 1, Z + deep / 2 + 0.2, 0.55, glow(i % 2 ? '#ffd84a' : '#ff7ac0'), 7)
    // curtains, in as many folds as the budget had
    for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const [a, b] = [k * (wide / 2 - i * 1.7), k * (wide / 2 - (i + 1) * 1.7)]; const [u, v] = [i % 2 ? 1.2 : 0, i % 2 ? 0 : 1.2]; q.triangles([[a, high, z0 + 4 + u], [b, high, z0 + 4 + v], [b, 54, z0 + 4 + v], [a, high, z0 + 4 + u], [b, 54, z0 + 4 + v], [a, 54, z0 + 4 + u]], i % 2 ? red : paint('#d84a68')); q.line([b, high, z0 + 4 + v], [b, 54, z0 + 4 + v]) }
    box(q, x0 - 2, 52, z0 + 2, wide + 4, 6, 5, paint('#d84a68')); for (let i = 0; i < 14; i++) { const x = x0 + (i * wide) / 14; poly(q, [[x, 52, z0 + 7.1], [x + wide / 14, 52, z0 + 7.1], [x + wide / 28, 47.6, z0 + 7.1]], i % 2 ? red : paint('#ffc23a')) }
    // what makes the noise, on both sides, as high as somebody dared
    for (const k of [-1, 1]) for (let j = 0; j < 7; j++) for (let i = 0; i < 2; i++) { const [x, y, z] = [k * (wide / 2 + 6 + i * 11), j * 8.4, Z + 6 - j * 0.9 - i * 3]; box(q, x - 5, y, z - 4, 10, 8, 8, BLACK); for (const u of [-2.4, 2.4]) { q.add(new T.CylinderGeometry(2, 2, 0.3, 14).rotateX(Math.PI / 2).translate(x + u, y + 4.4, z + 4.1), paint('#6a5f8a'), 60); q.add(new T.CylinderGeometry(0.8, 0.8, 0.5, 10).rotateX(Math.PI / 2).translate(x + u, y + 4.4, z + 4.2), glow((i + j) % 2 ? '#ff5b8a' : '#4fe6ff'), 60) } }
    // the ring: trusses, and bulbs along its inner side
    const n = 56
    const on = (i: number, r: number, z: number): Corner => { const a = (i / n) * Math.PI * 2; return [Math.sin(a) * r, arch.y + Math.cos(a) * r, z] }
    for (let i = 0; i < n; i++) {
      if (on(i, arch.r, 0)[1] < -3) continue
      for (const [r, z] of [[arch.r, arch.z - 5], [arch.r, arch.z + 5], [arch.r + 11, arch.z]] as const) bar(q, on(i, r, z), on(i + 1, r, z), 1.3, metal)
      bar(q, on(i, arch.r, arch.z + 5), on(i, arch.r + 11, arch.z), 0.7, metal); f.line(on(i, arch.r, arch.z - 5), on(i + 1, arch.r, arch.z + 5)); bar(q, on(i, arch.r, arch.z - 5), on(i, arch.r + 11, arch.z), 0.7, metal)
      orb(q, ...on(i + 0.5, arch.r - 1.6, arch.z + 5), 1.7, glow(['#ffd84a', '#ff7ac0', '#4fe6ff'][i % 3]), 8)
    }
    hoop(q, 0, arch.y, arch.z + 6, arch.r - 5, '#ff4fa0', 1.2, 0, 1, 64)
    // screens, and behind them a sun that somebody painted for the last number
    for (const k of [-1, 1]) { box(q, k * 78 - 17, 22, Z - 12, 34, 22, 1.4, BLACK); sheet(q, k * 78 - 16, 23, Z - 10.5, 32, 20, glow(k < 0 ? '#5a2f9a' : '#9a2f7a')); hoop(q, k * 78, 33, Z - 10.3, 7, '#ffd84a', 0.7); for (let i = 0; i < 9; i++) sheet(q, k * 78 - 14 + i * 3.4, 24, Z - 10.2, 2, 3 + ((i * 7) % 5) * 1.6, glow(i % 2 ? '#4fe6ff' : '#ff7ac0')); for (const u of [-14, 14]) bar(q, [k * 78 + u, 0, Z - 13], [k * 78 + u, 22, Z - 13], 1.2, metal) }
    q.add(new T.CircleGeometry(30, 40).translate(0, 34, z0 + 1.4), glow('#ff9a4a'), 90); q.add(new T.CircleGeometry(23, 40).translate(0, 34, z0 + 1.7), glow('#ffd45c'), 90)
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; poly(q, [[Math.sin(a - 0.07) * 31, 34 + Math.cos(a - 0.07) * 31, z0 + 1.2], [Math.sin(a + 0.07) * 31, 34 + Math.cos(a + 0.07) * 31, z0 + 1.2], [Math.sin(a) * 50, 34 + Math.cos(a) * 50, z0 + 1.2]], glow('#ff6a5a'), false) }
    box(q, x0, high, z0, wide, 50, 1, paint('#6a2f7a'))
    // drums for more arms than most have, and a keyboard for the rest of them
    for (let i = 0; i < 7; i++) { const a = -1.3 + i * 0.43; can(q, Math.sin(a) * 6.4 - 14, high, Z - 6 - Math.cos(a) * 4, 1.5, 2.2 + (i % 2), paint(['#ffd84a', '#4fe6ff', '#ff7ac0'][i % 3]), 12); can(q, Math.sin(a) * 6.4 - 14, high + 2.2 + (i % 2), Z - 6 - Math.cos(a) * 4, 1.5, 0.2, paint('#fff3dc'), 12) } q.add(new T.CylinderGeometry(2.6, 2.6, 2.4, 18).rotateX(Math.PI / 2).translate(-14, high + 2.6, Z - 5), paint('#d84a68'), 40); for (const u of [-20, -8]) { bar(q, [u, high, Z - 8], [u, high + 6, Z - 8], 0.2, metal); can(q, u, high + 6, Z - 8, 1.8, 0.14, paint('#ffc23a'), 14) }
    box(q, 9, high + 3, Z - 8, 14, 0.8, 3, BLACK); for (let i = 0; i < 18; i++) box(q, 9.3 + i * 0.75, high + 3.8, Z - 7, 0.6, 0.14, 1.8, i % 7 % 2 ? BLACK : paint('#fffaf0'), false); for (const u of [10, 22]) bar(q, [u, high, Z - 6.5], [u, high + 3, Z - 6.5], 0.4, metal)
    bar(q, [0, high, Z + 8], [0, high + 4.6, Z + 8], 0.16, BLACK); can(q, 0, high, Z + 8, 1, 0.2, BLACK, 12); q.add(new T.SphereGeometry(0.4, 10, 7).translate(0, high + 4.9, Z + 8), paint('#d8d4e8'), 90)
    // the ground in front of it has been danced on
    for (let i = 0; i < 9; i++) { const r = 24 + i * 12; q.line(...Array.from({ length: 25 }, (_, k): Corner => { const a = ((k / 24) * 1.7 - 0.85); return [Math.sin(a) * r, 0.06, Z + deep / 2 - 8 + Math.cos(a) * r] })) }
  })
  s.floors.push({ x: 0, z: Z, w: wide, d: deep, turn: 0, y: high }, ...[0, 1, 2].map((i) => ({ x: 0, z: Z + deep / 2 + 1.5 + i * 3, w: 22, d: 3, turn: 0, y: high - (i + 1) * 1.25 })))
  s.wall(0, Z, wide, deep, high - 1.3)
  s.wall(0, Z - deep / 2 + 1, wide, 3, 54)
  for (const k of [-1, 1]) { s.wall(k * (wide / 2 + 11.5), Z + 3, 23, 12, 60); s.wall(k * (11 + (wide / 2 - 11) / 2), Z + deep / 2 + 0.3, wide / 2 - 11, 0.8, high - 0.2); s.wall(k * (wide / 2 - 8), Z - deep / 2 + 5, 16, 3, 54); s.wall(k * 78, Z - 12, 32, 3, 44) }
  s.wall(-14, Z - 6, 16, 9, high + 6); s.wall(16, Z - 6.5, 14, 3.4, high + 4)
  signs.push({ text: 'ALL', high: 34, ink: '#ffd84a', at: [-58, arch.y + arch.r - 46, arch.z + 7], most: 56 }, { text: 'HOURS', high: 34, ink: '#ffd84a', at: [64, arch.y + arch.r - 46, arch.z + 7], most: 84 }, { text: 'TONIGHT: TONIGHT', high: 4.6, ink: '#fff3dc', at: [0, 61.4, Z - deep / 2 + 7.4], most: 60 }, { text: 'THE LAST SONG', high: 3, ink: '#ffd84a', at: [-78, 40, Z - 10.1], most: 26 }, { text: 'NO ENCORE. (ENCORE)', high: 3, ink: '#ffd84a', at: [78, 40, Z - 10.1], most: 26 })
  yield
  // stands on both sides, for those who came to sit
  for (const k of [-1, 1]) {
    p.put((q, f) => { for (let j = 0; j < 7; j++) { box(q, -48, 0, -j * 4.4 - 4.4, 96, 2 + j * 2.1, 4.4, paint(j % 2 ? '#7a6aa8' : '#8f7fc0')); f.line([-48, 2.02 + j * 2.1, -j * 4.4 - 2.2], [48, 2.02 + j * 2.1, -j * 4.4 - 2.2]) } for (const x of [-48, 0, 48]) { bar(q, [x, 0, -32], [x, 34, -32], 0.9, paint('#8a84a8')); bar(q, [x, 34, -32], [x, 30, -8], 0.7, paint('#8a84a8')) } for (let i = 0; i < 12; i++) poly(q, [[-50 + i * 8.4, 35, -34], [-41.6 + i * 8.4, 35, -34], [-41.6 + i * 8.4, 30, -6], [-50 + i * 8.4, 30, -6]], paint(i % 2 ? '#d84a68' : '#fff3dc'), false) }, k * 118, 0, -330, (-k * Math.PI) / 2)
    s.wall(k * 134, -330, 32, 98, 16)
  }
  // lamps that swing about
  const heads = Array.from({ length: 10 }, (_, i) => ({ x: (i - 4.5) * 9, c: ['#ff7ac0', '#4fe6ff', '#ffd84a'][i % 3] }))
  const beams = heads.map(({ x, c }, i) => { const g = new T.CylinderGeometry(0.7, 8, 130, 10, 1, true).translate(0, -65, 0); const m = still(new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.17, depthWrite: false, side: T.FrontSide, fog: false })); const o = new T.Mesh(g, m); o.position.set(x, 104 + (i % 2) * 6, arch.z + 10); o.raycast = () => {}; s.root.add(o); return o })
  s.turns.push((_, t) => { const near = Math.hypot(s.me.x, s.me.z + 330) < 700; beams.forEach((o, i) => { o.visible = near; o.rotation.set(-0.62 + Math.sin(t * 0.5 + i * 1.3) * 0.28, 0, Math.sin(t * 0.37 + i * 0.9) * 0.55) }) })
  yield

  // ---------- one stands at the microphone, and sings ----------
  const m = still(new T.MeshBasicMaterial({ color: '#ffe45c', side: T.DoubleSide }))
  const circle = new T.Group().add(new T.Mesh(new T.TorusGeometry(1.2, 0.09, 6, 36), m), new T.Mesh(new T.TorusGeometry(1.2, 0.05, 5, 36), still(new T.MeshBasicMaterial({ color: '#ffffff' }))))
  circle.position.set(0, high + 4.9, Z + 8)
  const closing = circle.children[0]
  circle.visible = false
  s.root.add(circle)
  const [BEAT, MANY] = [0.62, 16]
  let song: { time: number; hits: number; last: number; heard: number } | null = null
  let hop = 0
  s.turns.push((dt, t) => {
    hop *= Math.exp(-8 * dt)
    HOURS.hBeat.value = song || loud ? hop : 0.12 + 0.12 * Math.sin(t * 5) ** 6
    if (!song) return
    song.time += dt
    const at = song.time / BEAT
    closing.scale.setScalar(1 + (1 - (at % 1)) * 3.2)
    if (Math.floor(at) > song.heard) { song.heard = Math.floor(at); sound.tock(song.heard % 4 ? 0.5 : 1); hop = 1 }
    if (at < MANY + 0.6) return
    const { hits } = song
    song = null
    circle.visible = false
    loud = 3
    mood = hits >= 11 ? 1 : -1
    // the first time it is a duet, and it isn't about being good at it
    if (hits >= 6 && wants(story(), 'song:sing')) { mood = 1; sound.chime(true); TUNE.slice(0, 7).forEach((hz, i) => s.later(0.8 + i * 0.5, () => { sound.sing(hz, 1.2, 0.5); sound.sing(hz / 2, 1.2, 0.7) })); feat('songs', 1); s.later(5.2, () => did('song:sing')); return }
    if (hits >= 11) { earn('prize', hits * 8); feat('songs', 1); sound.chime(true); TUNE.forEach((hz, i) => s.later(0.8 + i * 0.5, () => sound.sing(hz / 2, i === 8 ? 4 : 1.2, 0.7))); say(`The whole sky hums it back to you, and stays on the last note. Coins fall out of somewhere  +$${hits * 8}`) } else { sound.thump(16); say(hits > 5 ? `It hums along, a little flat. Once more? (${hits} of ${MANY})` : `It folds its ears and looks at a cloud instead (${hits} of ${MANY})`) }
  })
  s.act(0, Z + 9.6, 5, () => (wants(story(), 'song:back') ? '' : song ? 'E on every beat: when the ring meets the other' : 'E: sing for them'), () => {
    if (!song) { song = { time: -BEAT * 2, hits: 0, last: -9, heard: -9 }; circle.visible = true; mood = 0; loud = 1.6; return say('Everybody goes quiet. The big one turns an ear') }
    const at = song.time / BEAT
    const beat = Math.round(at)
    if (beat < 1 || beat === song.last) return
    song.last = beat
    if (Math.abs(at - beat) < 0.27) { song.hits++; mood = 1; sound.coin() } else { mood = -1; sound.clang(3) }
  })
  const LINES = ['It crossed four galaxies because somebody whistled', 'I have seen six of these. One went well', 'Clap on the two. Always on the two']
  ;(['Fan', 'Bigger fan', 'Critic', 'Somebody’s aunt', 'Fan', 'Critic'] as const).forEach((name, i) => s.someone(name, (['blob', 'block', 'squid', 'stilt', 'bowl', 'blob'] as const)[i], ['#ff9a6a', '#7ac8ff', '#8fd66a', '#d98bff', '#ffd05c', '#5fd0c0'][i], ['#c0432f', '#2f7f9a', '#5a46a0'][i % 3], (i - 2.5) * 9 + 3, Z + 34 + (i % 2) * 5, 0, LINES))
  yield
  // and everybody else, each of them a little off the beat
  const roll = dice(505)
  const fans: { i: number; x: number; y: number; z: number; face: number; lag: number; tall: number }[] = []
  const looks = Array.from({ length: 26 }, (_, i) => { const tall = i < 3 ? 13 + i : i < 7 ? 1.6 + i * 0.2 : 4.4 + roll() * 3.4; return { p: later(() => { const o = stranger(7000 + i, tall); return caught(o.alien, o.scale, false) }), tall } })
  const add = (x: number, y: number, z: number, n: number) => { const o = looks[n % looks.length]; fans.push({ i: live.add(o.p), x, y, z, face: Math.atan2(x * 0.6, 60) * (z > Z ? 1 : 0), lag: roll() * 0.5, tall: o.tall }) }
  yield
  // the tall ones at the back, as one asks them every time
  for (let i = 0; i < 74; i++) { const big = i < 3; const [a, r] = [(roll() - 0.5) * 1.75, big ? 116 + i * 7 : 40 + Math.sqrt(roll()) * 74]; const x = Math.sin(a) * r; if (Math.abs(x) < 6 && r > 30) continue; add(x, 0, Z + deep / 2 - 6 + Math.cos(a) * r, big ? i : 3 + Math.floor(roll() * 23)) }
  for (const k of [-1, 1]) for (let i = 0; i < 22; i++) { const j = Math.floor(roll() * 7); fans.push({ i: live.add(looks[7 + Math.floor(roll() * 19)].p), x: k * (120 + j * 4.4), y: 2 + j * 2.1, z: -376 + roll() * 92, face: (k * Math.PI) / 2 - k * 0.5, lag: roll(), tall: 5 }) }
  s.turns.push((_, t) => { for (const f of fans) { const up = song ? hop * (1 - f.lag * 0.4) : Math.max(0, Math.sin(t * 5 + f.lag * 2.4)) ** 3 * 0.7; live.set(f.i, f.x, f.y + up * (f.tall > 10 ? 0.5 : 1.1), f.z, f.face + Math.sin(t * 0.8 + f.lag * 9) * 0.1, 1, 0.5 + 0.5 * Math.sin(t * 5 + f.lag * 2.4), 0, Math.sin(t * 2.5 + f.lag * 3) * 0.06) } })
  for (const f of fans) if (f.y === 0) s.wall(f.x, f.z, f.tall > 10 ? 6 : 1.8, f.tall > 10 ? 6 : 1.8, f.tall)
  booth(s.root, p, signs)
}
/** The one window with no hour in it at all. Nobody goes up there, and somebody is always in. */
function booth(root: T.Object3D, p: Pile, signs: Sign[]) {
  const [y, z] = [SHOW.arch.y + SHOW.arch.r + 22, SHOW.arch.z + 4]
  // white from below, with somebody in it, and nothing at all for whoever looks out
  for (const [c, g] of [['#fbf8ff', new T.PlaneGeometry(25, 8.6).translate(0, y + 8.7, z + 9.1)], ['#15121f', new T.CircleGeometry(1.2, 20).translate(7, y + 7.4, z + 9.4)], ['#15121f', new T.PlaneGeometry(3.6, 2.4).translate(7, y + 5.6, z + 9.4)]] as const) { const o = new T.Mesh(g, still(new T.MeshBasicMaterial({ color: c, fog: false }))); o.raycast = () => {}; root.add(o) }
  p.put((q) => {
    const [white, black] = ['#fbf8ff', '#15121f'].map((c) => glow(c, 1))
    box(q, -13, y, z - 9, 26, 15, 0.5, black); for (const k of [-13, 12.5]) box(q, k, y, z - 9, 0.5, 15, 18, black); box(q, -13, y, z + 8.5, 26, 4.4, 0.5, black); box(q, -13, y + 13, z + 8.5, 26, 2, 0.5, black); box(q, -14, y + 15, z - 10, 28, 1.6, 20, white); box(q, -14, y - 1.6, z - 10, 28, 1.6, 20, white)
    for (const x of [-4, 4]) box(q, x - 0.3, y + 4.4, z + 8.8, 0.6, 8.6, 0.4, black)
    for (const k of [-1, 1]) { bar(q, [k * 12, y - 1, z], [k * 30, y - 26, z - 4], 1, white); bar(q, [k * 12, y + 16, z], [k * 12, y + 34, z], 0.5, white) }
    for (let i = 0; i < 5; i++) { const x = -10 + i * 5; q.add(new T.CylinderGeometry(1.2, 1.7, 3, 10).rotateX(0.9).translate(x, y - 3, z + 9), black, 40); q.add(new T.CircleGeometry(1.5, 12).rotateX(0.9).translate(x, y - 4.1, z + 10.4), white, 90) }
  })
  signs.push({ text: 'NO HOUR AT ALL', high: 1.6, ink: '#15121f', at: [0, y + 15.8, z + 10.1], most: 20 })
}

type Set = { name: string; wall: string; floor: string; draw: Draw }
/** Sets, each 42 wide, 22 deep and 23 high, seen through the wall that was never there. */
const SETS: Set[] = [
  { name: 'YOUR KITCHEN, FIRST MORNING', wall: '#f7dfa0', floor: '#d98a5a', draw: (q, f) => { const [wood, white, red, teal] = ['#c98a5a', '#fffaf0', '#e0523f', '#3aa8a0'].map(paint); box(q, -19, 0, -21, 26, 3.4, 4, teal, true, white); for (let i = 0; i < 6; i++) { frame(q, -18.6 + i * 4.3, 0.4, -16.9, 3.7, 2.6); box(q, -19 + i * 4.4, 8, -21, 4, 4.6, 2.4, teal) } box(q, 9, 0, -21, 6, 9.6, 5, white); f.line([9, 6, -15.9], [15, 6, -15.9]); bar(q, [14, 3, -15.7], [14, 5, -15.7], 0.24, red); sheet(q, -8, 4.6, -20.8, 7, 3.2, glow('#fff3c0')); frame(q, -8, 4.6, -20.7, 7, 3.2); can(q, 2, 2.6, -9, 4, 0.4, wood, 18); can(q, 2, 0, -9, 0.5, 2.6, wood, 8); for (const [x, z] of [[-3.4, -9], [7.4, -9], [2, -4]]) { can(q, x, 0, z, 1.1, 1.7, red, 12); } can(q, 1, 3, -9.4, 0.4, 0.8, white, 8); can(q, 3, 3, -8.4, 0.9, 0.1, white, 12); orb(q, 3, 3.1, -8.4, 0.3, glow('#ffc23a'), 8); box(q, 0.4, 3, -10.6, 1.4, 1.4, 0.7, paint('#8f7be0')); can(q, 2, 16, -9, 2.4, 1.6, red, 14, 0.6); bar(q, [2, 17.6, -9], [2, 23, -9], 0.14, wood); orb(q, 2, 16, -9, 0.9, glow('#fff0c0'), 8) } },
  { name: 'THE TRIAL', wall: '#7a4a34', floor: '#a8683a', draw: (q) => { const [w, d, g] = ['#9a5f3a', '#5a3424', '#ffc23a'].map(paint); box(q, -8, 0, -19, 16, 9, 6, w); box(q, -9, 9, -19.6, 18, 0.8, 7, d); for (const k of [-1, 1]) { box(q, k * 14 - 3, 0, -17, 6, 6, 4, w); can(q, k * 9.6, 0, -20, 1, 18, g, 10) } for (let i = 0; i < 4; i++) box(q, -16 + i * 8.6, 0, -6, 6, 3, 2, w); can(q, 3, 9.8, -16, 0.5, 0.6, d, 8); q.add(new T.CircleGeometry(3.4, 20).translate(0, 16, -20.6), g, 90) } },
  { name: 'BRIDGE OF A SHIP', wall: '#3f5f8a', floor: '#6a7a9a', draw: (q) => { const [m, k] = ['#a8b4c8', '#2f3f5f'].map(paint); q.add(new T.CircleGeometry(8, 30).translate(0, 12, -20.7), paint('#101430'), 90); hoop(q, 0, 12, -20.5, 8, '#8fe6ff', 0.6, 0, 1, 30); orb(q, 2, 11, -20.4, 3, paint('#e0905a'), 14); for (const x of [-13, 13]) { box(q, x - 4, 0, -16, 8, 4, 4, m); for (let i = 0; i < 8; i++) orb(q, x - 3 + (i % 4) * 2, 4.3, -15 + Math.floor(i / 4) * 1.6, 0.45, glow(['#ff5b5b', '#ffd84a', '#7dffb0'][i % 3]), 7) } box(q, -2.6, 0, -9, 5.2, 2, 5, k); box(q, -2.6, 2, -5, 5.2, 6, 1.2, k) } },
  { name: 'HIGH NOON', wall: '#8ac8e0', floor: '#e0b070', draw: (q) => { const [a, b, g] = ['#b0683f', '#d98a4f', '#5f9a5a'].map(paint); for (const [x, h] of [[-13, 15], [0, 18], [13, 13]]) { box(q, x - 6, 0, -20, 12, h, 1, x ? a : b); for (const k of [-3, 3]) sheet(q, x + k - 1, h - 6, -18.9, 2, 3, paint('#4a3a34')); sheet(q, x - 1.4, 0, -18.9, 2.8, 5.6, paint('#4a3a34')) } can(q, 14, 0, -7, 0.9, 8, g, 9); for (const [k, y] of [[-1, 4], [1, 5]]) { bar(q, [14, y, -7], [14 + k * 2.4, y, -7], 1, g); bar(q, [14 + k * 2.4, y, -7], [14 + k * 2.4, y + 2.4, -7], 1, g) } orb(q, -10, 1.6, -6, 1.6, paint('#c99a5a'), 8) } },
  { name: 'SIX FRIENDS AND A SOFA', wall: '#a88ad0', floor: '#8a5f4a', draw: (q) => { const [s, t] = ['#e07a3a', '#4f9a8a'].map(paint); box(q, -8, 0.6, -13, 16, 1.8, 5, s); box(q, -8, 2.4, -13, 16, 3, 1.4, s); for (const k of [-8, 6.6]) box(q, k, 2.4, -13, 1.4, 1.4, 5, s); box(q, -4, 0, -5, 8, 1.8, 3, t); sheet(q, -16, 6, -20.8, 7, 9, glow('#a8d8f0')); frame(q, -16, 6, -20.7, 7, 9); sheet(q, 11, 0, -20.8, 5, 10, t); frame(q, 12, 5, -20.6, 3, 3.4); can(q, 14, 0, -10, 0.2, 8, t, 6); q.add(new T.ConeGeometry(1.8, 2, 12, 1, true).translate(14, 8.4, -10), glow('#ffe2a0'), 40) } },
  { name: 'THE WEATHER, YESTERDAY', wall: '#4f9ad0', floor: '#d8dce8', draw: (q) => { const w = paint('#fffaf0'); poly(q, [[-15, 4, -20.6], [-3, 3, -20.6], [2, 9, -20.6], [-2, 17, -20.6], [-12, 18, -20.6], [-17, 11, -20.6]], paint('#7ac06a')); for (const [x, y] of [[-11, 12], [-5, 8]]) { orb(q, x, y, -20.2, 1.4, w, 9); orb(q, x + 1.4, y + 0.4, -20.2, 1.2, w, 9) } orb(q, -7, 15, -20.2, 1.3, glow('#ffd84a'), 10); box(q, 5, 0, -13, 12, 4, 3.4, paint('#e0523f'), true, w); for (const k of [8, 14]) can(q, k, 0, -9, 0.9, 2.6, paint('#3f5f8a'), 10) } },
  { name: 'JUNGLE (INDOORS)', wall: '#3f8a6a', floor: '#6a8a4a', draw: (q) => { const [a, b, t] = ['#4fae5a', '#8ac85a', '#8a5f3f'].map(paint); for (let i = 0; i < 6; i++) { const [x, z] = [-16 + i * 6.4, -17 + (i % 3) * 5]; bar(q, [x, 0, z], [x + 1.4, 13, z], 1, t); for (let k = 0; k < 6; k++) { const [u, v] = turned(0, 0, k * 60, [0, 5]); q.triangles([[x + 1.4, 13, z], [x + 1.4 + u * 0.6 - v * 0.2, 15, z + v * 0.6 + u * 0.2], [x + 1.4 + u, 11, z + v], [x + 1.4, 13, z], [x + 1.4 + u, 11, z + v], [x + 1.4 + u * 0.6 + v * 0.2, 14.4, z + v * 0.6 - u * 0.2]], k % 2 ? a : b) } } for (const x of [-9, 5]) { orb(q, x, 1.4, -5, 1.8, a, 8); orb(q, x + 0.6, 3.6, -5, 0.4, glow('#ffe45c'), 7); orb(q, x - 0.6, 3.6, -5, 0.4, glow('#ffe45c'), 7) } } },
  { name: 'ONE SMALL STEP, TAKE 9', wall: '#1f2038', floor: '#b8b4c0', draw: (q) => { for (let i = 0; i < 16; i++) orb(q, -19 + i * 2.5, 8 + ((i * 7) % 11) * 1.3, -20.4, 0.2, glow('#fff'), 5); orb(q, 12, 16, -20, 2.6, paint('#4f9ad0'), 14); const [g, m] = ['#ffc23a', '#d8dce8'].map(paint); q.add(new T.CylinderGeometry(3, 3.6, 4, 8).translate(-6, 6, -12), g, 30); q.add(new T.CylinderGeometry(2, 3, 3, 8).translate(-6, 9.5, -12), m, 30); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { bar(q, [-6 + a * 2.6, 5, -12 + b * 2.6], [-6 + a * 5, 0, -12 + b * 5], 0.4, g); can(q, -6 + a * 5, 0, -12 + b * 5, 1, 0.3, g, 9) } bar(q, [8, 0, -8], [8, 9, -8], 0.24, m); box(q, 8, 6, -8.1, 5, 3, 0.2, paint('#e0523f')); for (const x of [3, 13]) can(q, x, 0, -4, 1.6, 0.4, paint('#8a8698'), 12) } },
  { name: 'A VERY LONG CORRIDOR', wall: '#d8d0b8', floor: '#e0523f', draw: (q) => { for (let i = 0; i < 5; i++) { const [w, h, z] = [17 - i * 3.4, 19 - i * 3, -3 - i * 4]; for (const k of [-1, 1]) { box(q, k * w - 0.4, 0, z, 0.8, h, 0.8, paint('#8a7a5a')); if (i < 4) { sheet(q, k * (w - 1.6) - 1, 0, z - 1, 2, h * 0.6, paint(i % 2 ? '#3aa8a0' : '#8f7be0')) } } box(q, -w, h - 0.6, z, w * 2, 0.8, 0.8, paint('#8a7a5a')) } sheet(q, -1.4, 0, -20.4, 2.8, 5, glow('#ff6a5a')) } },
]
export function* backstage(s: Stage, { sound }: Around, p: Pile, signs: Sign[], live: Troupe): Steps {
  const [W, D, H, Z0] = [44, 22, 25.4, 64.4]
  const [ply, beam, rope] = [made('planks', '#c9a06c', { size: 2, wear: 1 }), paint('#8a84a0'), paint('#e8c86a')]
  let n = 0
  const xs = [-74, -28, 28, 74]
  yield
  // the wall that isn't there looks up the avenue, at whoever has just arrived
  for (let j = 0; j < 3; j++) for (const [i, x] of xs.entries()) {
    const y = j * H
    if (j === 2 && i === 2) continue
    const set = SETS[j === 0 && i === 1 ? 0 : 1 + (n++ % (SETS.length - 1))]
    p.put((q, f) => {
      const [wall, floor] = [paint(set.wall), paint(set.floor)]
      box(q, -W / 2, 0.02, -D, W, 0.5, D, floor); sheet(q, -W / 2, 0.5, -D + 0.6, W, H - 2, wall)
      for (const k of [-1, 1]) q.triangles([[k * (W / 2 - 0.4), 0.5, 0], [k * (W / 2 - 0.4), 0.5, -D + 0.6], [k * (W / 2 - 0.4), H - 2, -D + 0.6], [k * (W / 2 - 0.4), 0.5, 0], [k * (W / 2 - 0.4), H - 2, -D + 0.6], [k * (W / 2 - 0.4), H - 2, -4]], wall)
      // behind it, plywood and what holds it up
      box(q, -W / 2, 0, -D - 0.4, W, H - 1.4, 0.6, ply); for (const k of [-1, 1]) box(q, k * (W / 2 - 0.2) - 0.2, 0, -D, 0.4, H - 1.4, D - 4, ply); box(q, -W / 2, H - 1.4, -D, W, 1.4, D - 4, ply)
      for (const u of [-W / 2, 0, W / 2]) { bar(q, [u, 0, -D - 3], [u, H, -D - 3], 0.7, beam); bar(q, [u, 0, -D - 3], [u, 12, -D - 0.4], 0.4, beam) } for (let u = -W / 2; u < W / 2; u += W / 2) { bar(q, [u, H - 1, -D - 3], [u + W / 2, H - 1, -D - 3], 0.6, beam); f.line([u, 0, -D - 3], [u + W / 2, H, -D - 3]) }
      // a row of lamps along its upper edge
      bar(q, [-W / 2, H - 2.4, 1.6], [W / 2, H - 2.4, 1.6], 0.5, beam); for (let u = -15; u <= 15; u += 10) { q.add(new T.CylinderGeometry(0.6, 1.1, 2, 9).rotateX(-0.7).translate(u, H - 3.6, 1.2), paint('#4a4660'), 40); q.add(new T.CircleGeometry(0.95, 10).rotateX(2.4).translate(u, H - 4.4, 0.6), glow('#fff0c0'), 90) }
      q.stand(null); set.draw(q, f)
    }, x, y, Z0, Math.PI)
    signs.push({ text: set.name, high: 1.3, ink: '#2a2136', under: '#fff3dc', at: [x, y + H - 1, Z0 - 2.2], turn: Math.PI, most: 26 })
    // only the kitchen is meant to be walked into. The others are for looking at
    if (j === 0 && i !== 1) s.wall(x, Z0 + D / 2, W, D + 5, H * 3); else if (j === 0) { s.wall(x, Z0 + 19, W, 6, H * 3); for (const k of [-1, 1]) s.wall(x + k * 22, Z0 + D / 2, 1, D + 5, H * 3); s.wall(x - 2, Z0 + 9, 6.4, 6.4, 3); s.floors.push({ x, z: Z0 + D / 2, w: W, d: D, turn: 0, y: 0.5 }); s.wall(x, Z0 + D / 2, W, D, H * 3, 0, 18) }
  }
  // a set that is being hung just now, in the hole that is left
  const hung = live.add(posed((q) => { box(q, -10, 0, -1, 20, 15, 0.8, paint('#ff9a6a')); sheet(q, -7, 5, 0, 5, 6, glow('#bfe8f0')); sheet(q, 2, 0, 0, 4.4, 9, paint('#3aa8a0')); for (const k of [-8, 8]) bar(q, [k, 15, -0.6], [0, 30, -0.6], 0.2, rope); bar(q, [0, 30, -0.6], [0, 90, -0.6], 0.24, rope) }))
  s.turns.push((_, t) => live.set(hung, 28, 54 + Math.sin(t * 0.3) * 5, Z0 + 6, Math.PI + Math.sin(t * 0.5) * 0.16, 1))
  yield
  // the way through, behind a curtain that doesn't quite reach
  p.put((q) => { const c = ['#b83a5a', '#8f2a4a'].map(paint); for (const k of [-1, 1]) for (let i = 0; i < 2; i++) { const a = k * (5.6 - i * 1.6); poly(q, [[a, 0.6, 1], [a - k * 1.6, 0.4, 1.8], [a - k * 1.6, 24, 1.8], [a, 24, 1]], c[i]) } box(q, -6, 23, 0, 12, 3, 3, paint('#ffc23a')) }, 0, 0, Z0 - 0.4)
  signs.push({ text: 'BACKSTAGE', high: 1.9, ink: '#2a2136', at: [0, 24.4, Z0 - 0.5], turn: Math.PI, most: 11 }, { text: 'Between two shows. Please hold the next one', high: 1.3, ink: '#fff3dc', hand: true, at: [0, 28, Z0 - 0.6], turn: Math.PI, most: 12 })
  // and what lies about behind
  const roll = dice(88)
  p.put((q, f) => {
    // a hand, a moon on wheels, the leg of something, and a door to nowhere
    const [pink, moon, green, wood] = ['#f0a08a', '#ffe9a8', '#6aa85a', '#a8744f'].map(paint)
    box(q, -62, 0, 122, 16, 3, 12, wood); can(q, -54, 3, 128, 5, 12, pink, 14, 5.6); for (let i = 0; i < 4; i++) { bar(q, [-58 + i * 2.8, 15, 128], [-58.6 + i * 3.2, 25 + (i % 3) * 1.6, 127], 2.3, pink); orb(q, -58.6 + i * 3.2, 25 + (i % 3) * 1.6, 127, 1.4, pink, 9) } bar(q, [-48.6, 10, 128], [-43, 17, 126], 2.4, pink)
    q.add(new T.TorusGeometry(9, 4, 10, 24, 4.4).rotateZ(1.4).translate(42, 16, 140), moon, 40); box(q, 32, 1.4, 137, 20, 1.6, 6, wood); for (const x of [34, 50]) for (const z of [137, 143]) q.add(new T.CylinderGeometry(1.2, 1.2, 0.8, 10).rotateX(Math.PI / 2).translate(x, 1.2, z), paint('#4a4660'), 40)
    can(q, 86, 0, 150, 7, 5, green, 12, 5); can(q, 86, 5, 150, 5, 22, green, 12, 7); for (let i = 0; i < 3; i++) q.add(new T.ConeGeometry(1.6, 4, 7).rotateX(-Math.PI / 2).translate(82 + i * 4, 1.6, 142.6), paint('#fff3dc'), 20)
    box(q, -104, 0, 150, 7, 12, 0.8, paint('#3aa8a0')); frame(q, -103, 0.6, 149.9, 5, 10); box(q, -105, 0, 149.6, 1, 13, 1.6, wood); box(q, -97, 0, 149.6, 1, 13, 1.6, wood); box(q, -105, 13, 149.6, 9, 1, 1.6, wood)
    // flats in a row, that will never be finished now
    for (let i = 0; i < 12; i++) { const [x, z] = [-130 + i * 23, 176 + (i % 3) * 10]; const [w, h] = [18 + (i % 4) * 4, 26 + ((i * 5) % 4) * 9]; box(q, x - w / 2, 0, z, w, h, 0.6, ply); for (const u of [-0.3, 0.3]) { bar(q, [x + w * u, h * 0.7, z], [x + w * u, 0, z - 9], 0.5, wood); f.line([x + w * u, 0, z - 0.1], [x + w * u, h, z - 0.1]) } f.line([x - w / 2, 2, z - 0.1], [x + w / 2, h - 2, z - 0.1]) }
    for (let i = 0; i < 26; i++) { const [x, z] = [-120 + roll() * 240, 98 + roll() * 60]; if (Math.abs(x) < 12) continue; const k = 2 + roll() * 3; box(q, x, 0, z, k * 1.3, k, k, wood); f.line([x, 0, z - 0.05], [x + k * 1.3, k, z - 0.05]) }
    for (const x of [-90, -20, 60, 116]) { bar(q, [x, 0, 118], [x, 30, 118], 0.7, beam); box(q, x - 5, 30, 117, 10, 6, 1.6, beam); for (let i = 0; i < 6; i++) q.add(new T.CircleGeometry(1.2, 10).rotateY(Math.PI).translate(x - 3.2 + (i % 3) * 3.2, 31.6 + Math.floor(i / 3) * 3, 116.9), glow('#fff4d2'), 90) }
  })
  s.wall(-54, 128, 16, 12, 28); s.wall(42, 140, 24, 8, 28); s.wall(86, 150, 15, 15, 28); for (let i = 0; i < 12; i++) s.wall(-130 + i * 23, 172 + (i % 3) * 10, 18 + (i % 4) * 4, 9, 50)
  s.act(-28, Z0 + 3, 7, 'E: sit down in your kitchen', () => { sound.pour(); say(pick(['It is your kitchen. The coffee is warm. The window is painted on', 'There is a note on the fridge, in your hand: “Don’t forget”. That is all of it', 'You know which cupboard sticks. This one sticks as well', 'From here one can see where the fourth wall should be. It is a street, with you in it'])) })
  s.act(-100, 146, 6, 'E: open the door', () => { sound.door(); say(pick(['Behind it is the other side of the door', 'Somebody says “occupied”', 'A corridor, painted on. You try it anyway'])) })
  s.someone('Prop', 'block', '#c9b59a', '#5a46a0', 12, 112, 16, ['Careful with the moon. We only have the one, and it is a rental', 'Nothing gets thrown away here. It gets a second season'])
  s.someone('Whoever holds the rope', 'stilt', '#8fd66a', '#2a3f6a', 22, Z0 - 6, 0, ['I can’t talk. If I let go, that is the end of the nineteen-seventies', 'Left a bit. No, their left'], Math.PI)
}
