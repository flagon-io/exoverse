/** The raised beds: what grows in them, and the hand that works them. One kneels down at a bed, and the rest happens in Bed.tsx. */
import * as T from 'three'
import { fresh } from '@/rules/base/fresh'
import { countdown, countOf, CROPS, cropOf, fits, cropParts, gardenParts, GROUND, grown, inGround, isBed, middleOf, nextRipe, ripeIn, squareAt, strings, thirsty } from '@/rules/things/garden'
import { HOME, inside, turned } from '@/rules/home/house'
import { blocks, type Item } from '@/rules/home/layout'
import type { Part } from '@/rules/home/furniture'
import type { Plot, Sown } from '@/rules/things/garden'
import type { Bare } from '@/rules/play/walk'
import { backyard, homeSpot } from '@/scene/homes/around'
import { garden, type Laid, tend } from '@/state/garden'
import { lift } from '@/scene/earth/land'
import type { Neighborhood } from '@/scene/earth/neighborhood'
import { letGo, note, setHud } from '@/state/game'
import { nest } from '@/state/me'
import { earn, feat, pay } from '@/state/purse'
import type { Solid } from '@/engine/paint/solid'
import type { startSound } from '@/engine/sound/sound'
import { clock, deed, story } from '@/state/story'
import { wants } from '@/rules/story/story'

const ARM = 10 // feet from the eyes to the soil
/** The box somebody leaves in the yard of whoever needs a bed and has none. */
const BOX = 'laid box'
/** What a bed costs. */
export const BED = 20
/** A bed on the plan of the home. loose: whether it was put down while playing, and can be moved. */
export type Board = Plot & { key: string; turn: number; loose: boolean }
export type Gardener = ReturnType<typeof startGarden>['gardener']
/** y: of its soil. */
type Bed = { key: string; x: number; y: number; z: number; w: number; d: number; turn: number; laid?: Laid }
type Grown = { o: T.Group; look: string }
type Shown = { root: T.Group; plants: Map<string, Grown>; name: string }
type Eyes = { x: number; y: number; z: number; yaw: number; pitch: number; afoot: boolean; raining: boolean }

export function startGarden(scene: T.Object3D, hood: Neighborhood, items: Item[], sound: ReturnType<typeof startSound>, changed: () => void) {
  const root = new T.Group()
  scene.add(root)
  const paint = (list: Part[]) => (s: Solid, tone: (k: number) => T.Color) => list.forEach((p) => p.tone !== 'none' && s.part(p, 0, 0, 0, 0, hood.color(p.tone, tone)))
  const shown = new Map<string, Shown>()
  let beds: Bed[] = []
  let aim: Bed | null = null
  /** The square under one's eyes, and what was ripe the last time that anybody looked. */
  let square: number | null = null
  let ready: Set<string> | null = null
  let [time, look, mine, gift] = [0, 0, '', 1]

  /** Every bed there is around here, where it is in the scene now. */
  function find(): Bed[] {
    const h = hood.home()
    const at = (x: number, z: number) => turned(h.x, h.z, h.turn, [x, z])
    const yard = HOME.plan.site.solids.flatMap(([kind, q, , high], i): Bed[] => {
      if (kind !== 'bed') return []
      const [xs, zs] = [q.map((p) => p[0]), q.map((p) => p[1])]
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
      const [x, z] = at((x0 + x1) / 2, (z0 + z1) / 2)
      return [{ key: `yard ${i}`, x, y: high, z, w: x1 - x0, d: z1 - z0, turn: h.turn }]
    })
    const own = items.filter((i) => isBed(i.kind)).map((i): Bed => { const [x, z] = at(i.x, i.z); return { key: i.key, x, y: i.y + i.h - 0.12, z, w: i.w, d: i.d, turn: i.turn + h.turn } })
    const laid = garden().laid.map((l): Bed => { const [x, z] = hood.scene(l.at); return { key: l.id, x, y: 0.88, z, w: l.w, d: l.d, turn: l.turn, laid: l } })
    return [...yard, ...own, ...hood.beds(), ...laid]
  }
  /** How much higher the soil is than the land has a small thing on it, since a bed of boards doesn't follow every bump under it. */
  function sag(b: Bed, u: number, v: number) {
    const at = (p: number, q: number) => lift(...turned(b.x, b.z, b.turn, [p, q]))
    const [i, j] = [u / b.w + 0.5, v / b.d + 0.5]
    const [nw, ne, sw, se] = [at(-b.w / 2, -b.d / 2), at(b.w / 2, -b.d / 2), at(-b.w / 2, b.d / 2), at(b.w / 2, b.d / 2)]
    return (nw * (1 - i) + ne * i) * (1 - j) + (sw * (1 - i) + se * i) * j - at(u, v)
  }
  function draw(now: number, eyes: Eyes) {
    const sown = story().garden
    const near = new Set<string>()
    for (const b of beds) {
      if (Math.hypot(b.x - eyes.x, b.z - eyes.z) > 260) continue
      near.add(b.key)
      let s = shown.get(b.key)
      if (!s) {
        s = { root: new T.Group(), plants: new Map(), name: b.key }
        const size = `${b.w} ${b.d}`
        if (b.laid) s.root.add(hood.thing(`garden bed ${size}`, paint(gardenParts(b.w, 1, b.d))))
        else if (b.key.startsWith('yard')) { const o = hood.thing(`garden strings ${size}`, paint(strings(b.w, b.d, 0))); o.position.y = b.y; s.root.add(o) }
        root.add(s.root)
        shown.set(b.key, s)
      }
      s.root.position.set(b.x, 0, b.z)
      s.root.rotation.y = (-b.turn * Math.PI) / 180
      const all = Object.entries(sown[b.key] ?? {}).flatMap(([i, list]) => list.map((what) => ({ i: +i, what, name: `${i} ${what.c} ${what.q}` })))
      const here = new Set(all.map((a) => a.name))
      for (const [k, g] of s.plants) if (!here.has(k)) { g.o.removeFromParent(); s.plants.delete(k) }
      for (const { i, what, name } of all) {
        const crop = cropOf(what.c)
        if (!crop) continue
        const p = grown(what, now)
        const wet = what.wet > now
        const kind = p < 0.1 ? `sprout ${what.q}` : `${what.c} ${what.q} ${p >= 1}`
        const look = `${kind} ${wet}`
        let g = s.plants.get(name)
        if (g?.look !== look) {
          g?.o.removeFromParent()
          const o = new T.Group()
          o.add(p < 0.1 ? hood.thing(`garden ${kind}`, paint([-0.25, 0.25].flatMap((x, a) => [-0.25, 0.25].flatMap((z, c): Part[] => (what.q & (1 << (a + c * 2)) ? [{ form: 'ball', x: [x - 0.09, x + 0.01], y: [0, 0.16], z: [z - 0.05, z + 0.05], tone: '#8fd05a' }, { form: 'ball', x: [x, x + 0.1], y: [0.03, 0.2], z: [z - 0.05, z + 0.05], tone: '#a6de6c' }] : []))))) : hood.thing(`garden ${kind}`, paint(cropParts(crop, p >= 1, what.q))))
          if (wet) o.add(hood.thing('garden wet', (d) => d.prism([[-0.46, -0.46], [0.46, -0.46], [0.46, 0.46], [-0.46, 0.46]], 0, 0.045, new T.Color('#35251f'))))
          s.root.add(o)
          s.plants.set(name, (g = { o, look }))
        }
        const [u, v] = middleOf(b.w, b.d, i)
        g.o.position.set(u, b.y + sag(b, u, v), v)
        const size = p < 0.1 ? 0.6 + p * 4 : p >= 1 ? 1 + Math.sin(time * 3 + i) * 0.03 : 0.3 + p * 0.65
        // only its height: what shares a square stays in its corner
        g.o.children[0].scale.set(1, size, 1)
      }
    }
    for (const [key, s] of shown) if (!near.has(key)) { s.root.removeFromParent(); shown.delete(key) }
  }
  /** Whoever has to sow something and has no bed finds a box in the yard. */
  function lend() {
    if (nest() || !wants(story(), 'grow:sown') || beds.some((b) => b.laid || b.key.startsWith('yard')) || items.some((i) => isBed(i.kind))) return
    const at = backyard(hood, true, 8) ?? backyard(hood, true, 4) ?? backyard(hood, true)
    if (!at) return
    tend({ laid: [...garden().laid, { id: BOX, at: hood.where(...at), turn: homeSpot(hood).turn, w: 4, d: 2 }] })
    note('Gus has left a box of soil in your backyard. He says he had one too many', 'bed')
    anew()
  }
  /** What a square asks for by itself. */
  const todo = (all: Sown[], now: number) => (all.some((s) => grown(s, now) >= 1) ? 'pick' : all.some((s) => thirsty(s, now)) ? 'water' : null)
  /** One square, by hand; q: the quarters under it. What is planned there gets sown, and otherwise the seeds one carries. A stroke that began with watering only waters. */
  function work(key: string, square: number, q: number, tool: 'pull' | null, only: string | null): { what: string; say?: string } | null {
    if (!beds.some((b) => b.key === key)) return null
    const now = clock()
    const all = story().garden[key]?.[square] ?? []
    const meant = garden().plan[key]?.[square]
    const lacks = (meant ?? []).filter((m) => !all.some((s) => s.c === m.c))
    const seed = cropOf(garden().seed) ?? CROPS[0]
    const able = { pull: !!all.length, sow: meant ? lacks.length > 0 : fits(all, seed, q), pick: all.some((s) => grown(s, now) >= 1), water: all.some((s) => thirsty(s, now)) }
    const next = tool ?? (only as keyof typeof able) ?? (['pick', 'sow', 'water'] as const).find((k) => able[k])
    if (!next || !able[next]) return null
    if (next === 'sow') {
      const put = (meant ? lacks : [{ c: seed.letter, q }]).filter((m) => deed({ do: 'sow', bed: key, square, crop: m.c, q: m.q }))
      if (!put.length) return inGround(story().garden) >= GROUND ? { what: 'full', say: 'That is all one person can look after' } : null
    }
    if (next === 'pull' && !deed({ do: 'pull', bed: key, square, q })) return null
    if (next === 'water') {
      if (!deed({ do: 'water', bed: key, squares: [square] })) return null
      sound.click()
    } else if (next !== 'pick') sound.step(false, false)
    if (next !== 'pick') return { what: next }
    const had = story().cash
    const done = deed({ do: 'pick', bed: key, square })
    if (!done) return null
    const got = all.filter((s) => grown(s, now) >= 1).map((s) => {
      const crop = cropOf(s.c)!
      const n = countOf(crop, s.q)
      feat('picked', n)
      return `${n > 1 ? `${n} × ` : ''}${crop.name}`
    })
    // what the quests pay on top is not for the vegetables
    const cash = done.story.cash - had - done.finished.reduce((n, f) => n + (f.pays?.cash ?? 0), 0)
    sound.coin()
    return { what: next, say: `${got.join(', ')}  ${cash > 0 ? `+$${cash}, and a handful for the kitchen` : 'A handful for the kitchen. The neighbors have enough for now'}` }
  }
  /** Between the scene and the plan of the home, which the drawing in Bed.tsx is in. */
  const onPlan = (x: number, z: number) => { const h = hood.home(); return turned(0, 0, -h.turn, [x - h.x, z - h.z]) }
  const inScene = (x: number, z: number) => { const h = hood.home(); return turned(h.x, h.z, h.turn, [x, z]) }
  const anew = () => { beds = find(); changed() }
  const gardener = {
    work,
    /** The beds within a walk of one of them. */
    beds(key: string): Board[] {
      const h = hood.home()
      const me = beds.find((b) => b.key === key)
      return me ? beds.filter((b) => Math.hypot(b.x - me.x, b.z - me.z) < 150).map((b) => { const [x, z] = onPlan(b.x, b.z); return { key: b.key, x, z, w: b.w, d: b.d, turn: (((b.turn - h.turn) % 360) + 360) % 360, loose: !!b.laid } }) : []
    },
    north: () => hood.north(),
    /** Whether there is ground for a bed: one's own, with nothing built on it. */
    free({ x, z, w, d }: Plot) {
      return [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].every(([u, v]) => {
        const [p, q] = [x + u, z + v]
        const at = inScene(p, q)
        const { lot, shed, solids } = HOME.SITE
        const mine = inside(lot ?? [], p, q) || hood.plot(...at)?.whose === 'mine'
        return mine && !hood.built(...at) && !HOME.ZONES.some((k) => inside(k.outline, p, q)) && !inside(shed, p, q) && !solids.some(([kind, o]) => kind === 'slab' && inside(o, p, q))
      })
    },
    /** Puts a new bed down, or an old one somewhere else. Returns its name, or null for want of money. */
    put({ x, z, w, d }: Plot, key?: string) {
      if (!key && !pay(BED)) return null
      const [at, id] = [hood.where(...inScene(x, z)), key ?? `laid ${fresh()}`]
      tend({ laid: [...garden().laid.filter((l) => l.id !== id), { id, at, turn: hood.home().turn, w, d }] })
      sound.thump(6)
      anew()
      return id
    },
    /** Takes an empty bed away again, for what it cost. */
    drop(key: string) {
      if (Object.keys(story().garden[key] ?? {}).length || !garden().laid.some((l) => l.id === key)) return false
      const { [key]: _, ...plan } = garden().plan
      tend({ laid: garden().laid.filter((l) => l.id !== key), plan })
      if (key !== BOX) earn('bed', BED)
      sound.thump(4)
      anew()
      return true
    },
  }
  return {
    gardener,
    /** Whether a key was meant for the garden. */
    key(code: string): boolean {
      if (!aim || code !== 'KeyE') return false
      setHud({ over: 'garden', bed: aim.key })
      letGo()
      return true
    },
    solids: (): Bare[] => find().filter((b) => b.laid).flatMap((b) => blocks({ key: b.key, kind: 'garden', layer: 'main', x: b.x, y: 0, z: b.z, w: b.w, d: b.d, h: 1, turn: b.turn })),
    /** What to say about the bed one looks at. */
    hint(): { say: string; hint: string } | null {
      if (!aim) return null
      const now = clock()
      const bed = story().garden[aim.key] ?? {}
      // first what one looks at, and else the bed as a whole
      const here = square === null ? [] : bed[square] ?? []
      if (here.length) return { say: here.map((s) => { const left = ripeIn(s, now); return `${cropOf(s.c)!.name}: ${left ? `ripe in ${countdown(left)}${thirsty(s, now) ? ', and thirsty' : ''}` : 'ripe'}` }).join('. '), hint: here.some((s) => thirsty(s, now)) ? 'E to garden. Water makes it three times as fast' : 'E to garden' }
      const all = Object.values(bed).map((all) => todo(all, now))
      const next = nextRipe(Object.values(bed).flat(), now)
      const [ripe, dry] = ['pick', 'water'].map((k) => all.filter((t) => t === k).length)
      return { say: ['Raised bed', ripe && `${ripe} ripe`, dry && `${dry} thirsty`, next !== null && `${ripe ? 'the next' : 'ripe'} in ${countdown(next)}`].filter(Boolean).join(', '), hint: 'E to garden' }
    },
    tick(eyes: Eyes, seconds: number) {
      time += seconds
      const now = clock()
      if ((look -= seconds) < 0) {
        look = 0.25
        beds = find()
        const all = beds.map((b) => b.key).join()
        if (all !== mine) (mine = all), changed()
        // rain does the watering
        if (eyes.raining) for (const b of beds) {
          const dry = Object.entries(story().garden[b.key] ?? {}).filter(([, all]) => all.some((o) => thirsty(o, now, 5))).map(([i]) => +i)
          if (dry.length) deed({ do: 'water', bed: b.key, squares: dry.slice(0, 64) })
        }
        if ((gift -= 0.25) < 0) (gift = 3), lend()
        // whoever is around hears about it once, and not for every single radish
        const done = Object.entries(story().garden).flatMap(([bed, all]) => Object.entries(all).flatMap(([i, list]) => list.filter((s) => grown(s, now) >= 1).map((s) => ({ name: cropOf(s.c)!.name, key: `${bed} ${i} ${s.c}` }))))
        const fresh_ = ready ? done.filter((d) => !ready!.has(d.key)) : []
        if (fresh_.length) sound.chime(false), note(`Ripe in the garden: ${[...new Set(fresh_.map((d) => d.name.toLowerCase()))].slice(0, 3).join(', ')}`, 'bed')
        ready = new Set(done.map((d) => d.key))
      }
      draw(now, eyes)
      aim = null
      square = null
      const [dx, dy, dz] = [-Math.sin(eyes.yaw) * Math.cos(eyes.pitch), Math.sin(eyes.pitch), -Math.cos(eyes.yaw) * Math.cos(eyes.pitch)]
      if (eyes.afoot && dy < -0.02) {
        let best = ARM
        for (const b of beds) {
          const far = (b.y - eyes.y) / dy
          if (far < 0 || far > best) continue
          const [u, v] = turned(0, 0, -b.turn, [eyes.x + dx * far - b.x, eyes.z + dz * far - b.z])
          const i = squareAt(b.w, b.d, u, v)
          if (i !== null) [best, aim, square] = [far, b, i]
        }
      }
    },
    dispose: () => root.removeFromParent(),
  }
}
