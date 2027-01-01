/**
 * Rome in the year 80, on the morning of the opening, through the black door in the lab. In there nothing is a joke. The building is famous/whole.ts, the
 * town and the crowd famous/rome80.ts, where everything is rules/places/eighty.ts, and what one does there rules/story/eightystop.ts: here it is put
 * together, and here is what moves: the people on the square, the last of the cloth, and somebody who has put down their suitcase.
 */
import * as T from 'three'
import { DEEP, whereIn, at as spotOf } from '@/rules/places/colosseum'
import { BLACK, CLOTH, GATE, LAMPS, lead, light80, LINE, ROPE, ROPE_Y, route, STAIR, TRUNK, within, YARD } from '@/rules/places/eighty'
import type { Point } from '@/rules/home/plan'
import { open, past, stepOf, UNDER, wants } from '@/rules/story/story'
import { statue } from '@/rules/story/trail'
import { addGround, air, dropLot, headroom, push, support } from '@/rules/play/walk'
import { drawBlack, leaveBlack, sill } from '@/scene/earth/famous/blackdoor'
import { dim } from '@/scene/earth/famous/colosseum-deep'
import { likeness } from '@/scene/earth/famous/likeness'
import { buildCrowd, buildSand, cheer, citizen, crowd, facing, layTown, roman, STALLS, type Wear } from '@/scene/earth/famous/rome80'
import { drawn, shaded, SPOT, startWhole } from '@/scene/earth/famous/whole'
import { still } from '@/scene/earth/land'
import { Kit } from '@/scene/earth/landmarks'
import { buildPerson } from '@/scene/people/person'
import { Site } from '@/scene/earth/roman/parts'
import { me as myself } from '@/state/me'
import { type Corner, meshOf } from '@/engine/paint/solid'
import { did, story } from '@/state/story'
import type { Maker } from './towns'
import { wishes } from '@/engine/base/wishes'
import { ink, posed, say, troupe } from '@/scene/kit/kit'

const { hypot, sin, min, max, PI, atan2, abs } = Math
/** How many are on their way in at once. */
const [WALKERS, TALKERS] = [170, 96]
const PACE = 4.4
/** How often one has to pull, and how long each of them takes. */
const [PULLS, HEAVE] = [4, 2.4]
/** What people say to each other while one walks past. Each once, and later ones are about later. */
const HEARD = {
  early: ['“Gate fifty-two? Follow the number on your clay. No, that is a crack”', '“My father saw a lake here. A lake! With a boat on it”'],
  late: ['“And at noon?” – “At noon I take the children home. You will see why. Everybody sees why”', '“They have people down there who were free last month,” somebody says, and nobody says anything for a while'],
}
/** How the sky looks behind it all: a gradient, some clouds with a flat bottom, and a sun. */
function heaven(sun: T.Vector3) {
  const m = still(new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { sun: { value: sun } },
    vertexShader: 'varying vec3 v; void main() { v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform vec3 sun; varying vec3 v;
      float dots(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(v);
        vec3 c = mix(vec3(0.68, 0.86, 0.9), vec3(0.17, 0.47, 0.76), smoothstep(0.0, 0.62, d.y));
        // clouds: a few round heaps next to each other, cut off below
        float a = atan(d.z, d.x) * 2.2281692;
        float puff = 0.0, low = 0.0, fine = length(fwidth(d)) * 0.7 + 0.0004;
        for (int k = -1; k <= 1; k++) {
          float i = floor(a) + float(k), r = dots(vec2(mod(i, 14.0), 3.0));
          float y = 0.13 + r * 0.24;
          for (int j = 0; j < 4; j++) {
            float s = dots(vec2(mod(i, 14.0), float(j) + 9.0));
            vec2 q = vec2((a - i - 0.32 - float(j) * 0.12 - r * 0.1) * 0.449, d.y - y - 0.006 * s);
            float w = fine, o = 0.022 + s * 0.028;
            float on = (1.0 - smoothstep(o - w, o + w, length(q))) * step(0.3, r) * smoothstep(-w, w, q.y + 0.012);
            puff = max(puff, on); low = max(low, on * (1.0 - smoothstep(o * 0.1 - w, o * 0.1 + w, q.y)));
          }
        }
        c = mix(c, mix(vec3(1.0, 0.98, 0.93), vec3(0.76, 0.86, 0.92), low), puff);
        float s = length(d - sun);
        float w = fwidth(s);
        c = mix(c, vec3(1.0, 0.95, 0.72), 0.4 * (1.0 - smoothstep(0.075 - w, 0.075 + w, s)));
        c = mix(c, vec3(1.0, 0.99, 0.9), 1.0 - smoothstep(0.042 - w, 0.042 + w, s));
        gl_FragColor = vec4(c, 1.0);
      }`,
  }))
  const o = new T.Mesh(new T.SphereGeometry(20_000, 32, 20), m)
  o.renderOrder = -60
  o.frustumCulled = false
  return new T.Group().add(o)
}

export const eighty: Maker = function* (s, a) {
  const { sound, eyes } = a
  /** There is one door at a time: behind the lift, and once there is something to take back, close to where they work in stone. */
  const twice = past(story(), 'opening')
  const door = BLACK[twice ? 'forum' : 'lift']
  const feet = () => eyes().y! - (5.4 * wishes().tall) / 5.8
  // ---------- what one stands on, and bumps into ----------
  s.decks.push((x, z) => { const y = support(x + SPOT.x, z, feet()); return y > -100 ? [y] : [] })
  // the stairs in there are steep: whoever is wider than at home would get stuck on them
  s.pushes.push((x, z, y, wide) => { const w = { x: x + SPOT.x, y, z }; push(w, () => false, min(wide, 0.62)); return within(w.x - SPOT.x, w.z) })
  const g = (door.turn * PI) / 180
  const front = (d: number): Point => [door.at[0] - sin(g) * d, door.at[1] + Math.cos(g) * d]
  const [bx, bz] = front(4.2)
  s.own.begin = { x: bx, y: door.y, z: bz, yaw: facing([0, 0], [-sin(g), Math.cos(g)]) }
  s.own.quiet = 'Not here. Fifty thousand people are watching'
  s.own.keep = 'You have been told not to touch anything'
  s.own.clear = ([x, y, z], [dx, dy, dz], most) => { for (let far = 0.6; far < most; far += 0.5) if (!air(x + dx * far + SPOT.x, y + dy * far, z + dz * far)) return max(0, far - 0.9); return most }

  // ---------- paint ----------
  const lines = ink(0.75, 70, 1100)
  const lot = yield* startWhole(s.root, { faces: still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), lines })
  const outside = shaded(still(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })))
  const { kits, blocks } = yield* layTown()
  yield
  /** What stands in the building, and knows how dark it is there. */
  const inside = (draw: (k: Kit) => void) => {
    const k = new Kit()
    draw(k)
    blocks.push(...k.blocks)
    const all = k.s.arrays()
    const [body, pen] = meshOf(all, lot.paint, lines) as [T.Mesh, T.LineSegments]
    body.geometry.setAttribute('room', new T.BufferAttribute(dim(all, light80, true), 2))
    const o = new T.Group().add(body, pen)
    s.root.add(o)
    return o
  }
  const town = new T.Group()
  for (const k of kits) { town.add(...meshOf(k.s.arrays(), outside, lines)); yield }
  s.root.add(town)
  s.sky.push(heaven(new T.Vector3(0.56, 0.68, 0.47).normalize()))
  const ajar = inside((k) => drawBlack(k, door, door.y, twice))
  yield
  const sand = inside(buildSand)
  const lamps = inside((k) => { const [clay, iron] = ['#c4714a', '#4a4550'].map((c) => new T.Color(c)); for (const [x, z, y] of LAMPS) { k.bar([x, y + 0.5, z], [x, y + 4.4, z], 0.1, iron); k.drum(x, z, 0.62, y - 0.3, y + 0.16, clay, 8, 0.5); k.bar([x + 0.4, y - 0.05, z], [x + 1.1, y + 0.08, z], 0.32, clay); k.box(x, z, 0.8, 0.8, y + 4.3, y + 4.6, iron) } })
  const flames = new T.Mesh((() => { const k = new Kit(); for (const [x, z, y] of LAMPS) { k.s.add(new T.ConeGeometry(0.17, 0.66, 6).translate(x + 1.06, y + 0.52, z), new T.Color('#ffb53d'), 180); k.s.add(new T.ConeGeometry(0.09, 0.36, 5).translate(x + 1.06, y + 0.42, z), new T.Color('#fff3c0'), 180) } const { points, colors } = k.s.arrays(); return new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(points, 3)).setAttribute('color', new T.BufferAttribute(colors, 3)) })(), still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  s.root.add(flames)
  // the one with the chisel makes what one has told them so far, which is always the last thing one wants
  const state = statue(story())
  inside((k) => {
    if (state === 1 || state === 2) return likeness(k, [YARD.at[0], YARD.at[1]], YARD.turn, state, myself()?.looks)
    const y = new Site(k, YARD.at, YARD.turn)
    const [marble, trim] = ['#fbf4e6', '#e2d0ab'].map((c) => new T.Color(c))
    y.slab(-3, 3, -3, 3, 0, 1, trim); y.slab(-2.2, 2.2, -2, 2, 1, 9.6, marble); y.slab(-1.6, 1.2, -1.6, 1.4, 9.6, 11, marble)
  })
  yield
  addGround('eighty town', blocks, SPOT)
  s.root.traverse((o) => { if (o instanceof T.Mesh && o !== flames && !(o.material instanceof T.ShaderMaterial)) o.receiveShadow = true })

  // ---------- everybody ----------
  yield
  const { rows, real } = crowd()
  const seats = buildCrowd(rows)
  s.root.add(seats.mesh)
  // those next to the aisles don't move, but for their heads and hands
  const sitting = new T.Group()
  s.root.add(sitting)
  const near = troupe(sitting, real.length * 2, { near: [30, 110], dress: (m) => shaded(m) })
  const both: number[][] = []
  for (const { n } of real) { const w = citizen(n); both.push([near.add(posed(roman(w, 0, 'sits'))), near.add(posed(roman(w, 0, 'cheers')))]); yield }
  near.build()
  yield
  const placed = (up: boolean) => { real.forEach(({ x, y, z, yaw, n }, i) => { const t = citizen(n).tall!; near.set(both[i][0], x, y, z, yaw + (n % 5 - 2) * 0.09, up ? 0 : t); near.set(both[i][1], x, y, z, yaw, up ? t : 0) }); near.moved() }
  placed(false)
  let stood = false
  const walking = new T.Group()
  s.root.add(walking)
  const crew = troupe(walking, WALKERS + TALKERS + LINE.length + 6, { near: [40, 170], dress: (m) => shaded(m) })
  const wears = (n: number) => citizen(n + 400)
  const [go, talk]: number[][] = [[], []]
  for (let i = 0; i < WALKERS; i++) { go.push(crew.add(posed(roman(wears(i), 1), roman(wears(i), -1)))); yield }
  for (let i = 0; i < TALKERS; i++) { talk.push(crew.add(posed(roman(wears(i + 70))))); yield }
  const queue = LINE.slice(0, -1).map((_, i) => crew.add(posed(roman(wears(i + 130)))))
  const GROOM: Wear = { tunic: '#8f7a55', skin: '#a97650', hair: '#2f2a2b', tall: 1 }
  const rakes = Array.from({ length: 4 }, () => crew.add(posed((q, f) => { roman(GROOM)(q, f); const k = Object.assign(new Kit(), { s: q }); const wood = new T.Color('#a9713f'); k.bar([0.5, 4.2, -0.4], [0.7, 0.15, -3.6], 0.13, wood); k.bar([-0.3, 0.14, -3.6], [1.7, 0.14, -3.6], 0.18, wood) })))
  yield
  crew.build()
  yield
  const roll = s.roll
  /** From under the porticus over the square, through an arch and into the dark: which bay they come from, which they want, and how far they are. */
  const SIDES = [[3, 28], [35, 46], [62, 77.4]] as const
  const FROM = -143
  const INTO = 42
  type Trip = { u: number; v: number; t: number; pace: number; aside: number; step: number }
  const way = ({ u, v }: Pick<Trip, 'u' | 'v'>, t: number): Point => { const e = min(1, t / 0.72); const k = e * e * (3 - 2 * e); return spotOf(u + (v - u) * k, FROM + (INTO - FROM) * t) }
  // little groups that wait for somebody who is always late, and what else one walks around
  const groups = Array.from({ length: Math.ceil(TALKERS / 3) }, (_, i) => { const u = i < 24 ? 62.3 + i * 0.66 : 5 + ((i - 24) * 48) / 10; return spotOf(u, -20 - ((i * 37) % 84)) }).filter((p) => !STALLS.some((q) => hypot(spotOf(...q)[0] - p[0], spotOf(...q)[1] - p[1]) < 11) && !LINE.some((q) => hypot(q[0] - p[0], q[1] - p[1]) < 9))
  const around: [Point, number][] = [...STALLS.map((q): [Point, number] => [spotOf(...q), 8]), ...groups.map((p): [Point, number] => [p, 4.6]), ...LINE.map((p): [Point, number] => [p, 2.6]), ...Array.from({ length: 80 }, (_, i): [Point, number] => [spotOf(i, -59.5), 2.2])]
  const free = (o: Pick<Trip, 'u' | 'v'>) => { for (let t = 0.05; t < 0.78; t += 0.012) { const [x, z] = way(o, t); if (around.some(([p, r]) => hypot(p[0] - x, p[1] - z) < r)) return false } return true }
  const trip = (first: boolean): Trip => {
    for (let n = 0; ; n++) {
      // most of them want in on the side where one is
      const [from, to] = roll() < 0.78 ? SIDES[2] : SIDES[roll() < 0.6 ? 0 : 1]
      const u = from + roll() * (to - from)
      const v = Math.floor(max(from, min(to, u + (roll() - 0.5) * 14))) + 0.5
      if (n < 12 && !free({ u, v })) continue
      return { u, v, t: first ? roll() : 0, pace: PACE * (0.8 + roll() * 0.45), aside: 0, step: roll() * 6 }
    }
  }
  const trips: Trip[] = []
  for (let i = 0; i < go.length; i++) { trips.push(trip(true)); if (!(i % 20)) yield }
  talk.forEach((id, i) => { const [x, z] = groups[((i / 3) | 0) % groups.length]; const t = ((i % 3) / 3) * PI * 2 + ((i / 3) | 0); const p: Point = [x + sin(t) * 2.2, z + Math.cos(t) * 2.2]; crew.set(id, ...([p[0], 0, p[1]] as Corner), facing(p, [x, z]), wears(i + 70).tall) })
  queue.forEach((id, i) => crew.set(id, LINE[i][0], 0, LINE[i][1], facing(LINE[i], i ? LINE[i - 1] : spotOf(GATE + 0.5, 0)) + (i % 3 - 1) * 0.2, wears(i + 130).tall))
  const rake = (t: number) => rakes.forEach((id, i) => { const o = (i / 4) * PI * 2 + t * 0.028; const r = 0.86 - (i % 2) * 0.3; const p: Point = [Math.cos(o) * 134 * r, sin(o) * 77 * r]; crew.set(id, p[0], 0.12, p[1], facing(p, [-sin(o) * 134 + p[0], Math.cos(o) * 77 + p[1]]) + sin(t * 1.6 + i) * 0.22) })

  // ---------- the last piece of the cloth ----------
  const behind = (on: string) => { const q = open(story()).find((o) => o.id === 'opening'); return q ? stepOf(story(), q).i > q.steps.findIndex((o) => o.on.includes(on)) : past(story(), 'opening') }
  let pulled = behind('eighty:sail') ? PULLS : 0
  drawn.value = pulled / PULLS
  cheer.value = 0
  let ah = 0
  const sail = () => wants(story(), 'eighty:sail') && pulled < PULLS && drawn.value >= pulled / PULLS - 0.004
  s.act(ROPE[0], ROPE[1], 5, () => (pulled ? `E: pull (${pulled} of ${PULLS})` : 'E: take hold of the rope'), () => {
    if (!sail()) return
    pulled++
    sound.scratch()
    say(['Somebody calls the time. Everybody leans back at once', 'It is heavier than it looks, and it looks heavy', 'Your hands know now what a rope is', 'Once more, all of you'][pulled - 1])
  }, ROPE_Y)
  const pull = s.acts.pop()!
  // they come down from the ring over the front of the gallery, one for everybody who pulls, and what is left of each lies next to its post
  inside((k) => {
    const [hemp, wood, dark] = ['#d9b26a', '#a9713f', '#7a4a30'].map((c) => new T.Color(c))
    for (const u of [68.5, 69.5, 72.5, 73.5, 74.5]) {
      const [[x, z], [a, b], [c, d], [e, g]] = [spotOf(u, 47.4), spotOf(u, 50.9), spotOf(u, CLOTH.to), spotOf(u + 0.12, 46)]
      k.drum(x, z, 0.5, 74, 76.6, wood, 8, 0.86); k.drum(x, z, 0.7, 76.6, 77, dark, 8)
      k.wire([[c, CLOTH.low, d], [(a + c) / 2, 121, (b + d) / 2], [a, 97.6, b], [x, 76.4, z]], 0.22, hemp)
      for (const y of [75.4, 75.75, 76.1]) k.drum(x, z, 0.64, y, y + 0.28, hemp, 8)
      for (let n = 0; n < 3; n++) k.drum(e, g, 1.1 - n * 0.24, 74 + n * 0.2, 74.22 + n * 0.2, hemp, 12)
    }
  })

  // ---------- somebody with a suitcase ----------
  /** The same number as the one in the line today: see row in rules/story/stops.ts. */
  const who = buildPerson('#fff6e2', ((47 % 89) + 1) / 91)
  s.root.add(who.root)
  const they = { x: TRUNK[0] + 2.4, y: DEEP, z: TRUNK[1] + 2.6, yaw: 0.6, on: null as null | ReturnType<typeof route>, i: 0, back: 0 }
  const last = LINE.at(-1)!
  const arrived = () => behind('eighty:follow')
  if (arrived()) Object.assign(they, { x: last[0], y: 0, z: last[1] })
  function leaves(seconds: number, x: number, y: number, z: number) {
    const off = hypot(they.x - x, they.z - z) + abs(they.y - y) * 2
    let pace = 0
    if (arrived()) { const to = facing([they.x, they.z], LINE.at(-2)!); they.yaw += atan2(sin(to - they.yaw), Math.cos(to - they.yaw)) * min(1, seconds * 4) }
    else if (wants(story(), 'eighty:follow')) {
      if (!they.on && off < 26) { they.on = route([they.x, they.z, they.y], [last[0], last[1], 0]); say('Somebody puts down a suitcase, looks at it, and walks off without it') }
      if (they.on) {
        const goal = they.on[they.i]
        const [dx, dz] = [goal[0] - they.x, goal[1] - they.z]
        const left = hypot(dx, dz)
        they.back = max(0, they.back - seconds)
        // they wait, without knowing for what
        if (off > 46) they.back = 0.5
        const to = they.back ? facing([they.x, they.z], [x, z]) : atan2(-dx, -dz)
        they.yaw += atan2(sin(to - they.yaw), Math.cos(to - they.yaw)) * min(1, seconds * 5)
        if (!they.back) {
          pace = min(off < 16 ? 7.4 : 5.6, left / max(seconds, 1e-3))
          const k = left ? (pace * seconds) / left : 0
          they.x += dx * k; they.z += dz * k
          if (left < 0.6) { they.i++; if (they.i === 5 || they.i === 11) they.back = 2.2 }
          const under = support(they.x + SPOT.x, they.z, they.y, 1.6)
          they.y += ((under > -100 ? under : they.y) - they.y) * min(1, seconds * 12)
        }
        if (they.i >= they.on.length) {
          they.on = null
          did('eighty:follow')
          s.later(1.6, () => { bell(); say('Somewhere under the seats a bell begins to ring. That is your hour') })
        }
      }
    }
    who.root.visible = arrived() || wants(story(), 'eighty:follow')
    who.root.position.set(they.x, they.y, they.z)
    who.root.rotation.y = they.yaw
    who.stride(seconds, pace, true)
  }
  const bell = () => { for (const t of [0, 1.5, 3]) s.later(t, () => sound.sing(174, 3, 1.4)) }
  const block = spotOf(GATE + 0.5, 163)
  /** Tilda comes along the second time, and not before. */
  const second = wants(story(), 'mess:both')
  const finished = () => wants(story(), 'mess:hush') || (!second && wants(story(), 'mess:both'))
  s.own.lead = (me, to) => {
    if (finished()) return [lead([me[0], me[2], me[1]], [door.at[0], door.at[1], door.y])]
    // which of the blocks it is one has to read; how one gets there, one is carried along
    const rows: [number, number, number][] = wants(story(), 'eighty:seat') && hypot(me[0] - block[0], me[2] - block[1]) > 34 ? [[...block, 12]] : []
    if (!to.length && !rows.length) return to
    const [x, z, y = 0] = wants(story(), 'eighty:follow') ? [they.x, they.z, they.y] : to[0] ?? rows[0]
    return [lead([me[0], me[2], me[1]], [x, z, y])]
  }

  // ---------- and out again ----------
  const home = () => { if (wants(story(), 'eighty:out')) did('eighty:out'); leaveBlack(); a.go(UNDER, { tint: '#0b0a10', inside: true }) }
  const by = sill(door, twice)
  s.act(door.at[0], door.at[1], 4.4, 'E: go back to your lab', home, door.y)

  let [here, quiet, told] = [0, 9, 0]
  s.turns.push((seconds, time) => {
    const e = eyes()
    const [x, z, y] = [e.x, e.z, feet()]
    const [, d] = whereIn(x, z)
    s.roof(max(headroom(x + SPOT.x, z, y, 99) + y + 0.45, y + 6.5))
    const down = lot.tick(x, e.y!, z)
    const seated = !down && (d > 30 || y > 30)
    seats.mesh.visible = sitting.visible = sand.visible = seated
    // from the rows one sees nothing of the town, as there is a wall around all of it
    town.visible = !down && (d < 52 || y > 73)
    walking.visible = !down
    lamps.visible = flames.visible = down || x > STAIR.x0 - 60
    ajar.visible = twice || lamps.visible
    flames.scale.y = 1 + 0.004 * sin(time * 11)
    // ---------- the people outside ----------
    if (walking.visible) {
      trips.forEach((o, i) => {
        o.t += (o.pace * seconds) / 190
        if (o.t >= 1) Object.assign(o, trip(false))
        const [p, q] = [way(o, o.t), way(o, min(1, o.t + 0.01))]
        o.step += o.pace * seconds * 1.35
        // nobody walks through anybody
        const [dx, dz] = [p[0] - x, p[1] - z]
        const near = hypot(dx, dz)
        const side = near < 4 && y < 3 ? (4 - near) * 0.8 : 0
        o.aside += (side - o.aside) * min(1, seconds * 5)
        const l = near || 1
        crew.set(go[i], p[0] + (dx / l) * o.aside, 0.1 + abs(sin(o.step)) * 0.09, p[1] + (dz / l) * o.aside, facing(p, q), o.t > 0.985 ? 0 : wears(i).tall, 0.5 + 0.5 * sin(o.step))
      })
      rake(time)
      crew.moved()
    }
    // ---------- the cloth ----------
    const to = pulled / PULLS
    if (drawn.value < to) {
      drawn.value = min(to, drawn.value + seconds / HEAVE / PULLS)
      if (drawn.value >= 1) {
        ah = 6
        did('eighty:sail')
        s.later(7, () => { [quiet, told] = [0, 0] })
      }
    }
    if (ah > 0) ah -= seconds
    cheer.value += ((ah > 0 ? min(1, ah / 2) : 0) - cheer.value) * min(1, seconds * 3)
    if (cheer.value > 0.4 !== stood) placed((stood = !stood))
    if (seated) seats.tick(seconds)
    sound.crowd(down ? 0.12 : seated ? 0.8 : d > 0 ? 0.5 : 0.34, cheer.value)
    const n = s.acts.indexOf(pull)
    if (sail() !== n >= 0) { if (n < 0) s.acts.push(pull); else s.acts.splice(n, 1) }
    leaves(seconds, x, y, z)
    // ---------- what one hears ----------
    if (wants(story(), 'eighty:in') && (here += seconds) > 2.5) did('eighty:in')
    const lines = behind('eighty:sail') ? HEARD.late : HEARD.early
    if ((quiet -= seconds) < 0 && told < 2 && !down && y < 40 && d > -40 && !past(story(), 'opening')) { quiet = 26; say(lines[told++]) }
    if (abs(y - door.y) < 4 && by(x, z)) home()
  })
  s.own.over = () => { lot.dispose(); dropLot('eighty town'); outside.dispose(); who.dispose() }
}
