/**
 * The Lost and Found: an island in nothing where everything turns up that was ever lost, under a sky that somebody has drawn by hand.
 * Hills of socks, a lake of single earrings, a wood of umbrellas, and a counter with somebody behind it who wants a description. Everybody
 * has one of their own, and no two are quite the same: whatever is strewn about here is strewn by the number of the player.
 */
import * as T from 'three'
import { rect, turned } from '@/rules/home/house'
import type { Point } from '@/rules/home/plan'
import { dice } from '@/rules/base/rough'
import { knows, past, stepOf } from '@/rules/story/story'
import { made } from '@/engine/paint/finishes'
import { curl, drawing } from './drawing'
import { BLUE } from '@/rules/things/fluids'
import { buildDoor } from '@/scene/things/door'
import { still } from '@/scene/earth/land'
import { note } from '@/state/game'
import { buildPerson } from '@/scene/people/person'
import { ask, did, doing, speak, story } from '@/state/story'
import type { Solid } from '@/engine/paint/solid'
import { bar, HEAPS, ring, thing } from '@/scene/space/surface'
import { lostland } from './lostland'
import { board, lit, type Maker, pick } from './towns'

const paint = (c: string) => new T.Color(c)
const say = (text: string) => note(text, 'space')
const KEEPER = 'The keeper'
const [WOOD, DARK, PLANK, TEAL, INK, CREAM, RED, GOLD, IRON] = ['#a87a55', '#4b3f49', '#7a5a48', '#2f7f86', '#23202b', '#fff3d6', '#d5402f', '#ffb84a', '#6b7280'].map((c, i) => (i < 3 ? made('wood', c, { wear: 2 }) : paint(c)))
const BRIGHT = ['#d5402f', '#ffb84a', '#35b8ae', '#7cc8ff', '#b98cff', '#ff7ab5', '#8fd66a', '#f4efe2', '#4f6fc0', '#ff8a3d']

/** The sock out of the dryer, three feet high, with its toe to +x. Both of them look the same: that is the point of them. */
const twin = (s: Solid) => {
  const flat = (p: Point[], thick: number, c: T.Color) => s.prism(p.map(([u, v]): Point => [u, -v]), -thick, thick, c)
  for (let i = 0; i < 6; i++) flat(rect(0, -1.1 - (i + 1) * 0.33, 1, 0.33).map(([u, v]): Point => [u, -v]), 0.22, paint(i % 2 ? '#fff3d6' : '#ff8a3d'))
  flat([[-0.1, 3.08], [1.1, 3.08], [1.1, 3.45], [-0.1, 3.45]], 0.28, RED)
  flat([[0, 1.1], [1, 1.1], [2.3, 0.95], [2.3, 0], [0.2, 0], [0, 0.3]], 0.22, paint('#ff8a3d'))
  flat([[2.3, 0.95], [2.85, 0.65], [2.95, 0.3], [2.65, 0], [2.3, 0]], 0.24, RED)
  for (const [u, v] of [[0.02, 0.36], [0.85, 0.06], [1.65, 0.05]]) flat(ring(10, 0.36).map(([a, b]): Point => [u + a, v + b]), 0.27, paint('#35b8ae'))
}
const sock = () => { const inner = thing(twin); inner.rotation.x = Math.PI / 2; return new T.Group().add(inner) }
/** The same thing in very many places. */
function many(draw: (s: Solid) => void, count: number, at: (i: number, m: T.Matrix4, c: T.Color) => void, shade = true) {
  const one = thing(draw)
  const [mesh, lines] = one.children as [T.Mesh, T.LineSegments]
  const all = new T.InstancedMesh(mesh.geometry, mesh.material, count)
  lines.geometry.dispose()
  ;(lines.material as T.Material).dispose()
  const [m, c] = [new T.Matrix4(), new T.Color()]
  for (let i = 0; i < count; i++) { at(i, m, c); all.setMatrixAt(i, m); all.setColorAt(i, c) }
  all.castShadow = all.receiveShadow = shade
  all.frustumCulled = false
  return all
}
const post = (q: Solid, x: number, z: number, high: number, c = PLANK) => bar(q, [x, 0, z], [x, high, z], 0.45, c)

const TODAY = [
  'A left shoe. It says it is the right one', 'One wedding ring, and shortly after that, one husband', 'Forty umbrellas. It must have stopped raining somewhere', 'A phone that is ringing. We do not pick up. We only keep',
  'Somebody’s glasses. They were on their head. They are here now', 'A remote control. It turns something off, and we have not found out what', 'The thread. Of a conversation', 'A marble. Do not laugh, somebody needs all of them',
  'An hour, from last spring. It gets picked up every fall', 'A cat. It was not lost. It is just looking', 'Two screws that were left over. The shelf has called, too',
]

export const lost: Maker = function* (s, { back, sound, eyes, who }) {
  // it is a counter of the Office's, and one describes one's things in the language of the form
  s.talk.ours = true
  const roll = dice(who + 11)
  const high = s.high
  /** What is asked for right now, by its name and never by its number: a step more or less in the quest changes nothing in here. */
  const at = () => { const q = doing().find((o) => o.id === 'lost'); const { step, now } = q ? stepOf(story(), q) : { step: null, now: 0 }; return { on: step?.on[0] ?? '', now } }

  // ---------- the way in, which is the way out ----------
  s.put(thing((q) => {
    const wall: Point[] = [[-5, 0], [5, 0], [5.6, 4], [4.8, 8.2], [5.2, 10.4], [2, 9.8], [0.4, 11], [-2.6, 10], [-4.9, 10.8], [-5.3, 6]]
    // a piece of the closet came along
    for (const [z, c] of [[-0.3, '#e9e2d2'], [0.3, '#b98f6f']] as const) for (let i = 1; i < wall.length - 1; i++) q.triangles([[wall[0][0], wall[0][1], z], [wall[i][0], wall[i][1], z], [wall[i + 1][0], wall[i + 1][1], z]], paint(c))
    wall.forEach(([x, y], i) => { const [a, b] = wall[(i + 1) % wall.length]; q.triangles([[x, y, -0.3], [a, b, -0.3], [a, b, 0.3], [x, y, -0.3], [a, b, 0.3], [x, y, 0.3]], paint('#8a5a46')); q.line([x, y, -0.3], [a, b, -0.3]); q.line([x, y, 0.3], [a, b, 0.3]) })
  }), 0, 27)
  s.wall(0, 27, 10.4, 0.8, 11)
  const door = buildDoor(BLUE.color)
  door.open(true)
  door.root.position.set(0, high(0, 26.6), 26.62)
  door.root.rotation.y = Math.PI
  s.root.add(door.root)
  s.turns.push((dt) => door.tick(dt))
  s.act(0, 24, 7, 'E: go back, the way you came', () => back!({ tint: BLUE.color, inside: true }))

  // ---------- the counter ----------
  const Z = -62
  s.put(thing((q) => {
    q.prism(rect(-23, -1.7, 46, 3.4), 0, 0.5, DARK)
    q.prism(rect(-22.5, -1.3, 45, 2.6), 0.5, 3.3, TEAL)
    q.prism(rect(-23.2, -1.9, 46.4, 3.8), 3.3, 3.75, WOOD)
    for (let i = 0; i < 9; i++) q.prism(rect(-21.4 + i * 4.8, 1.3, 4.2, 0.12), 0.9, 2.9, paint('#3b949b'))
    // a bell, a stamp, and form nine
    q.add(new T.SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(4.4, 3.9, 0.4), GOLD, 60)
    q.add(new T.SphereGeometry(0.1, 8, 6).translate(4.4, 4.45, 0.4), INK, 60)
    for (let i = 0; i < 7; i++) q.prism(rect(-6.4 + (i % 3) * 0.12, -0.6 + (i % 2) * 0.1, 1.5, 1.9), 3.75 + i * 0.13, 3.86 + i * 0.13, i % 2 ? CREAM : paint('#dfe7ea'))
    q.add(new T.CylinderGeometry(0.16, 0.34, 0.9, 10).translate(-3.9, 4.2, 0.3), RED, 60)
    // a box of things nobody has sorted yet
    q.prism(rect(12, -1.2, 5, 2.4), 3.75, 5.3, paint('#c9a27a'), paint('#a87f58'))
    for (let i = 0; i < 7; i++) q.add(new T.IcosahedronGeometry(0.6 + (i % 3) * 0.16, 1).translate(12.8 + (i % 4) * 1.1, 5.45, -0.4 + (i % 2) * 0.8), paint(BRIGHT[(i * 3) % 10]), 40)
  }), 0, Z)
  s.wall(0, Z, 46.4, 3.8, 5)
  // the shelves: as high as a house, and all of it is waiting for somebody
  const [COLS, ROWS] = [14, 7]
  s.put(thing((q) => {
    const [w, h] = [5, 4.4]
    const half = (COLS * w) / 2
    q.prism(rect(-half - 0.5, -2.6, half * 2 + 1, 0.6), 0, ROWS * h + 1.2, DARK)
    for (let i = 0; i <= COLS; i++) q.prism(rect(-half + i * w - 0.25, -2, 0.5, 4), 0, ROWS * h + 0.8, PLANK)
    for (let j = 0; j <= ROWS; j++) q.prism(rect(-half, -2, half * 2, 4), j * h + 0.4, j * h + 0.8, WOOD)
    for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) {
      const [x, y, c] = [-half + (i + 0.5) * w, j * h + 0.8, paint(BRIGHT[Math.floor(roll() * 10)])]
      const what = roll()
      if (what < 0.1) continue
      if (what < 0.56) {
        const [bw, bh] = [2.6 + roll() * 1.5, 1.6 + roll() * 1.7]
        const off = (roll() - 0.5) * (4.2 - bw)
        q.prism(rect(x - bw / 2 + off, -1.4, bw, 2.9), y, y + bh, c.clone().lerp(paint('#c9a27a'), 0.45))
        q.prism(rect(x - 0.6 + off, 1.5, 1.2, 0.06), y + bh * 0.4, y + bh * 0.4 + 0.6, CREAM)
      } else if (what < 0.7) q.add(new T.SphereGeometry(1.25, 14, 10).translate(x, y + 1.25, 0.2), c, 60)
      else if (what < 0.8) { q.add(new T.CylinderGeometry(0.95, 1, 1.7, 14).translate(x, y + 1.1, 0), INK, 40); q.add(new T.CylinderGeometry(1.7, 1.7, 0.16, 16).translate(x, y + 0.2, 0), INK, 40); q.add(new T.CylinderGeometry(1.03, 1.03, 0.36, 14).translate(x, y + 0.55, 0), c, 40) }
      else if (what < 0.9) for (let n = 0; n < 5; n++) q.prism(rect(x - 1.8 + n * 0.72, -1, 0.6, 2.4), y, y + 2.1 + ((n * 7) % 4) * 0.3, paint(BRIGHT[(i + n * 3 + j) % 10]))
      else { bar(q, [x, y, 0], [x, y + 2, 0], 0.18, INK); q.add(new T.CylinderGeometry(0.7, 1.3, 1.2, 14).translate(x, y + 2.5, 0), c, 40); q.add(new T.CylinderGeometry(0.7, 0.8, 0.2, 12).translate(x, y + 0.1, 0), INK, 40) }
    }
    // the ladder that goes along it
    for (const k of [-0.8, 0.8]) bar(q, [17 + k, 0, 5], [17 + k, 26, 2.2], 0.22, GOLD)
    for (let y = 1.5; y < 25; y += 1.7) { const z = 5 - (2.8 * y) / 26; bar(q, [16.2, y, z], [17.8, y, z], 0.18, GOLD) }
  }), 0, Z - 17)
  s.wall(0, Z - 17.3, 71, 5, 40)
  s.lamp(-14, 12, Z - 6, '#ffe0a8', 60, 1.1)
  s.lamp(14, 12, Z - 6, '#ffe0a8', 60, 1.1)
  // the sign, which nobody has ever got to light up
  const SIGN = 'LOST AND FOUND'
  const over = new T.Group()
  const frame = thing((q) => {
    q.prism(rect(-28, -0.9, 56, 1.2), 32.4, 42, paint('#7f2b2f'), paint('#5a2026'))
    for (const k of [-22, 22]) q.prism(rect(k - 0.6, -0.8, 1.2, 1), 31, 32.4, IRON)
  })
  const round: [number, number][] = [...Array.from({ length: 19 }, (_, i): [number, number][] => [[-27 + i * 3, 33.1], [-27 + i * 3, 41.3]]).flat(), ...[35.1, 37.2, 39.3].flatMap((y): [number, number][] => [[-27, y], [27, y]])]
  const bulbs = (c: string) => (q: Solid) => round.forEach(([x, y]) => q.add(new T.SphereGeometry(0.42, 9, 7).translate(x, y, 0.45), paint(c), 80))
  const off = new T.Group().add(board(SIGN, 6.6, '#e0bfa0', null), thing(bulbs('#6b5a5e')))
  const on = new T.Group().add(board(SIGN, 6.6, '#ffe9a0', null), lit(bulbs('#fff0b0')))
  for (const g of [off, on]) { const words = g.children[0]; words.position.set(0, 37.2, 0.4); words.scale.x = Math.min(1, 49 / new T.Box3().setFromObject(words).getSize(new T.Vector3()).x) }
  over.add(frame, off, on)
  s.put(over, 0, Z - 17)
  const glow = new T.PointLight('#ffd27a', 0, 150, 0.35)
  glow.position.set(0, 36, Z - 6)
  s.root.add(glow)
  let shining = past(story(), 'lost') ? 9 : 0
  s.turns.push((dt) => {
    if (shining) shining += dt
    // it takes a moment to remember how
    const now = shining > 1.9 || (shining > 0.2 && Math.sin(shining * 31) + Math.sin(shining * 13) > 0.3)
    ;[on.visible, off.visible] = [now, !now]
    glow.intensity = now ? Math.PI * 1.5 : 0
  })

  const keeper = s.someone(KEEPER, 'keeper', '#a9c4b8', ['#8a5a7a', '#5a6f9a', '#7a6a4a', '#5a8a6a'][who % 4], 0, Z - 5.4, 0, ['Next'], Math.PI)
  /** Nobody in here looks like they are from elsewhere, for as long as one doesn't know that there is an elsewhere. */
  const passes = (f: typeof keeper, seed: number) => {
    if (knows(story())) return
    const [old, p] = [f.alien, buildPerson('#fff6e2', seed)]
    p.root.position.copy(old.root.position)
    p.root.rotation.y = old.root.rotation.y
    s.root.remove(old.root)
    s.root.add(p.root)
    f.alien = { ...old, root: p.root, tick: (dt: number, pace: number, talks: boolean) => { p.stride(dt, pace, true); p.talk(talks) }, look: () => {}, dispose: () => { old.dispose(); p.dispose() } }
  }
  passes(keeper, 0.37)
  // they are behind a counter, and whoever wants something talks to them there
  s.folk.splice(s.folk.indexOf(keeper), 1)
  s.root.remove(keeper.alien.root)
  s.root.add(keeper.alien.root)
  keeper.alien.root.scale.setScalar(1.12)
  s.turns.push((dt, t) => { keeper.alien.tick(dt, 0, keeper.talk > 0); keeper.talk = Math.max(0, keeper.talk - dt); const o = keeper.alien.root; o.rotation.y = Math.atan2(o.position.x - s.me.x, o.position.z - s.me.z) * 0.9 + Math.sin(t * 0.7) * 0.05 })
  const says = (lines: string[], then?: () => void) => { keeper.talk = 3; sound.mumble(false); speak(KEEPER, lines, then ?? null) }
  const asks = (lines: string[], options: string[], then: (n: number) => void) => { keeper.talk = 3; sound.mumble(false); ask(KEEPER, lines, options, then) }
  const feel = (first: string) => asks([first], ['Cold', 'Warm', 'Like a sock'], (n) => (n === 1
    ? says(['Warm, three heels. Yes. That one does not stay in its box.', 'It came in alone, and it has pulled at the shelves ever since. Two of a kind do that. A wall does not bother them.', 'Hold on to yours, and go where it wants to go. Then bring me both. I need a signature.'], () => did('lost:ask'))
    : feel(n ? 'Everybody writes that down. Feel again.' : 'Then it is not the twin of ours. Feel again.')))
  const heels = (first: string) => asks([first], ['One', 'Two', 'Three'], (n) => (n === 2 ? feel('Three. And how does it feel?') : heels(n ? 'That one was picked up on Tuesday. Look at yours again.' : 'That would be all of them. Look at yours.')))
  const item = (first: string) => asks([first], ['A sock', 'It is hard to describe', 'My youth'], (n) => (n ? item(n === 1 ? 'They all are. Try anyway.' : 'Second hill, on the left. Nobody ever picks those up. And what else?') : heels('A sock. We have a few of those. How many heels?')))
  s.own.marks = () => (['lost:ask', 'lost:sign'].includes(at().on) ? [{ at: [0, Z + 4], name: 'The counter' }] : [])
  s.act(0, Z + 9, 13, () => ({ 'lost:ask': 'E: ask for your sock', sock: 'E: ask about your sock', 'lost:sign': 'E: show them the pair' } as Record<string, string>)[at().on] ?? 'E: ask what came in today', () => {
    const { on } = at()
    if (on === 'lost:ask') return asks(['Next.', 'There is nobody else here. There is still an order to things. Lost, or found?'], ['Lost', 'Found', 'Both'], (n) => item(`${['Everybody says that.', 'Then you would not be here.', 'Honest. We have a drawer for that.'][n]} What is it?`))
    if (on === 'sock') return says(['It is not in here. It is out there, and it is not standing still.', 'Yours knows the way. Go where it pulls.'])
    if (on === 'lost:sign') return says(['Both of them. Thirty-one years, and nobody has ever brought me both.', 'Hold them together. Closer.'], () => {
      shining = 0.01
      sound.clang(9)
      sound.warp('charge')
      did('lost:sign')
      s.later(3.4, () => says(['So that is what color the shelves are.', 'Keep them. They conduct, whatever it is that they conduct.', 'And give me that hand. There: now every gate knows that you belong here as well. Come in whenever you like, and wipe your feet.']))
    })
    says([TODAY[(Math.floor(Date.now() / 86_400_000) + who) % TODAY.length] + '.'])
  })
  // somewhere to stand in line, for one
  s.put(thing((q) => {
    for (const k of [-6, 6]) for (const z of [0, 7, 14]) {
      q.add(new T.CylinderGeometry(0.8, 0.9, 0.25, 14).translate(k, 0.12, z), GOLD, 40); bar(q, [k, 0, z], [k, 3.3, z], 0.24, GOLD); q.add(new T.SphereGeometry(0.28, 10, 7).translate(k, 3.5, z), GOLD, 60)
      if (z < 14) for (let i = 0; i < 6; i++) { const y = (n: number) => 3.1 - Math.sin((n / 6) * Math.PI) * 0.9; bar(q, [k, y(i), z + (i * 7) / 6], [k, y(i + 1), z + ((i + 1) * 7) / 6], 0.22, RED) }
    }
    // and a machine with numbers
    bar(q, [9, 0, 15], [9, 3.4, 15], 0.4, IRON); q.prism(rect(8.1, 14.3, 1.8, 1.4), 3.4, 5.4, RED); q.prism(rect(8.6, 15.7, 0.8, 0.3), 3.8, 4.1, CREAM)
  }), 0, Z + 8)
  let number = 8_114_206_311 + who
  s.act(9, Z + 26, 4, 'E: take a number', () => { sound.click(); say(`You are number ${(number++).toLocaleString('en-US')}. Now serving: 3`) })


  // ---------- socks ----------
  const area = HEAPS.hills.map(([, , r]) => r * r)
  const all = area.reduce((a, b) => a + b, 0)
  const up = new T.Vector3(0, 1, 0)
  s.root.add(many((q) => {
    const shape: Point[] = [[0, -1.6], [0.62, -1.6], [0.66, -0.36], [1.42, -0.2], [1.62, 0.12], [1.44, 0.36], [0.2, 0.36], [0, 0.1]]
    const [body, edge, trim] = [new T.Color(1, 1, 1), new T.Color(0.42, 0.38, 0.45), new T.Color(0.62, 0.6, 0.66)]
    q.flat(shape, () => 0.2, body)
    shape.forEach((a, i) => q.side(a, shape[(i + 1) % shape.length], [-0.1, -0.1], [0.2, 0.2], edge, false))
    q.flat([[0, -1.6], [0.62, -1.6], [0.62, -1.3], [0, -1.3]], () => 0.215, trim)
    q.flat([[1.12, -0.26], [1.42, -0.2], [1.62, 0.12], [1.44, 0.36], [1.12, 0.36]], () => 0.215, trim)
  }, 9400, (i, m, c) => {
    let [k, h] = [((i + 0.5) / 9400) * all, 0]
    while (k > area[h]) k -= area[h++]
    const [x0, z0, r] = HEAPS.hills[h]
    const [a, l] = [roll() * 6.283, Math.sqrt(roll()) * r * 1.02]
    const [x, z] = [x0 + Math.cos(a) * l, z0 + Math.sin(a) * l]
    const slope = new T.Vector3(high(x - 1, z) - high(x + 1, z), 2, high(x, z - 1) - high(x, z + 1)).normalize()
    const q = new T.Quaternion().setFromUnitVectors(up, slope).multiply(new T.Quaternion().setFromEuler(new T.Euler((roll() - 0.5) * 0.7, roll() * 6.283, (roll() - 0.5) * 0.7, 'YXZ')))
    m.compose(new T.Vector3(x, high(x, z) + 0.1 + roll() * 0.35, z), q, new T.Vector3().setScalar(1.15 + roll() * 0.75))
    c.set(BRIGHT[Math.floor(roll() * 10)]).lerp(paint('#f4efe2'), roll() * 0.35)
  }))
  s.act(-62, -40, 9, 'E: look for one of your own', () => { sound.step(false, true); say(pick(['A left one. They are all left ones', 'This one has a name in it. It is not yours, and not anybody’s', 'It is still warm. You put it back', 'It fits. You would rather not think about why', 'Wool. It has been through a dryer, and it holds that against you'])) })

  // ---------- a lake of single earrings ----------
  const { x: LX, z: LZ, r: LR } = HEAPS.lake
  s.put(thing((q) => q.flat(ring(56, LR - 3), () => 0, paint('#c98a34'))), LX, LZ, 0, 0, 1.5)
  const waves = [0, 1, 2].map((n) => {
    const hoop = (q: Solid) => (n === 1 ? q.add(new T.OctahedronGeometry(0.62), new T.Color(1, 1, 1), 20) : q.add(new T.TorusGeometry(0.62, 0.11, 4, 10), new T.Color(1, 1, 1), 60))
    const o = many(hoop, 620, (_, m, c) => {
      const [a, l] = [roll() * 6.283, Math.sqrt(roll()) * (LR - 2)]
      const [x, z] = [LX + Math.cos(a) * l, LZ + Math.sin(a) * l]
      m.compose(new T.Vector3(x, high(LX, LZ) + 1.55 + roll() * 0.3, z), new T.Quaternion().setFromEuler(new T.Euler(roll() * 1.1 + 0.9, roll() * 6, 0)), new T.Vector3().setScalar(0.7 + roll() * 1.3))
      c.set(['#ffd23f', '#ffe9a0', '#dfe7ea', '#ffb84a', n === 1 ? '#5ce0d0' : '#ffd23f', n === 1 ? '#ff7ab5' : '#e2a23a'][Math.floor(roll() * 6)])
    }, false)
    s.root.add(o)
    return o
  })
  s.turns.push((_, t) => waves.forEach((o, n) => (o.position.y = Math.sin(t * 0.8 + n * 2.1) * 0.16)))
  // the shoe is somebody's boat
  const boat = s.put(thing((q) => {
    const hull: Point[] = [[-2.4, -6], [2.4, -6], [3, -2], [2.6, 3], [1.6, 6.4], [-1.6, 6.4], [-2.6, 3], [-3, -2]]
    q.prism(hull, -0.6, 0.5, CREAM)
    hull.forEach((a, i) => { const b = hull[(i + 1) % hull.length]; const h = (p: Point) => (p[1] > 2 ? 2 : 3.6); q.side(a, b, [0.5, 0.5], [h(a), h(b)], paint('#4f6fc0')) })
    q.prism([[-2.6, 3], [2.6, 3], [1.6, 6.4], [-1.6, 6.4]], 1.9, 2.3, CREAM)
    for (const z of [-1.4, 0, 1.4]) bar(q, [-2.8, 3, z], [2.8, 3, z + 0.6], 0.2, CREAM)
  }), LX - 6, LZ + 6, 0.8, 0, 1.9)
  s.turns.push((_, t) => { boat.position.y = high(LX, LZ) + 1.9 + Math.sin(t * 0.8) * 0.3; boat.rotation.set(Math.sin(t * 0.6) * 0.04, 0.8 + Math.sin(t * 0.13) * 0.5, Math.sin(t * 0.9) * 0.05) })
  s.act(LX - LR - 2, LZ + 4, 10, 'E: reach into the lake', () => { sound.pour(); say(pick(['One pearl. It asks about its sister', 'A hoop, a hoop, a small silver fish, a hoop', 'None of them match. You check for longer than you meant to', 'Something down there reaches back, politely'])) })

  // ---------- umbrellas ----------
  const canopy = (r: number, h: number, a: string, b: string) => (q: Solid) => {
    const [n, low] = [8, h - r * 0.42]
    const p = (i: number, l: number, y: number): [number, number, number] => [Math.cos((i / n) * 6.2832) * l, y, Math.sin((i / n) * 6.2832) * l]
    for (let i = 0; i < n; i++) {
      const c = paint(i % 2 ? a : b)
      const [m, o] = [p(i, r * 0.62, h - r * 0.13), p(i + 1, r * 0.62, h - r * 0.13)]
      const [e, f, dip] = [p(i, r, low), p(i + 1, r, low), p(i + 0.5, r * 0.88, low + r * 0.1)]
      q.triangles([[0, h, 0], m, o, m, e, dip, m, dip, o, o, dip, f], c)
      q.line([0, h, 0], m, e, dip, f)
      bar(q, [0, h - r * 0.5, 0], m, 0.12, IRON)
    }
    bar(q, [0, -0.4, 0], [0, h + r * 0.14, 0], 0.42, i_(a))
  }
  const i_ = (c: string) => paint(c).lerp(INK, 0.72)
  const WOODS = { x: 126, z: -164, r: 66 }
  const stood: Point[] = []
  for (let n = 0; n < 400 && stood.length < 46; n++) {
    const [a, l] = [roll() * 6.283, Math.sqrt(roll()) * WOODS.r]
    const p: Point = [WOODS.x + Math.cos(a) * l, WOODS.z + Math.sin(a) * l]
    if (stood.some((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) < 12.5) || Math.hypot(p[0] - SPOTS[1][0], p[1] - SPOTS[1][1]) < 7) continue
    stood.push(p)
    const [r, h] = [7 + roll() * 6, 12 + roll() * 15]
    const c = BRIGHT[Math.floor(roll() * 10)]
    const o = s.put(thing(canopy(r, h, c, roll() < 0.4 ? c : BRIGHT[Math.floor(roll() * 10)])), p[0], p[1], roll() * 6, 1.1)
    o.rotation.z = (roll() - 0.5) * 0.16
    if (stood.length % 6 === 0) { const pace = 0.15 + roll() * 0.3; s.turns.push((dt) => void (o.rotation.y += dt * pace)) }
  }
  s.act(WOODS.x - WOODS.r + 6, WOODS.z + 30, 9, 'E: listen', () => { sound.pour(); say('It is raining in there. Only on the inside of the umbrellas') })

  // ---------- a train of thought ----------
  const [RX, RZ] = [52, 44]
  const way = (a: number): [number, number, number] => { const [x, z] = [Math.cos(a) * RX, -62 + Math.sin(a) * RZ]; return [x, high(x, z), z] }
  s.root.add(thing((q) => {
    for (let i = 0; i < 90; i++) {
      const [a, b] = [(i / 90) * 6.2832, ((i + 1) / 90) * 6.2832]
      const [p, o] = [way(a), way(b)]
      const [u, v] = [Math.cos(a), Math.sin(a) * (RX / RZ)]
      const l = Math.hypot(u, v)
      const side = (t: [number, number, number], k: number, y: number): [number, number, number] => [t[0] + (u / l) * k, t[1] + y, t[2] + (v / l) * k]
      bar(q, side(p, -1.5, 0.08), side(p, 1.5, 0.08), 0.42, PLANK)
      for (const k of [-0.9, 0.9]) bar(q, side(p, k, 0.32), side(o, k, 0.32), 0.14, IRON)
    }
  }))
  const wheels = (q: Solid, z: number) => { for (const k of [-0.95, 0.95]) for (const o of [-1.1, 1.1]) q.add(new T.CylinderGeometry(0.5, 0.5, 0.25, 12).rotateZ(Math.PI / 2).translate(k, 0.85, z + o), INK, 40) }
  const cars = [
    (q: Solid) => { wheels(q, 0); q.prism(rect(-1, -2, 2, 4), 1, 1.5, INK); q.add(new T.CylinderGeometry(0.9, 0.9, 2.5, 14).rotateX(Math.PI / 2).translate(0, 2.3, -0.7), paint('#35b8ae'), 40); q.prism(rect(-1.05, 0.5, 2.1, 1.5), 1.5, 4, paint('#ff7ab5')); q.prism(rect(-1.3, 0.2, 2.6, 2.1), 4, 4.3, CREAM); q.add(new T.CylinderGeometry(0.5, 0.25, 1.2, 10).translate(0, 3.7, -1.4), GOLD, 40); q.add(new T.SphereGeometry(0.24, 8, 6).translate(0, 2.4, -2), CREAM, 60) },
    ...['#ffb84a', '#7cc8ff'].map((c) => (q: Solid) => { wheels(q, 0); q.prism(rect(-1.1, -1.9, 2.2, 3.8), 1.1, 2.7, paint(c), paint(c).multiplyScalar(0.8)) }),
    // the last car has it: a light bulb, and it is not on
    (q: Solid) => { wheels(q, 0); q.prism(rect(-1.1, -1.9, 2.2, 3.8), 1.1, 1.7, RED); q.add(new T.SphereGeometry(0.95, 14, 10).translate(0, 3.6, 0), paint('#dbe6ea'), 80); q.add(new T.CylinderGeometry(0.45, 0.4, 0.9, 10).translate(0, 2.2, 0), IRON, 60) },
  ].map((draw) => s.put(thing(draw), 0, 0))
  const thought = new T.Vector3()
  s.turns.push((_, t) => cars.forEach((o, n) => {
    const a = -t * 0.17 + n * 0.09
    const [[x, y, z], [p, , q]] = [way(a), way(a - 0.02)]
    o.position.set(x, y, z)
    o.rotation.y = Math.atan2(x - p, z - q)
    if (!n) thought.copy(o.position)
  }))
  s.hints.push(() => (Math.hypot(thought.x - s.me.x, thought.z - s.me.z) < 16 ? 'A train of thought. You had better not get in its way' : null))

  // ---------- what else there is ----------
  {
    const [x, z] = [-44, 12]
    s.put(thing((q) => { q.prism(ring(30, 12), 0, 1.6, INK, IRON); q.prism(ring(24, 7), 1.6, 3, IRON); bar(q, [0, 3, 0], [0, 9, 0], 0.5, INK) }), x, z, 0, 12.4)
    const b = board('FLIGHT 0: ANY MINUTE NOW', 1.6, '#ffb84a', '#1d1526')
    s.put(b, x, z, 0.7, 0, 9.6)
    const bags = s.put(thing((q) => { for (let i = 0; i < 9; i++) { const a = i * 40; const [p, o] = turned(0, 0, a, [0, 9.5]); const c = paint(BRIGHT[(i * 7) % 10]); const h = 2 + ((i * 5) % 3) * 0.6; q.prism(rect(-1.7, -0.7, 3.4, 1.4).map((v) => turned(p, o, a + (i % 3) * 14, v)), 0, h, c, c.clone().multiplyScalar(0.82)); bar(q, turned3(p, o, a, -0.5, h), turned3(p, o, a, 0.5, h), 0.16, INK) } }), x, z, 0, 0, 1.62)
    s.turns.push((dt) => void (bags.rotation.y += dt * 0.14))
    s.act(x + 10, z - 10, 9, 'E: wait for your suitcase', () => { sound.beep(false); say(pick(['It is the next one. It is always the next one', 'That one looks like yours. It has never been yours', 'A child goes by on the belt, waving. Nobody else seems to mind'])) })
  }
  s.put(thing((q) => {
    q.add(new T.CylinderGeometry(2.6, 2, 3.6, 18, 1, true).translate(0, 1.8, 0), IRON, 40)
    for (let i = 0; i < 60; i++) { const [a, l] = [roll() * 6.28, Math.sqrt(roll()) * 2.2]; q.add(new T.CylinderGeometry(0.34, 0.34, 0.8, 8).rotateX(roll() * 3).rotateZ(roll() * 3).translate(Math.cos(a) * l, 3.3 + (1 - l / 2.2) * 1.1, Math.sin(a) * l), paint(i % 3 ? '#cfd6dc' : '#aab4bd'), 40) }
  }), 27, -24, 0, 3)
  s.put(board('10 MM', 1.7, '#1d1526', '#ffe45c'), 27, -24, 0.2, 0, 7.4)
  s.act(27, -20, 7, 'E: take a socket', () => { sound.clang(4); say(pick(['Every 10 millimeter socket there ever was. You take one. You have already lost it', 'You take three, to be safe. By the time you look, it is none'])) })
  s.put(thing((q) => { for (let i = 0; i < 46; i++) { const [w, d] = [2 + ((i * 5) % 4) * 0.4, 1.8 + ((i * 3) % 4) * 0.35]; q.prism(rect(-w / 2 + Math.sin(i * 0.31) * 0.6, -d / 2 + Math.cos(i * 0.23) * 0.4, w, d), i * 0.3, i * 0.3 + 0.24, paint(BRIGHT[(i * 7) % 10]).lerp(CREAM, 0.3)) } }), -27, -26, 0.3, 2.4)
  s.act(-27, -22, 7, 'E: try a lid', () => { sound.click(); say(pick(['It does not fit. None of them has ever fit', 'Nearly. That is worse'])) })
  // it is waiting
  const shoe = s.put(thing((q) => {
    q.prism([[-2, -5], [2, -5], [2.3, 0], [2.2, 4], [1, 6], [-1, 6], [-2.2, 4], [-2.3, 0]], 0, 1.2, CREAM)
    q.prism([[-1.8, -4.8], [1.8, -4.8], [2, 0.5], [-2, 0.5]], 1.2, 5, RED); q.prism([[-2, 0.5], [2, 0.5], [2, 4], [0.9, 5.7], [-0.9, 5.7], [-2, 4]], 1.2, 3, RED)
    for (const z of [-0.4, 0.8, 2]) bar(q, [-1.7, 5 - (z + 0.6) * 0.75, z], [1.7, 5 - (z + 0.6) * 0.75, z + 0.4], 0.24, CREAM)
    bar(q, [0, 5, -3], [0, 420, -3], 0.09, CREAM)
  }), 64, -92, 0.6, 0, 26)
  let fall = 0
  s.turns.push((dt, t) => { fall = Math.max(0, fall - dt * 0.35); shoe.position.y = high(64, -92) + 26 - Math.sin(Math.min(1, fall) * Math.PI) * 9; shoe.rotation.z = Math.sin(t * 0.7) * 0.06 })
  s.act(64, -92, 9, 'E: look up', () => { fall = 1; sound.thump(3); say('The other shoe. It has not dropped yet') })
  // where to
  s.put(thing((q) => post(q, 0, 0, 8.6)), 11, -2, 0, 0.7)
  ;([['↑ COUNTER', 7.9, '#ffe45c'], ['← SOCKS', 6.1, '#ff8a3d'], ['EARRINGS →', 4.3, '#5ce0d0'], ['UMBRELLAS ↗', 2.5, '#b98cff']] as const).forEach(([name, y, c]) => {
    const b = board(name, 1.6, '#1d1526', c)
    // with a plank behind it, or it could be read from the back
    const { x: w, y: h } = new T.Box3().setFromObject(b).getSize(new T.Vector3())
    b.add(thing((q) => q.prism(rect(-w / 2 + 0.12, -0.28, w - 0.24, 0.2), -h / 2 + 0.12, h / 2 - 0.12, PLANK)))
    s.put(b, 11, -1.6, -0.1, 0, y)
  })
  for (const [z, seed] of [[-2, 3], [-14, 4], [-26, 5]] as const) { const a = drawing(5, 7, 600, [[[300, 780], [304, 140]], [[140, 340], [300, 120], [464, 330]]], 74, '#4f6fc0', seed + who); a.to(1); a.mesh.rotation.x = -Math.PI / 2; a.mesh.position.set(0, high(0, z) + 0.12, z); s.root.add(a.mesh) }
  // what was let go of
  for (const n of [0, 1, 2]) {
    const g = s.put(thing((q) => { for (let i = 0; i < 9; i++) { const [a, l, y] = [roll() * 6.28, 40 + roll() * 190, roll() * 190]; const [x, z] = [Math.cos(a) * l, Math.sin(a) * l]; q.add(new T.SphereGeometry(2, 14, 10).scale(1, 1.18, 1).translate(x, y, z), paint(['#d5402f', '#ffb84a', '#7cc8ff'][n]), 60); q.add(new T.ConeGeometry(0.4, 0.6, 6).translate(x, y - 2.5, z), paint('#7f2b2f'), 60); q.line([x, y - 2.7, z], [x + 0.4, y - 6, z], [x - 0.3, y - 10, z]) } }), 0, -80, 0, 0, 60)
    s.turns.push((dt, t) => { g.rotation.y += dt * 0.012 * (n + 1); g.position.y = high(0, -80) + 60 + Math.sin(t * 0.23 + n * 2) * 9 })
  }
  // a wall that somebody has lost, with the light still on
  const [WX, WZ] = [-74, -214]
  s.put(thing((q) => {
    q.prism(rect(-10, -0.5, 20, 1), 0, 11, paint('#8fb3a6'), paint('#a9cbbd'))
    q.prism(rect(-10.1, 0.5, 20.2, 0.15), 0, 0.7, CREAM); q.prism(rect(-10.2, -0.7, 20.4, 1.4), 11, 11.5, CREAM)
    // a switch, and a picture of where it used to be
    q.prism(rect(-7.2, 0.5, 0.6, 0.1), 4.2, 5.1, CREAM); q.prism(rect(-6.98, 0.6, 0.16, 0.1), 4.55, 4.8, IRON)
    q.prism(rect(3, 0.5, 4.6, 0.2), 4.4, 8, WOOD); q.prism(rect(3.3, 0.7, 4, 0.04), 4.7, 7.7, paint('#dfe7ea')); q.prism(rect(4.4, 0.74, 1.8, 0.04), 4.9, 6.6, paint('#a9cbbd'))
  }), WX, WZ)
  s.wall(WX, WZ, 20.4, 1.4, 12)
  s.lamp(WX, 9, WZ + 7, '#ffe0a8', 40, 1.2)
  s.act(WX - 7, WZ + 4, 4, 'E: flip the switch', () => { sound.click(); say('Somewhere, in a house without this wall, a light goes out') })

  passes(s.someone('A man with a flag', 'block', '#ffb4a2', '#4f6fc0', -22, -8, 10, ['Have you seen a group? About forty people, yellow caps. It was 1998', 'I only turned around to count them']), 0.21)
  s.someone('Somebody’s imaginary friend', 'blob', '#b98cff', '#35b8ae', 26, -46, 14, ['He turned nine. It is fine. I like it here', 'Do you want to be a pirate? No? He always wanted to be a pirate'])
  passes(s.someone('A lady at the lake', 'stilt', '#8fd66a', '#d5402f', LX - LR - 8, LZ - 12, 6, ['I found the one I lost in the first week. That was in spring. Now I am looking for one that goes with it', 'They are all so nice, and all so alone']), 0.62)
  passes(s.someone('A captain', 'bowl', '#7ac8ff', '#2a3f6a', 70, -120, 16, ['I am not lost. The sea is', 'If you see a harbor, tell it I am still coming']), 0.84)

  // ---------- the twin ----------
  const [mine, other] = [sock(), sock()]
  s.root.add(mine, other)
  let hop: { from: Point; to: Point; time: number; long: number } | null = null
  let caught = 0
  const spot = (n: number): Point => SPOTS[Math.min(2, n)]
  const held = { x: 0, z: 0, r: 0, hint: '', do: () => {} }
  s.acts.push(held)
  const grab = () => {
    const { on, now } = at()
    if (on !== 'sock' || hop || caught) return
    if (now < 2) {
      sound.warp('drop')
      hop = { from: spot(now), to: spot(now + 1), time: 0, long: Math.hypot(spot(now + 1)[0] - spot(now)[0], spot(now + 1)[1] - spot(now)[1]) / 40 }
      say(now ? 'It lets go of the umbrella, and leaves over your head' : 'You have it. You do not have it. It is very fast for a sock')
      return did('sock')
    }
    caught = 0.01
    sound.warp('charge')
  }
  let beat = 0
  s.turns.push((dt, t) => {
    const { on, now } = at()
    const e = eyes()
    const seek = on === 'sock'
    mine.visible = seek || on === 'lost:sign'
    other.visible = seek || on === 'lost:sign'
    held.r = 0
    if (!mine.visible) return
    // in one's own left hand, with the toe to where it wants to go
    const [fx, fz, sx, sz] = [-Math.sin(e.yaw), -Math.cos(e.yaw), Math.cos(e.yaw), -Math.sin(e.yaw)]
    const inHand = (o: T.Object3D, side: number) => { const [c, p] = [Math.cos(e.pitch), Math.sin(e.pitch)]; o.position.set(e.x + fx * (0.95 * c + 0.38 * p) + sx * side, e.y + 0.95 * p - 0.38 * c, e.z + fz * (0.95 * c + 0.38 * p) + sz * side) }
    inHand(mine, on === 'lost:sign' ? -0.2 : -0.36)
    if (on === 'lost:sign') {
      inHand(other, 0.02)
      const close = 0.02 * Math.sin(t * 17)
      for (const [o, k] of [[mine, 1], [other, -1]] as const) { o.scale.setScalar(0.085); o.rotation.set(0, e.yaw + (k > 0 ? 0 : Math.PI), close * k) }
      return
    }
    // where the other one is
    let [x, z] = spot(now)
    if (hop) {
      hop.time += dt
      const k = Math.min(1, hop.time / hop.long)
      ;[x, z] = [hop.from[0] + (hop.to[0] - hop.from[0]) * k, hop.from[1] + (hop.to[1] - hop.from[1]) * k]
      const step = hop.time * 1.5
      other.position.set(x, high(x, z) + 0.4 + Math.abs(Math.sin(step * Math.PI)) * 6, z)
      other.rotation.set(0, Math.atan2(-(hop.to[1] - hop.from[1]), hop.to[0] - hop.from[0]), Math.cos(step * Math.PI) * 0.5)
      other.scale.setScalar(1)
      if (k === 1) hop = null
    } else if (now === 0) {
      other.position.set(x, high(x, z) + 0.7 + Math.abs(Math.sin(t * 3)) * 0.7, z)
      other.rotation.set(0, Math.sin(t * 0.9) * 0.6, Math.sin(t * 7) * 0.14)
    } else if (now === 1) {
      other.position.set(x, high(x, z) + 4.4, z)
      other.rotation.set(0, t * 0.7, Math.sin(t * 2.2) * 0.35)
    } else {
      // only the toe comes out of the wall
      const out = caught ? Math.min(1, caught / 1.3) : 0
      other.position.set(WX - 1, high(WX, WZ) + 3.6 + Math.sin(t * 9) * 0.06, WZ - 1.55 + out * 3.4 + Math.sin(t * 5) * 0.12)
      other.rotation.set(0, -Math.PI / 2, 0)
      if (caught && (caught += dt) > 1.7) { caught = 0; sound.clang(6); did('sock') }
    }
    const [dx, dz] = [x - e.x, z - e.z]
    const far = Math.hypot(dx, dz)
    const pull = Math.max(0.15, 1 - far / 260)
    // it tugs, and more often the closer it gets
    beat += dt * (0.9 + pull * pull * 4)
    const tug = Math.max(0, Math.sin(beat * Math.PI * 2)) ** 3
    if (Math.floor(beat) !== Math.floor(beat - dt * (0.9 + pull * pull * 4)) && !hop) sound.tock(0.08 + pull * 0.2)
    mine.rotation.set(0, Math.atan2(-dz, dx), Math.sin(t * 11) * 0.05 * pull)
    mine.scale.set(0.088 * (1 + tug * 0.55 * pull), 0.088 * (1 - tug * 0.14 * pull), 0.088)
    mine.position.x += (dx / (far || 1)) * tug * 0.07 * pull
    mine.position.z += (dz / (far || 1)) * tug * 0.07 * pull
    if (!hop && !caught) Object.assign(held, { x: now === 2 ? WX - 1 : x, z: now === 2 ? WZ + 5 : z, r: 8.5, hint: now === 2 ? 'E: hold your sock against the wall' : 'E: grab it', do: grab })
  })
  s.hints.push(() => {
    const { on, now } = at()
    if (on !== 'sock') return null
    if (hop) return 'There it goes'
    const e = eyes()
    const [x, z] = spot(now)
    const off = Math.atan2(Math.sin(Math.atan2(-(x - e.x), -(z - e.z)) - e.yaw), Math.cos(Math.atan2(-(x - e.x), -(z - e.z)) - e.yaw))
    return `Your sock pulls ${Math.abs(off) < 0.35 ? 'straight ahead' : Math.abs(off) > 2.5 ? 'back the way you came' : off > 0 ? 'to the left' : 'to the right'}`
  })

  yield* lostland(s, many)

  // ---------- the sky: somebody has drawn it on ----------
  const sky = new T.Group()
  const hang = (x: number, y: number, z: number, size: number, wide: number, tall: number, lines: Point[][], thick = 9, color = '#eef0ea') => {
    const c = drawing(size, (size * tall) / wide, 1024, lines.map((l) => l.map(([u, v]): Point => [(u / wide) * 1024, (v / wide) * 1024])), thick, color, Math.round(x * 99 + y * 7 + who) + 200)
    c.to(1)
    Object.assign(c.material, { fog: false, polygonOffset: false })
    c.mesh.position.set(x, y, z).normalize().multiplyScalar(7000)
    c.mesh.lookAt(0, 0, 0)
    c.mesh.renderOrder = -50
    sky.add(c.mesh)
  }
  // the sun is where the light comes from, or there would be complaints
  hang(0.7, 0.62, 0.55, 2600, 100, 100, [curl(50, 50, 3, 0, 20, 22), curl(50, 50, 23), ...Array.from({ length: 12 }, (_, i): Point[] => { const a = i * 0.5236; const l = i % 2 ? 46 : 38; return [[50 + Math.cos(a) * 28, 50 + Math.sin(a) * 28], [50 + Math.cos(a) * l, 50 + Math.sin(a) * l]] })], 13, '#ffe9a8')
  hang(-0.75, 0.5, -0.6, 1500, 100, 100, [curl(50, 50, 34, 0.7, 5.6), curl(66, 50, 25, 1.25, 5.05), curl(38, 40, 4), curl(30, 60, 3)], 11)
  const puff: Point[] = [...curl(24, 40, 13, 2.2, 4.9), ...curl(46, 28, 18, 3.6, 5.9), ...curl(72, 36, 14, 4.2, 7.4), [70, 52], [20, 52]]
  for (const [x, y, z, size] of [[-0.2, 0.34, -1, 2300], [0.85, 0.3, -0.7, 1900], [-1, 0.26, 0.2, 2100], [0.3, 0.42, 1, 2000], [0.45, 0.72, -0.8, 1500]] as const) hang(x, y, z, size, 100, 62, [puff, curl(46, 38, 7, 3.5, 7), curl(68, 42, 5, 3.6, 7)], 8)
  // a kite nobody holds, a paper plane, and stars that somebody has joined up
  hang(0.36, 0.5, -1, 1300, 100, 130, [[[50, 4], [78, 36], [50, 74], [22, 36], [50, 4], [50, 74]], [[22, 36], [78, 36]], [[50, 74], [58, 86], [44, 98], [56, 110], [48, 126]], [[52, 86], [64, 82], [63, 91], [52, 86]], [[43, 99], [54, 95], [54, 104], [43, 99]]], 9, '#ffb8a8')
  hang(-0.55, 0.62, -0.95, 1500, 120, 70, [[[8, 30], [70, 6], [48, 40], [8, 30], [38, 34], [70, 6]], [[38, 34], [36, 48], [48, 40]], ...Array.from({ length: 7 }, (_, i): Point[] => [[52 + i * 9, 48 + Math.sin(i) * 7], [57 + i * 9, 49 + Math.sin(i + 0.5) * 7]])], 8)
  hang(-1, 0.72, -0.1, 1700, 100, 90, [curl(24, 26, 13), curl(24, 26, 5), [[36, 31], [84, 58]], [[84, 58], [79, 68]], [[74, 53], [69, 63]], ...[[24, 13], [11, 26], [37, 31], [60, 45], [84, 58]].flatMap(([x, y]): Point[][] => [[[x - 3, y], [x + 3, y]], [[x, y - 3], [x, y + 3]]])], 8, '#cfe6ff')
  hang(0.95, 0.78, 0.1, 1000, 60, 100, [[...curl(30, 28, 18, 3.3, 7.5), [30, 52], [30, 68]], curl(30, 84, 3)], 13)
  const dots = new Float32Array(700 * 3)
  for (let i = 0; i < 700; i++) { const v = new T.Vector3(roll() * 2 - 1, roll() * 1.1 - 0.05, roll() * 2 - 1).normalize().multiplyScalar(7200); dots.set(v.toArray(), i * 3) }
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dots, 3)), still(new T.PointsMaterial({ color: '#dfe6e2', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.7, depthWrite: false })))
  stars.renderOrder = -51
  sky.add(stars)
  s.sky.push(sky)
}
/** Where the twin is, one after the other. */
const SPOTS: [Point, Point, Point] = [[-104, -70], [128, -160], [-75, -212]]
function turned3(x: number, z: number, turn: number, u: number, y: number): [number, number, number] { const [a, b] = turned(x, z, turn, [u, 0]); return [a, y + 0.3, b] }
