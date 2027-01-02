/**
 * What Tilda is doing on Exo, and what comes of it: four of them at the bar, a song that everybody knows up to the same place, a ladder, and whoever has been holding
 * the handle. The words are in rules/story/encore.ts. All of it is read off the story, so whoever comes back finds it where they left it.
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { BAR, DUET, GOLD, GUARD, HAND, HELD, LET, LULL, PIER, RIVER, ROW, SEATED, SINGERS, SPOTS, type Talked, TILDA } from '@/rules/story/encore'
import type { Said } from '@/rules/story/sameroom'
import { RELIEF, TUNE } from '@/rules/story/sameroom'
import { open, past, QUESTS, stepOf, wants } from '@/rules/story/story'
import type { Steps } from '@/engine/render/warm'
import { still } from '@/scene/earth/land'
import { can } from '@/scene/kit/exoparts'
import { dress, dressAll, HOURS } from '@/scene/kit/hours'
import { box, paint, Pile, poly, say } from '@/scene/kit/kit'
import { TILDA as HER } from '@/scene/people/cast'
import { buildPerson } from '@/scene/people/person'
import { bar } from '@/scene/space/surface'
import { ask, did, speak, story } from '@/state/story'
import type { Around, Stage } from '@/game/places/towns'
import { SHOW } from './exoshow'

const { PI, atan2, cos, hypot, max, min, sin } = Math
/** Of the window up there: how high its floor is, where its middle is, and how large it is. */
const UP = { y: SPOTS.booth, z: SHOW.arch.z + 4, w: 24, d: 16 } as const
/** The crank: where its axle comes out of the wall, next to the window, and how often one pushes until it is around. */
const CRANK = { x: UP.w / 2 - 0.2, y: UP.y + 3.8, z: UP.z + 2, turns: 6 } as const
const FENCE = { r: 1400, n: 72, high: 430 } as const
type Spot = [x: number, z: number, yaw: number, y: number]
/** Somebody who faces that way, as everybody here looks to -z. */
const facing = (x: number, z: number, [a, b]: Point) => atan2(x - a, z - b)

export function* encores(s: Stage, a: Around): Steps {
  const { sound } = a
  const quest = (id: string) => QUESTS.find((q) => q.id === id)!
  /** How far somebody is in one of the four quests that happen here: -1 before it, and 99 after. */
  const step = (id: string) => (past(story(), id) ? 99 : open(story()).some((q) => q.id === id) ? stepOf(story(), quest(id)).i : -1)
  let now = { exo: -1, encore: -1, booth: -1, river: -1 }
  const look = () => { now = { exo: step('exo'), encore: step('encore'), booth: step('booth'), river: step('river') } }
  look()
  let busy = false

  // ---------- the five of them ----------
  const her = buildPerson('#fff6e2', HER, undefined, undefined, { thrifty: true })
  s.root.add(her.root)
  dressAll(her.root, new Map())
  let talks = 0
  let dark = () => {}
  const over = s.own.over
  s.own.over = () => { over?.(); her.dispose(); dark() }
  const WEAR = '#39405a'
  const guards = [
    s.someone(GUARD, 'keeper', '#8f7be0', WEAR, 0, 0, 0, ['She asked us eleven times to turn around', 'I have been on duty for a long time. I think that it is over now']),
    s.someone('The second guard', 'stilt', '#8fc98a', WEAR, 0, 0, 0, ['She knows all of our birthdays. We hadn’t told her', 'We were to bring her where it is safe. Nobody has said where that is']),
    s.someone('The third guard', 'lug', '#e8a05c', WEAR, 0, 0, 0, ['I have tried all of the peanuts', 'I had the trash can on the way here. I don’t mind it']),
  ]
  guards[0].alien.root.scale.setScalar(1.22)
  const lull = s.someone(LULL, 'angler', '#44506a', '#c9d4dc', 0, 0, 0, ['It’s larger from down here', 'I’m not used to a second chair'])
  const people = [lull, ...guards]
  const puts = (f: (typeof people)[number], [x, z, yaw, y]: Spot) => { Object.assign(f, { x, z, home: [x, z], to: [x, z] }); f.alien.root.position.set(x, y, z); if (!f.talk) f.alien.root.rotation.y = yaw; f.alien.root.visible = true }
  const away = (f: (typeof people)[number]) => { Object.assign(f, { x: 0, z: -9000, home: [0, -9000], to: [0, -9000] }); f.alien.root.visible = false }
  const AT = {
    bar: { her: [0.9, -139.4, 0, 0.3], guards: [[5.7, -139, 0.1, 0.3], [-2.6, -139, -0.1, 0.3], [-5.6, -139, -0.2, 0.3]] },
    stage: { her: [-3.4, -399.4, PI - 0.3, 5], guards: [[-9.6, -380, 0, 0], [-5, -380.4, 0, 0], [5.4, -380, 0, 0]] },
    row: { her: [-3, -380.6, 0, 0], guards: [[6.2, -380, 0, 0], [11, -380.4, 0.1, 0], [-7.6, -380, -0.1, 0]] },
  } satisfies Record<string, { her: Spot; guards: Spot[] }>
  const chat = (who: string, lines: readonly string[]) => { const long = 2 + lines.join('').length / 22; if (who === TILDA) talks = long; const f = people.find((o) => o.name === who); if (f) f.talk = long; sound.mumble(false) }
  const scene = (said: readonly Said[], then: () => void) => { const [first, ...rest] = said; if (!first) return then(); chat(...first); speak(first[0], first[1], () => scene(rest, then)) }
  /** Somebody says something, one says something back, and that is that. */
  const talk = (t: Talked, then: () => void) => { busy = true; chat(t.who, t.lines); ask(t.who, t.lines, t.options, (n) => { chat(t.who, [t.replies[n]]); speak(t.who, [t.replies[n]], () => { busy = false; then() }) }) }
  /** Something at one moment of it, and nowhere else at any other. */
  const task = (on: string, [x, z]: readonly [number, number], r: number, hint: string | (() => string), what: () => void, y?: number) => s.due(x, z, r, () => (!busy && wants(story(), on) ? (typeof hint === 'string' ? hint : hint()) : ''), () => { if (!busy && wants(story(), on)) what() }, y)
  yield

  // ---------- at the bar ----------
  for (const k of ['tilda', 'nearly', 'gun', 'up'] as const) task(`exo:${k}`, [AT.bar.her[0], AT.bar.her[1]], 10, k === 'tilda' ? 'E: Tilda' : k === 'gun' ? 'E: let Tilda have a look at your portal gun' : 'E: talk to Tilda', () => talk(BAR[k], () => { if (k === 'gun') sound.scratch(); if (k === 'up') sound.sing(293.7, 3, 0.3); did(`exo:${k}`) }))
  task('exo:guard', SPOTS.guard, 5, 'E: the largest of the guards', () => talk(BAR.guard, () => did('exo:guard')))
  // what is on the counter in front of them: four glasses, and a bowl of peanuts that gets around
  const table = new T.Group()
  new Pile().put((q) => { for (const x of [-5.4, -2.4, 1.6, 5.9]) can(q, x, 0, 0.5, 0.3, 0.75, paint('#bfe4e6'), 12, 0.36); can(q, 3.4, 0, 0.5, 0.45, 0.34, paint('#d95a43'), 14, 0.7); for (let i = 0; i < 9; i++) q.add(new T.SphereGeometry(0.12, 7, 5).scale(1, 0.8, 1.6).translate(3.4 + cos(i * 2.4) * 0.34, 0.38, 0.5 + sin(i * 2.4) * 0.34), paint('#d8a860'), 50) }).build(table)
  s.put(table, 0, -141.9, 0, 0, 4.12)
  yield

  // ---------- who hums ----------
  const asked = new Set<string>()
  const hums = (to: number, high: number) => TUNE.slice(0, to).forEach((hz, i) => s.later(i * 0.42, () => sound.sing(hz * high, 0.6, 0.55)))
  const singers = SINGERS.map((o, i) => {
    const f = s.someone(o.name, o.shape, o.skin, o.wear, o.x, o.z, 0, [o.line], facing(o.x, o.z, [0, -56]) + PI)
    if (i === 2) f.alien.root.position.y = 0
    return { o, f }
  })
  // each of them can be asked once, and then there is one fewer that hasn't been
  for (const [i, { o, f }] of singers.entries()) task('song:ask', [o.x, o.z], 6.5, () => (asked.has(o.id) ? '' : 'E: ask how the song goes on'), () => {
    busy = true
    f.talk = 6
    hums(7, [1, 1.5, 0.75][i])
    s.later(3.4, () => speak(`${o.name}. ${o.hour}`, [o.line], () => { busy = false; asked.add(o.id); did('song:ask') }))
  })

  // ---------- at the end of the pier ----------
  const bench = new T.Group()
  new Pile().put((q) => { const w = paint('#a87848'); box(q, -2.6, 1.7, -0.8, 5.2, 0.24, 1.6, w); for (const x of [-2.2, 1.9]) box(q, x, 0, -0.7, 0.3, 1.7, 1.4, paint('#5a6480')) }).build(bench)
  const [px, pz] = SPOTS.pier
  s.put(bench, px, pz, PI / 2, 0, 6)
  task('song:pier', [px - 2, pz], 6, 'E: sit down for a moment', () => {
    busy = true
    s.own.sat = { x: px, y: 7.94, z: pz, yaw: -PI / 2, lie: false, out: [px - 4, pz] }
    s.later(1.4, () => hums(7, 0.5))
    s.later(5, () => speak('Nobody', [PIER[0], PIER[1]], () => { sound.sing(98, 5, 0.5); sound.sing(147, 4.4, 0.3); s.later(2.2, () => speak('Nobody', [PIER[2]], () => { busy = false; did('song:pier') })) }))
  })

  // ---------- on the great stage ----------
  // the song itself is in exoshow.ts. What is here is what comes after it, from high up
  let [calls, said] = [0, false]
  const relief = (high = 1) => RELIEF.forEach((hz, i) => s.later(i * 0.9, () => sound.sing(hz * high, 1.3, 0.5)))
  task('song:back', SPOTS.stage, 8, 'E: hum something back', () => {
    busy = true
    relief(0.5)
    const again = () => ask('From high up', ['Two notes. The voice is out of practice, and then it waits.'], ['The same two, the high one first', 'The same two, the low one first', 'All of the song'], (n) => {
      if (n) return sound.tock(0.2), speak('From high up', ['Nothing. Then the same two notes again, a little slower.'], () => { relief(0.5); s.later(2.4, again) })
      relief()
      s.later(3, () => { busy = false; sound.clang(6); s.later(0.4, () => sound.rattle()); did('song:back') })
    })
    s.later(2.4, again)
  })
  const ladder = new T.Group()
  new Pile().put((q) => { const [rope, wood] = ['#f0e2c8', '#c98a5a'].map(paint); for (const k of [-0.9, 0.9]) bar(q, [k, 0, 0], [k, UP.y - 2, -4], 0.14, rope); for (let y = 1.2; y < UP.y - 2; y += 1.5) bar(q, [-1, y, (-4 * y) / UP.y], [1, y, (-4 * y) / UP.y], 0.2, wood) }).build(ladder, { near: [300, 900] })
  const [lx, lz] = SPOTS.ladder
  s.put(ladder, lx, lz - 3, 0, 0, 5)
  yield

  // ---------- up there ----------
  const room = new T.Group()
  const sides = new Pile()
  sides.put((q, f) => {
    const [w, d, h] = [UP.w, UP.d, 14]
    const [boards, wall, dark, brass, cream] = ['#c98a5a', '#5f6ba0', '#2b2b4c', '#e0a549', '#f1e6cf'].map(paint)
    box(q, -w / 2, -0.4, -d / 2, w, 0.4, d, boards); for (let x = -w / 2 + 1.5; x < w / 2; x += 1.5) f.line([x, 0.01, -d / 2], [x, 0.01, d / 2])
    box(q, -w / 2, 0, -d / 2 - 0.4, w, h, 0.4, wall); for (const k of [-1, 1]) box(q, k > 0 ? w / 2 : -w / 2 - 0.4, 0, -d / 2, 0.4, h, d, wall); poly(q, [[-w / 2, h, -d / 2], [w / 2, h, -d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2]], paint('#f1e6cf'))
    // in front it is open down to the desk, and one sees all of it
    box(q, -w / 2, 0, d / 2 - 2.4, w, 3, 2.4, dark, true, brass); for (const x of [-4, 4]) box(q, x - 0.3, 3, d / 2 - 0.5, 0.6, h - 3, 0.5, dark); box(q, -w / 2, h - 2.6, d / 2 - 0.5, w, 2.6, 0.5, dark)
    // a slider for each hour there is, and one of them is worn. That is the one for a certain street
    for (let i = 0; i < 22; i++) { const x = -w / 2 + 1 + i * 1.05; box(q, x - 0.06, 3, d / 2 - 2, 0.12, 0.04, 1.5, paint('#15121f'), false); box(q, x - 0.22, 3.04, d / 2 - 1.9 + ((i * 7) % 5) * 0.24, 0.44, 0.3, 0.26, i === 13 ? paint(GOLD) : cream) }
    // what somebody needs for an evening: a chair, a flask, and a pile of paper
    box(q, 9.4, 1.7, -3.2, 1.9, 0.24, 1.9, paint('#b83a5a')); for (const x of [9.5, 11]) for (const z of [-3.1, -1.6]) box(q, x, 0, z, 0.2, 1.7, 0.2, dark); box(q, 9.4, 1.9, -3.3, 1.9, 2.2, 0.2, paint('#b83a5a'))
    can(q, 9.8, 0, -6, 0.34, 1.3, paint('#2f9a93'), 14); can(q, 9.8, 1.3, -6, 0.26, 0.34, cream, 14)
    box(q, 4.6, 0, -7.4, 4, 2.6, 2.2, paint('#8a5f4a')); for (let i = 0; i < 9; i++) box(q, 5 + (i % 3) * 1.1, 2.6 + Math.floor(i / 3) * 0.16, -7 + ((i * 5) % 3) * 0.2, 0.9, 0.14, 1.2, i % 2 ? cream : paint('#fffaf0'))
    // and where the wall has been leaned against
    q.add(new T.CylinderGeometry(1.1, 1.1, 0.5, 24).rotateZ(PI / 2).translate(w / 2 - 0.2, CRANK.y - UP.y, CRANK.z - UP.z), brass, 40)
  }).build(room, { dress })
  s.put(room, 0, UP.z, 0, 0, UP.y)
  const on = (x: number, z: number) => Math.abs(x) < UP.w / 2 + 0.5 && Math.abs(z - UP.z) < UP.d / 2 + 0.5
  s.decks.push((x, z) => (on(x, z) ? [UP.y] : []))
  for (const [x, z, w, d] of [[0, UP.z - UP.d / 2 - 0.4, UP.w, 1], [0, UP.z + UP.d / 2 - 1.2, UP.w, 2.4], [-UP.w / 2 - 0.4, UP.z, 1, UP.d], [UP.w / 2 + 0.4, UP.z, 1, UP.d], [6.6, UP.z - 6.4, 4, 2.4]] as const) s.wall(x, z, w, d, UP.y + 14, 0, UP.y - 1)
  // the handle, which has worn down to fit
  const crank = new T.Group()
  new Pile().put((q) => { const [iron, grip] = ['#8a93b0', '#c98a5a'].map(paint); bar(q, [0, 0, 0], [0, 0, 1], 0.4, iron); bar(q, [0, 0, 0.9], [2.1, 0, 0.9], 0.42, iron); can(q, 0, -0.5, 0.9, 0.5, 1, iron, 14); bar(q, [2.1, 0, 0.9], [2.1, 0, 2.3], 0.34, grip) }).build(crank, { dress })
  crank.rotation.y = -PI / 2
  crank.position.set(CRANK.x, CRANK.y, CRANK.z)
  s.root.add(crank)
  yield

  // the fence, which one only sees from in here: all along the edge of everything
  const panel = (() => { const w = (2 * PI * FENCE.r) / FENCE.n; const parts: T.BufferGeometry[] = []; for (let i = 0; i < 4; i++) parts.push(new T.BoxGeometry(5, FENCE.high, 5).translate((i / 4 - 0.5) * w, FENCE.high / 2, 0)); for (const y of [0.3, 0.82]) parts.push(new T.BoxGeometry(w, 7, 4).translate(0, FENCE.high * y, 0)); return parts })()
  const pale = still(new T.MeshBasicMaterial({ color: '#dfe8ff', fog: false }))
  const rails = panel.map((g) => { const m = new T.InstancedMesh(g, pale, FENCE.n); m.frustumCulled = false; m.raycast = () => {}; s.root.add(m); return m })
  const dummy = new T.Object3D()
  dummy.rotation.order = 'YXZ'
  let lay = -1
  /** All of it, lying down as far as that: it begins in front of the window, and goes around both ways. */
  const fold = (k: number) => { if (k === lay) return; lay = k; for (let i = 0; i < FENCE.n; i++) { const by = (i / FENCE.n) * 2 * PI; const late = Math.abs(atan2(sin(by), cos(by))) / PI; const own = max(0, min(1, k * 1.9 - late * 0.9)); dummy.position.set(sin(by) * FENCE.r, 0, UP.z + cos(by) * FENCE.r); dummy.rotation.set(own * own * (PI / 2), by, 0); dummy.updateMatrix(); rails.forEach((m) => m.setMatrixAt(i, dummy.matrix)) } rails.forEach((m) => (m.instanceMatrix.needsUpdate = true)) }

  /** Whether one is up there. Nobody leaves before one does. */
  let upstairs = false
  const climbs = (up: boolean) => { upstairs = up; sound.rattle(); if (up) a.to(-4.5, UP.z - 4.4, atan2(-14, -7.5), UP.y); else a.to(lx - 2, lz - 1, PI, 5) }
  s.act(lx, lz - 1, 6, () => (busy || now.encore < 4 ? '' : 'E: climb the ladder'), () => { if (busy || now.encore < 4) return; climbs(true); if (wants(story(), 'booth:up')) s.later(1.2, () => did('booth:up')) })
  s.act(-10, UP.z + 3.4, 3.6, () => (busy ? '' : 'E: climb down'), () => { if (!busy) climbs(false) }, UP.y)
  const AT_LULL: Point = [8.4, UP.z + 0.6]
  task('booth:lull', AT_LULL, 8, 'E: listen', () => { busy = true; scene(HELD, () => { busy = false; did('booth:lull') }) }, UP.y)
  task('booth:let', AT_LULL, 8, 'E: say something', () => { busy = true; const next = (i: number) => { if (i >= LET.length) { busy = false; return void did('booth:let') } ask(LULL, [i ? LET[i - 1][1] : 'Lull looks at the handle, and then at you.'], [LET[i][0]], () => { chat(LULL, [LET[i][1]]); if (i === LET.length - 1) speak(LULL, [LET[i][1]], () => next(i + 1)); else next(i + 1) }) }; next(0) }, UP.y)
  let [turned, goal, rests] = [0, 0, 0]
  task('booth:open', AT_LULL, 8, () => (rests > 0 ? 'It turns. Wait until it has come to rest' : goal ? 'E: and a bit further, slowly' : 'E: put your hand next to theirs, and turn'), () => {
    if (rests > 0) { goal = max(0, goal - 1); rests = 1.6; sound.clang(3); return say('Too fast. Somewhere behind it somebody gets a fright, and it goes back a little') }
    goal++
    rests = 1.9
    sound.rattle()
    sound.sing(TUNE[min(goal + 1, TUNE.length - 1)] / 2, 2.2, 0.45)
    if (goal < CRANK.turns) return
    busy = true
    s.later(3.4, () => { sound.chime(true); scene(HAND, () => { busy = false; did('booth:open') }) })
  }, UP.y)
  // and down in front of it, for once
  let blink = 0
  /** How much of the light there is over the stage. The sky and the tops of the houses have their own. */
  const shine = [HOURS.hSun, HOURS.hShade].map((u) => ({ of: u.value[3], full: u.value[3].clone() }))
  const lamps = (k: number) => shine.forEach(({ of, full }) => of.copy(full).multiplyScalar(k))
  dark = () => lamps(1)
  task('booth:row', SPOTS.row, 9, 'E: sit with them for a moment', () => { busy = true; scene(ROW, () => { blink = 3.4; s.later(3.6, () => { sound.chime(false); say('The lights come on by themselves, a little late'); busy = false; did('booth:row') }) }) }, 0)
  task('land:river', [AT.row.her[0], AT.row.her[1]], 10, 'E: talk to Tilda', () => talk(SEATED, () => { sound.warp('charge'); a.go({ ...RIVER }, { tint: '#8f7be0', inside: true }) }), 0)

  s.own.marks = () => {
    const mark = (at: readonly [number, number], name: string) => [{ at: [at[0], at[1]] as Point, name }]
    if (wants(story(), 'song:ask')) return SINGERS.filter((o) => !asked.has(o.id)).map((o) => ({ at: [o.x, o.z] as Point, name: o.hour }))
    if (wants(story(), 'song:pier')) return mark(SPOTS.pier, 'The end of the pier')
    if (now.exo >= 2 && now.exo < 99) return mark(wants(story(), 'exo:guard') ? SPOTS.guard : SPOTS.bar, 'The Half Past')
    if (now.encore === 2 || now.encore === 3) return mark(SPOTS.stage, 'The great stage')
    if (now.booth >= 0 && now.booth < 99) return mark(now.booth === 4 ? SPOTS.row : SPOTS.ladder, now.booth === 4 ? 'The front row' : 'The ladder')
    return now.river === 0 ? mark(SPOTS.row, 'The front row') : []
  }

  // ---------- and how it goes on ----------
  let [count, turns] = [0, -PI / 2]
  const eyes = new T.Vector3()
  s.turns.push((dt, time) => {
    if (count++ % 12 === 0) look()
    talks = max(0, talks - dt)
    const here = now.exo >= 2 && now.river !== 99 && !(now.river > 0)
    const high = now.booth >= 1 && (now.booth < 4 || (now.booth === 4 && upstairs))
    const set = now.booth >= 4 && !high ? AT.row : now.encore >= 2 ? AT.stage : AT.bar
    const way: Spot = high ? [1.4, UP.z + 3.2, facing(1.4, UP.z + 3.2, AT_LULL), UP.y] : (set.her as Spot)
    her.root.visible = here
    her.root.position.set(way[0], way[3], way[1])
    const sits = set === AT.bar && !high
    const turn = talks > 0 ? facing(way[0], way[1], [s.me.x, s.me.z]) : way[2]
    her.root.rotation.y += atan2(sin(turn - her.root.rotation.y), cos(turn - her.root.rotation.y)) * min(1, dt * 5)
    if (here) { her.stride(dt, 0, true); if (sits) { her.root.position.y += 0.86; her.sit() } her.look(talks > 0 || high ? eyes.set(s.me.x, way[3] + 5.3, s.me.z) : null); her.talk(talks > 0) }
    guards.forEach((g, i) => (here ? puts(g, (high ? AT.stage : set).guards[i] as Spot) : away(g)))
    if (here && high) {
      // at the handle, and around to whoever speaks
      const to = busy || now.booth === 4 ? facing(...AT_LULL, [s.me.x, s.me.z]) : -PI / 2
      turns += atan2(sin(to - turns), cos(to - turns)) * min(1, dt * 3)
      puts(lull, [AT_LULL[0], AT_LULL[1], turns, UP.y])
      lull.alien.root.rotation.y = turns
    }
    else if (here && now.booth >= 4) puts(lull, [1.4, -380.6, 0, 0])
    else if (now.encore >= 4 && now.booth < 1) puts(lull, [AT_LULL[0], AT_LULL[1], -PI / 2, UP.y])
    else away(lull)
    table.visible = here && set === AT.bar
    for (const { o, f } of singers) { const there = now.encore >= 0 && now.encore < 99; if (there) puts(f, [o.x, o.z, facing(o.x, o.z, [s.me.x, s.me.z]), 0]); else away(f) }

    // somebody up there hums, and waits, and hums again
    if (wants(story(), 'song:sing') && !said && hypot(s.me.x, s.me.z + 398) < 16) { said = true; chat(TILDA, DUET); speak(TILDA, [...DUET]) }
    if (wants(story(), 'song:back') && !busy && (calls -= dt) < 0) { calls = 9; relief(0.5) }
    ladder.visible = now.encore >= 4
    room.visible = crank.visible = ladder.visible
    const open_ = now.booth >= 4 ? CRANK.turns : goal
    turned += max(-dt * 0.9, min(dt * 0.62, open_ - turned))
    if (now.booth >= 4) turned = CRANK.turns
    rests = max(0, rests - dt)
    crank.rotation.z = -(turned / CRANK.turns) * 2 * PI + sin(time * 0.9) * 0.015
    const seen = now.booth >= 1 && now.booth <= 4 && s.me.z < -250
    rails.forEach((m) => (m.visible = seen))
    if (seen) fold(turned / CRANK.turns)
    if (blink) { blink = max(0, blink - dt); lamps(blink > 1 ? 0.14 : 1 - blink * 0.86) }
  })
}
