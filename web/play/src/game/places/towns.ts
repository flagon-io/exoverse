/** The places off the earth where somebody lives: what stands there, who walks about, what they have to say, and what one can do. */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import type { Site, V3 } from '@/rules/space/planets'
import { toBox } from '@/rules/play/blaster'
import { rect, turned } from '@/rules/home/house'
import { seat, type Size, useOf } from '@/rules/home/uses'
import { dice } from '@/rules/base/rough'
import type { Met } from '@/game/hands/blaster'
import { type Alien, buildAlien, type Form } from '@/scene/people/aliens'
import { hud, note, setHud } from '@/state/game'
import { still } from '@/scene/earth/land'
import type { How } from '@/game/portal'
import { pay, purse } from '@/state/purse'
import type { startSound } from '@/engine/sound/sound'
import type { Solid } from '@/engine/paint/solid'
import { bar, type Land, scrap, thing, WIDE } from '@/scene/space/surface'
import { rush, type Steps } from '@/engine/render/warm'
import { layover } from './layover'
import { lost } from './lost'
import { under } from '@/game/lab/under'
import { eighty } from './eighty'
import { weekend } from './weekend'
import { ward } from './ward'
import { bureau } from './bureau'
import { capitol } from './capitol'
import { bureauOf } from '@/rules/places/bureau'
import { river } from './river'
import { sameroom } from './sameroom'
import { regionOf } from '@/rules/places/capitol'
import { draft } from '@/universes/draft/inside'
import { dunes } from './dunes'
import { exo } from '@/universes/exo/inside'
import { laststop } from './laststop'
import { thursday } from './thursday'
import { checkout } from '@/universes/checkout/inside'
import { offkey } from '@/universes/offkey/inside'
import { onfoot } from '@/universes/onfoot/inside'
import { yours } from '@/universes/yours/inside'
import { plaza } from '@/universes/plaza/inside'
import { sugarfall } from '@/universes/sugarfall/inside'
import { downstairs } from '@/game/places/downstairs/downstairs'
import { abroad } from './abroad'
import { boards } from './boards'
import { fallow } from '@/game/places/fallow/place'
import { HOMES, homeOf } from '@/rules/lore/homes'
import { aside } from '@/rules/lore/talk'
import { knows } from '@/rules/story/story'
import { found, toldBy } from '@/state/learnt'
import { story } from '@/state/story'
import { heard } from '@/scene/people/tongue'
import type { Eyes } from '@/scene/homes/around'
import { umbra } from './umbra'
import { inn } from './inns'
import { INNS } from '@/rules/space/inns'
import { meant } from '@/rules/people/attention'
import type { Dial } from '@/game/dial'
import type { Where } from '@/rules/base/answers'
import type { Bound } from '@/game/voyage'
import { hold } from '@/rules/places/bounds'
import { wishes } from '@/engine/base/wishes'
import { type Emblem, emblem } from '@/scene/kit/emblems'

type Thing = { o: T.Group; kind: string; x: number; z: number; r: number }
type Act = { x: number; z: number; r: number; hint: string | (() => string); do: () => void; /** On which floor, where there are several. */ y?: number; /** Only small talk, or what the story waits for: see attention.ts. */ idle?: true; due?: true }
type Folk = { alien: Alien; /** Of which people, by its id in peoples.ts. */ who?: string; name: string; lines: string[]; x: number; z: number; home: Point; roam: number; to: Point; wait: number; said: number; talk: number; pace: number; /** Behind a counter: what E does there, right after they said something. */ sells?: { hint: string; do: () => void } }
type Wall = { x: number; z: number; w: number; d: number; turn: number; high: number; /** Where it begins, over a door. */ low?: number }
export type Around = { /** Somebody only looks at it, from game/outlook.ts, and is not there. */ watched?: true; /** how: what one goes through, which is a portal unless it says so. */ go: (to: Bound, how?: How) => void; home: (how?: How) => void; /** Out of a place inside of something, to where that is. */ leave: () => void; /** To wherever the portal gun is set to, or home: whoever opens it does so for nothing. */ wanted?: (tint: string, d?: Dial) => void; /** Back to where on the earth one was. */ back?: (how?: How) => void; /** Out at some spot on the earth, looking that way. */ out?: (at: Where, yaw: number, name: string, how?: How) => void; /** Whether one's own ship waits right outside. */ docked?: () => boolean; /** Puts the player somewhere else in here. */ to: (x: number, z: number, yaw: number, /** On which floor, where that isn't the ground. */ y?: number) => void; sound: ReturnType<typeof startSound>; /** Where one looks from, and which way. */ eyes: () => Eyes; /** A number that is always the same for the same player. */ who: number }
/** How far around the middle the ground is level, where `WIDE` in surface.ts doesn't say more. */
export const LEVEL = 210
/** What one gets up onto without jumping. */
const STEP = 2.2

const paint = (c: string) => new T.Color(c)
const say = (text: string) => note(text, 'space')
export const pick = <V>(all: readonly V[]) => all[Math.floor(Math.random() * all.length)]
/** Shines by itself. */
export function lit(draw: (s: Solid) => void) {
  const o = thing(draw)
  o.traverse((c) => { if (c instanceof T.Mesh) { (c.material as T.Material).dispose(); c.material = still(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); c.castShadow = false } })
  return o
}
/** Letters on a board, as high as said. */
export function board(text: string, high: number, ink: string, under: string | null, hand = false) {
  const c = document.createElement('canvas')
  const p = c.getContext('2d')!
  const font = `800 84px ${hand ? '"Segoe Print", "Bradley Hand", cursive' : getComputedStyle(document.body).fontFamily}`
  p.font = font
  const w = Math.ceil(p.measureText(text).width) + 70
  ;[c.width, c.height] = [w, 128]
  Object.assign(p, { font, textAlign: 'center', textBaseline: 'middle' })
  if (under) { p.fillStyle = under; p.beginPath(); p.roundRect(5, 5, w - 10, 118, 20); p.fill(); Object.assign(p, { lineWidth: 8, strokeStyle: ink }); p.stroke() }
  p.fillStyle = ink
  p.fillText(text, w / 2, 68)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const m = still(new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, alphaTest: 0.05 }))
  m.addEventListener('dispose', () => map.dispose())
  return new T.Group().add(new T.Mesh(new T.PlaneGeometry((high * w) / 128, high), m))
}
/** Goo that turns around itself, as in the way to anywhere, in a color of its own. */
export const GOO = /* glsl */ `
  uniform float time; uniform vec3 tint; varying vec2 at;
  void main() {
    float r = length(at); if (r > 1.0) discard;
    float a = atan(at.y, at.x);
    float turn = a + log(max(r, 0.02)) * 1.9 + time * 1.5;
    float way = turn * 3.0 + 1.7 * sin(turn + r * 9.0 - time) + 0.8 * sin(turn * 2.0 - r * 17.0 + time * 1.7);
    float n = mix(1.0, sin(way), smoothstep(0.05, 0.16, r));
    float w = min(0.5, fwidth(n) + 0.01);
    // yellow in the shade is amber, and never olive
    vec3 shade = tint * mix(vec3(0.45), vec3(0.92, 0.5, 0.2), smoothstep(0.4, 0.55, min(tint.r, tint.g) - tint.b));
    vec3 c = mix(shade, tint, smoothstep(-0.2 - w, -0.2 + w, n));
    c = mix(c, mix(tint, vec3(1.0), 0.65), smoothstep(0.42 - w, 0.42 + w, n));
    c = mix(c, vec3(0.1, 0.07, 0.15), smoothstep(0.955, 0.965, r));
    gl_FragColor = vec4(c, 1.0);
  }`

/** How far it is to the first wall that way, or null. wide: how far one keeps off. */
function wallAhead(walls: Wall[], [x, y, z]: V3, [dx, dy, dz]: V3, most: number, wide = 0): number | null {
  let best: number | null = null
  for (const w of walls) {
    const [u, v] = turned(0, 0, -w.turn, [x - w.x, z - w.z])
    const [du, dv] = turned(0, 0, -w.turn, [dx, dz])
    const far = toBox([u, y, v], [du, dy, dv], [-w.w / 2 - wide, w.low ? w.low - wide : -100, -w.d / 2 - wide], [w.w / 2 + wide, w.high + wide, w.d / 2 + wide], best ?? most)
    if (far !== null) best = far
  }
  return best
}
/** Where one ends up who walks there: outside whatever stands in the way. */
function pushed(walls: Wall[], x: number, z: number, y: number, wide: number): Point {
  for (const w of walls) {
    const out = (w.w + w.d) / 2 + wide
    if (Math.abs(x - w.x) > out || Math.abs(z - w.z) > out) continue
    if (y > w.high || (w.low && y + 6 < w.low)) continue
    const q = turned(0, 0, -w.turn, [x - w.x, z - w.z])
    const [a, b] = [w.w / 2 + wide - Math.abs(q[0]), w.d / 2 + wide - Math.abs(q[1])]
    if (a <= 0 || b <= 0) continue
    if (a < b) q[0] = Math.sign(q[0] || 1) * (w.w / 2 + wide)
    else q[1] = Math.sign(q[1] || 1) * (w.d / 2 + wide)
    ;[x, z] = turned(w.x, w.z, w.turn, q)
  }
  return [x, z]
}
/** Where somebody sits or lies: their hips, which way they look, and where they end up who get up. */
export type Sat = { x: number; y: number; z: number; yaw: number; lie: boolean; out: Point; /** Whether they have been turned to the front. Then they look where they like. */ set?: boolean }
/** What a place has of its own, where it isn't like the others: where one comes out, and which way one looks; the way to something, for the mark over it; how far a camera gets; whose hands are tied, and why; and what is left to do when it goes away. */
export type Own = { /** How far it goes, where what one sees goes on: see rules/places/bounds.ts. say: what there is to tell whoever flies into it. */ bounds?: { outline: Point[]; say: string }; /** What one sits on right now. */ sat?: Sat | null; begin?: { x: number; y: number; z: number; yaw: number }; lead?: (me: V3, to: [x: number, z: number, y?: number][]) => [x: number, z: number, y?: number][]; clear?: (p: V3, d: V3, most: number) => number; quiet?: string; keep?: string; over?: () => void; /** How close the haze is right now, where that isn't what it always is. */ dusk?: { near: number; far: number } | null; /** How much lower one's eyes are right now, on a chair. */ low?: number; /** Whether one is where nobody could look at one from behind: in bed, or in a very low corridor. */ lies?: boolean; /** Where nothing grows by itself either, apart from around the middle. */ swept?: (x: number, z: number) => boolean; /** Where one is wanted, for the compass. */ marks?: () => { at: Point; name: string }[] }
/** What a place is made with. */
function stage(land: Land, seed: number) {
  const root = new T.Group()
  const roll = dice(seed)
  const [things, walls, acts, folk] = [[] as Thing[], [] as Wall[], [] as Act[], [] as Folk[]]
  const floors: (Omit<Wall, 'high'> & { y: number; /** How much it goes up for every foot to the front. Then one can also be under it. */ slope?: number })[] = []
  const decks: ((x: number, z: number) => readonly number[])[] = []
  const pushes: ((x: number, z: number, y: number, wide: number) => Point)[] = []
  const turns: ((seconds: number, time: number) => void)[] = []
  const sky: T.Object3D[] = []
  const late: { left: number; what: () => void }[] = []
  const hints: (() => string | null)[] = []
  const shots: ((p: V3, d: V3, most: number) => Met | null)[] = []
  let ceiling = Infinity
  let quick = 0
  const own: Own = {}
  /** Where the player is. */
  const me = { x: 0, z: 14 }
  return {
    /** ours: whether everybody in here speaks our language, whoever they are. */
    talk: { ours: false },
    /** How high the ground is somewhere, for what follows it. */
    high: land.height,
    me, root, roll, own, things, walls, acts, folk, floors, turns, sky, late, /** One floor over another: how high each of them is at some spot. One stands on the highest that is not over one's head. */ decks, /** Walls that aren't straight: where one ends up. */ pushes, /** What there is to say while one stands in front of nothing. */ hints, /** Who can be hit, and how far off they are. */ shots,
    /** How high it is in here, where there is a roof on all of it. */
    roof: (high: number) => void (ceiling = high), top: () => ceiling,
    push: (x: number, z: number, y: number, wide: number): Point => { const [a, b] = pushes.reduce(([a, b], f) => f(a, b, y, wide), pushed(walls, x, z, y, wide)); return own.bounds ? hold(own.bounds.outline, a, b, wide) : [a, b] },
    /** Nobody gets past this line, and something they can see stands on it. Every place whose view goes on needs one. */
    bound: (outline: Point[], say: string) => void (own.bounds = { outline, say }),
    rush: () => quick, hurry: (seconds: number) => void (quick = seconds),
    ease: (seconds: number) => void (quick = Math.max(0, quick - seconds)),
    /** Stands something somewhere. r: how wide it is to whoever walks into it. */
    put(o: T.Group, x: number, z: number, turn = 0, r = 0, y = 0, kind = 'fixture') {
      o.position.set(x, land.height(x, z) + y, z)
      o.rotation.y = turn
      o.traverse((c) => { if (c instanceof T.Mesh && !(c.material as T.MeshBasicMaterial).isMeshBasicMaterial) c.castShadow = c.receiveShadow = true })
      root.add(o)
      if (r || kind !== 'fixture') things.push({ o, kind, x, z, r })
      return o
    },
    wall: (x: number, z: number, w: number, d: number, high: number, turn = 0, low = 0) => void walls.push({ x, z, w, d, high, turn, low }),
    act: (x: number, z: number, r: number, hint: Act['hint'], what: () => void, y?: number) => void acts.push({ x, z, r, hint, do: what, y }),
    /** The same for something that the story waits for. It has to have no hint at any other time. */
    due: (x: number, z: number, r: number, hint: Act['hint'], what: () => void, y?: number) => void acts.push({ x, z, r, hint, do: what, y, due: true }),
    /** Something to sit or lie on, the way one does at home. y: from where its foot is. hips: how high one sits, where it isn't built like the one at home. */
    sits(i: Size & { x: number; y: number; z: number; turn: number }, hips?: number) {
      const lie = useOf(i.kind) === 'lie'
      const local = () => turned(0, 0, -i.turn, [me.x - i.x, me.z - i.z])
      acts.push({ x: i.x, z: i.z, r: Math.max(i.w, i.d) / 2 + 3, hint: lie ? 'E: lie down' : 'E: sit down', y: i.y, do: () => {
        const q = seat(i, local())
        const [x, z] = turned(i.x, i.z, i.turn, [q.x, q.z])
        const side = i.kind === 'bed' ? Math.sign(q.x || 1) * (i.w / 2 + 1.2) : q.x
        own.sat = { x, y: i.y + (hips ?? q.y), z, yaw: Math.PI - ((i.turn + q.turn) * Math.PI) / 180, lie, out: turned(i.x, i.z, i.turn, [side, i.kind === 'bed' ? q.z : i.d / 2 + 1.2]) }
      } })
    },
    /** A lamp for a place under a roof, where the sun doesn't get to. */
    lamp(x: number, y: number, z: number, color: string, reach: number, bright = 1.7) {
      const l = new T.PointLight(color, Math.PI * bright, reach, 0.35)
      l.position.set(x, land.height(x, z) + y, z)
      root.add(l)
    },
    later: (seconds: number, what: () => void) => void late.push({ left: seconds, what }),
    someone(name: string, shape: Form, skin: string, wear: string, x: number, z: number, roam: number, lines: string[], face = 0) {
      const alien = buildAlien(shape, skin, wear, name)
      alien.root.position.set(x, land.height(x, z), z)
      alien.root.rotation.y = face
      root.add(alien.root)
      const f: Folk = { alien, who: shape, name, lines, x, z, home: [x, z], roam, to: [x, z], wait: roll() * 6, said: -1, talk: 0, pace: 0 }
      folk.push(f)
      return f
    },
    /** A ring to step through. */
    portal(x: number, z: number, turn: number, color: string, name: string, go: (how: How) => void, y = 0, /** The sign of where it goes, and its color. The goo says who runs the gate, and never where to. */ badge?: { of: Emblem; color: string }) {
      const stone = thing((s) => {
        s.add(new T.TorusGeometry(5.6, 0.7, 8, 22).translate(0, 6.2, 0), paint('#6d6590'), 36)
        for (const k of [-1, 1]) s.prism(rect(k * 4.6 - 1.4, -1.1, 2.8, 2.2), 0, 2.2, paint('#544c78'))
      })
      const m = still(new T.ShaderMaterial({ uniforms: { time: { value: roll() * 20 }, tint: { value: paint(color) } }, side: T.DoubleSide, vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GOO }))
      stone.add(new T.Mesh(new T.PlaneGeometry(10.6, 10.6).translate(0, 6.2, 0), m))
      const b = board(name, 1.7, badge ? '#1d1526' : '#fff6d8', badge?.color ?? '#1d1526')
      b.position.set(0, 13.6, 0)
      stone.add(b)
      if (badge) { const e = lit((q) => emblem(badge.of, badge.color)(q, q)); e.scale.setScalar(2.5); e.position.set(0, 17.2, 0); stone.add(e) }
      this.put(stone, x, z, turn, 0, y)
      turns.push((s) => (m.uniforms.time.value += s))
      const [u, v] = [Math.sin(turn), Math.cos(turn)]
      acts.push({ x: x + u * 2, z: z + v * 2, r: 8, hint: `E: step through to ${name}`, do: () => go({ tint: color }), y: decks.length ? y : undefined })
    },
  }
}
export type Stage = ReturnType<typeof stage>
/** Puts it there, or a little of it at a time. */
export type Maker = (s: Stage, a: Around) => void | Steps
export const buy = (cost: number, then: () => void) => () => {
  if (purse().cash < cost) return say(`That is $${cost}, $${cost - purse().cash} more than you have`)
  if (!pay(cost)) return
  then()
}

// ---------- on the moon ----------
const door: Maker = (s, { sound }) => {
  s.put(thing((q) => {
    const [frame, leaf, brass] = ['#fff6e0', '#ff8f5c', '#ffd84a'].map(paint)
    for (const k of [-2.6, 2]) q.prism(rect(k, -0.4, 0.6, 0.8), 0, 8, frame)
    q.prism(rect(-2.6, -0.4, 5.2, 0.8), 7.4, 8.1, frame)
    q.prism(rect(-2, -0.15, 4, 0.3), 0.05, 7.4, leaf)
    for (const y of [0.9, 4.2]) for (const k of [-1.5, 0.3]) q.prism(rect(k, 0.12, 1.2, 0.1), y, y + 2.4, paint('#e07342'))
    q.add(new T.SphereGeometry(0.2, 10, 7).translate(1.5, 3.7, 0.4), brass, 60)
    q.prism(rect(-2.4, 0.8, 4.8, 2.6), 0, 0.12, paint('#7dbb6a'))
  }), 0, -46, 0.12, 2.6)
  s.put(thing((q) => { for (const [x, z] of [[-17, -58], [17, -58], [-17, -30], [17, -30]]) { bar(q, [x, 0, z], [x, 13, z], 0.3, paint('#c9ced2')); q.prism(rect(x - 1.3, z - 0.5, 2.6, 1), 12, 14, paint('#fff6d8')) } }), 0, 0)
  s.act(0, -46, 8, 'E: knock', () => { ;[0, 0.3, 0.6].forEach((t) => s.later(t, () => sound.tock(1))); s.later(2, () => { sound.chime(true); say(pick(['From the other side, faintly: “Wrong planet”', 'Somebody knocks back. You both wait', 'A slip of paper comes out below: SORRY WE MISSED YOU'])) }) })
}

const MAKERS: Record<string, Maker> = { plaza, offkey, checkout, onfoot, yours, exo: exo, sugarfall, draft, dunes, laststop, thursday, eighty, tycho: door, umbra, downstairs, ward, sameroom, river, lostfound: lost, layover, weekend, lab: under, ...Object.fromEntries(HOMES.filter((h) => h.spot).map((h) => [h.id, abroad(h.id)])), fallow }
export type Town = NonNullable<ReturnType<typeof startTown>>
export const startTown = (scene: T.Object3D, site: Site, land: Land, around: Around) => rush(layTown(scene, site, land, around))
/** The same, a little at a time. */
export function* layTown(scene: T.Object3D, site: Site, land: Land, around: Around) {
  const region = regionOf(site.id)
  const under = bureauOf(site.id)
  const make = region ? capitol(region) : under ? bureau(under) : MAKERS[site.id] ?? (INNS.some((i) => i.id === site.id) ? inn(site) : null)
  if (!make) return null
  const s = stage(land, [...site.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 99_991)
  const steps = make(s, around)
  if (steps) yield* steps
  // there is something to read, and it is known where one has been, once one knows that there is anybody out there
  if (knows(story())) boards(s, site.id)
  if (!around.watched) found(`place/${site.id}`, homeOf(site.id)?.name ?? site.name)
  /** Who has already said something about whoever they stand next to. */
  const minded = new Set<Folk>()
  scene.add(s.root)
  let time = 0
  /** Whether there is anything to do there right now: what has nothing to say for itself must not be in the way of what has. */
  const offers = (a: Act, x: number, z: number) => typeof a.hint === 'string' || Math.hypot(a.x - x, a.z - z) > a.r || a.hint() !== ''
  const footing = () => { const { y } = around.eyes(); return typeof y === 'number' ? y - (5.4 * wishes().tall) / 5.8 : Infinity }
  let near: { act?: Act; folk?: Folk } = {}
  let up: Point | null = null
  const within = (w: Omit<Wall, 'high'>, x: number, z: number, more = 0): Point | null => {
    const q = turned(0, 0, -w.turn, [x - w.x, z - w.z])
    return Math.abs(q[0]) < w.w / 2 + more && Math.abs(q[1]) < w.d / 2 + more ? q : null
  }
  return {
    things: s.things,
    own: s.own,
    acts: s.acts,
    folk: s.folk,
    sky: s.sky,
    swept: (x: number, z: number) => Math.hypot(x, z + 90) < Math.max(LEVEL - 20, (WIDE[site.on] ?? 0) - 100) || !!s.own.swept?.(x, z),
    /** feet: how high whoever asks is, which decides what is a floor to them and what a ceiling. */
    floor(x: number, z: number, feet = footing()) {
      let high = -Infinity
      for (const f of s.floors) { const q = within(f, x, z); if (!q) continue; const y = f.y + q[1] * (f.slope ?? 0); if (!f.slope || y <= feet + STEP) high = Math.max(high, y) }
      for (const d of s.decks) for (const y of d(x, z)) if (y <= feet + STEP) high = Math.max(high, y)
      return high
    },
    /** How high it is, where there is a roof on all of it. */
    top() {
      let low = s.top()
      const feet = s.decks.length ? footing() : 0
      for (const d of s.decks) for (const y of d(s.me.x, s.me.z)) if (y > feet + STEP) low = Math.min(low, y - 1)
      return low
    },
    /** What a bolt meets on its way, up to so far. */
    meets(p: V3, d: V3, most: number): Met | null {
      const roof = d[1] > 0 ? (s.top() - p[1]) / d[1] : Infinity
      const wall = Math.min(wallAhead(s.walls, p, d, most) ?? Infinity, roof < most ? Math.max(0, roof) : Infinity)
      let best: Met | null = wall < Infinity ? { far: wall } : null
      for (const f of s.shots) { const m = f(p, d, most); if (m && m.far < (best?.far ?? Infinity)) best = m }
      return best
    },
    /** Whether somebody stands where one is looking, who has done nothing wrong. */
    someoneAhead: ({ x, z, yaw }: Eyes) => s.folk.some((f) => { const d = Math.hypot(f.x - x, f.z - z); return d < 40 && -Math.sin(yaw) * (f.x - x) - Math.cos(yaw) * (f.z - z) > d * 0.97 }),
    /** Where one ends up who walks there: outside whatever stands in the way. */
    push(x: number, z: number, y: number, wide: number): Point {
      return s.push(x, z, y, wide)
    },
    /** How far a camera can go that way before there is a wall or the ceiling in between. Up to most. */
    clear(p: V3, d: V3, most: number) {
      if (d[1] > 0) most = Math.min(most, Math.max(0, (s.top() - 0.7 - p[1]) / d[1]))
      return Math.min(wallAhead(s.walls, p, d, most, 0.7) ?? most, s.own.clear?.(p, d, most) ?? most)
    },
    /** How much faster than usual one is, after some of what they sell here. */
    pace: () => (s.rush() > 0 ? 2.2 : 1),
    tick(x: number, z: number, seconds: number, afoot: boolean, yaw = 0, eye = 5.4) {
      time += seconds
      Object.assign(s.me, { x, z })
      s.ease(seconds)
      for (const l of [...s.late]) if ((l.left -= seconds) <= 0) { s.late.splice(s.late.indexOf(l), 1); l.what() }
      for (const t of s.turns) t(seconds, time)
      const seen = new T.Vector3()
      for (const f of s.folk) {
        const d = Math.hypot(f.x - x, f.z - z)
        f.talk = Math.max(0, f.talk - seconds)
        const o = f.alien.root
        let to = o.rotation.y
        let speed = 0
        if (d < 9 && (f.roam || f.talk)) to = Math.atan2(-(x - f.x), -(z - f.z))
        else if (f.roam) {
          const [dx, dz] = [f.to[0] - f.x, f.to[1] - f.z]
          const left = Math.hypot(dx, dz)
          if ((f.wait -= seconds) > 0) speed = 0
          else if (left < 1.5) {
            f.wait = 2 + s.roll() * 7
            const [a, r] = [s.roll() * 6.28, s.roll() * f.roam]
            f.to = [f.home[0] + Math.cos(a) * r, f.home[1] + Math.sin(a) * r]
          } else {
            speed = 4
            to = Math.atan2(-dx, -dz)
            f.x -= Math.sin(o.rotation.y) * speed * seconds
            f.z -= Math.cos(o.rotation.y) * speed * seconds
            const [u, v] = this.push(f.x, f.z, s.decks.length ? o.position.y : 0, 1.6)
            const hit = s.things.find((t) => t.r && Math.hypot(t.x - f.x, t.z - f.z) < t.r + 1.5)
            // something stands in the way: then it wasn't worth going there
            if (u !== f.x || v !== f.z || hit) f.to = [f.x, f.z]
            if (hit) { const g = Math.hypot(f.x - hit.x, f.z - hit.z) || 1; f.x = hit.x + ((f.x - hit.x) / g) * (hit.r + 1.6); f.z = hit.z + ((f.z - hit.z) / g) * (hit.r + 1.6) } else [f.x, f.z] = [u, v]
            o.position.set(f.x, Math.max(land.height(f.x, f.z), this.floor(f.x, f.z, o.position.y)), f.z)
          }
        }
        o.rotation.y += Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y)) * (1 - Math.exp(-5 * seconds))
        f.pace += (speed - f.pace) * (1 - Math.exp(-6 * seconds))
        // nobody sees how the ones far off put down their feet
        f.alien.look(d < 16 ? seen.set(x, eye, z) : null)
        if (d < 260 || around.watched) f.alien.tick(seconds, f.pace, f.talk > 0)
      }
      // over a counter one sees the face of whoever is behind it, and through a wall one does not
      const [level, feet] = [s.decks.length > 0, footing()]
      near = afoot && !s.own.sat ? meant({ x, z, yaw }, s.acts.filter((a) => (!level || a.y === undefined || Math.abs(a.y - feet) < 7) && offers(a, x, z)), level ? s.folk.filter((f) => Math.abs(f.alien.root.position.y - feet) < 8) : s.folk, (f) => { const d = Math.hypot(f.x - x, f.z - z); return wallAhead(s.walls, [x, eye, z], [(f.x - x) / d, 0, (f.z - z) / d], d - 1) === null }) : {}
    },
    hint: () => (s.own.sat ? 'E: get up' : near.act ? (typeof near.act.hint === 'string' ? near.act.hint : near.act.hint()) : near.folk ? near.folk.sells?.hint ?? `E: talk to ${near.folk.name.replace(/^(The|A|Whoever|Somebody)\b/, (w) => w.toLowerCase())}` : (s.hints.map((h) => h()).find((h) => !!h) ?? null)),
    /** Whoever has something to sell, close enough to be given something. */
    keeper: () => { const f = near.folk; return f?.sells ? () => { f.talk = 2.4; return `${f.name} has never been given anything. They put it in the window, not for sale` } : null },
    /** What one sits on. */
    sat: () => s.own.sat ?? null,
    /** Gets up, which whoever walks off does as well. */
    rise(): Point | null { const out = s.own.sat?.out ?? null; s.own.sat = null; return (up = out) },
    /** Where somebody has just got up to, once. */
    risen(): Point | null { const at = up; up = null; return at },
    /** E. Says whether anything came of it. */
    use(): boolean {
      if (s.own.sat) return this.rise(), true
      if (near.act) { near.act.do(); if (s.own.sat) around.sound.step(true, false); return true }
      const f = near.folk
      if (!f) return false
      // whoever has something to sell says what there is to say over the counter
      if (f.sells) { f.talk = 2.4; if (f.who) found(`people/${f.who}`); f.sells.do(); return true }
      const comic = toldBy(f.name)
      if (comic) { f.talk = 4; around.sound.mumble(false); say(`${f.name}: “${comic}”`); return true }
      f.said = (f.said + 1) % f.lines.length
      f.talk = 2.4
      around.sound.mumble(false)
      if (f.who) found(`people/${f.who}`)
      const told = (text: string) => (s.talk.ours ? text : heard(text, f.name, f.who))
      // somebody stands next to them whom they like, or don't
      const by = f.who && f.said > 0 && !minded.has(f) && knows(story()) ? s.folk.filter((o) => o !== f && o.who && o.who !== f.who && Math.hypot(o.x - f.x, o.z - f.z) < 26).map((o) => aside(f.who!, o.who!)).find((l) => l) : null
      if (by) { minded.add(f); f.said--; say(told(`${f.name}: “${by}”`)); return true }
      const line = f.lines[f.said]
      say(told(/^(It|“)/.test(line) ? line : `${f.name}: “${line}”`))
      return true
    },
    dispose() {
      if (hud().big) setHud({ big: null })
      s.own.over?.()
      for (const f of s.folk) f.alien.dispose()
      for (const o of s.sky) scrap(o)
      scrap(s.root)
    },
  }
}
