/** What stands on a piece of land off the earth, and how one puts it up. Whoever is the first to build somewhere has it. */
import { fresh } from '@/rules/base/fresh'
import * as T from 'three'
import { dug, FARTHEST, feetOf, floorOf, KINDS, type Kind, type Module, MOST, type Outpost, powered, pushed, roomOf, topOf } from '@/rules/space/outposts'
import { body, type Site } from '@/rules/space/planets'
import type { Point } from '@/rules/home/plan'
import { holdFlag, myFlag } from '@/ui/flags'
import { note, setHud } from '@/state/game'
import { buildable, noBuild } from '@/rules/space/basekit'
import { me } from '@/state/me'
import { did, story } from '@/state/story'
import { type Built, buildModule, label } from '@/scene/things/modules'
import { claimSite, outpostAt, rebuild } from '@/state/outposts'
import { purse } from '@/state/purse'
import type { startSound } from '@/engine/sound/sound'
import { type Land, type Pad, scrap } from '@/scene/space/surface'

type Shown = Built & { look: string; m: Module; base: number }
export type Eyes = { x: number; y: number; z: number; yaw: number; pitch: number; afoot: boolean }
/** Something else that stands around: the ship, a lander, a flag. */
export type Other = { x: number; z: number; r: number }
const say = (text: string) => note(text, 'space')

export function startCamp(scene: T.Object3D, land: Land & { level: (pads: Pad[]) => void }, site: Site, sound: ReturnType<typeof startSound>, others: () => Other[], changed: () => void) {
  const root = new T.Group()
  scene.add(root)
  const shown = new Map<string, Shown>()
  let laying: { kind: Kind; turn: number; built: Built; good: boolean; why: string; x: number; z: number; /** One that stood here before. */ was: Module | null } | null = null
  let aim: Shown | null = null
  let time = 0
  let busy = false
  /** What the ground is level for by now. */
  let level = ''
  const post = () => outpostAt(site.id)
  const mine = () => { const p = post(); return p && p.who === me()?.id ? p : null }

  /** As high as the highest ground under it, so that none of it comes through the floor. */
  const baseOf = (m: Pick<Module, 'kind' | 'x' | 'z' | 'turn'>) => {
    const high = feetOf(m).map(([x, z]) => land.height(x, z))
    const s = KINDS[m.kind].shape
    return 'floor' in s ? Math.max(...high) : s.form === 'car' ? high[0] : (Math.max(...high) + Math.min(...high)) / 2
  }
  function refresh() {
    const p = post()
    const all = p?.modules ?? []
    let news = false
    const dug_ = all.map((m) => `${m.kind} ${m.x} ${m.z}`).join()
    const moved = dug_ !== level
    if (moved) {
      level = dug_
      // whatever drives about needs no floor, and what is as thin as a pole none either
      land.level(all.filter((m) => m.kind !== 'rover' && roomOf(m.kind) > 1).map((m) => ({ x: m.x, z: m.z, r: roomOf(m.kind) + 1.5 })))
      // the ground under one can have changed for all the others as well
      for (const s of shown.values()) s.o.position.y = s.base = baseOf(s.m)
    }
    for (const [id, s] of shown) if (!all.some((m) => m.id === id)) { scrap(s.o); shown.delete(id); news = true }
    for (const m of all) {
      const look = `${m.kind} ${m.x} ${m.z} ${m.turn} ${JSON.stringify(m.flag)}`
      const old = shown.get(m.id)
      if (old?.look === look) { old.m = m; continue }
      if (old && m.flag) scrap(old.o)
      const s: Shown = { ...((!m.flag && old) || buildModule(m.kind, m.flag)), look, m, base: baseOf(m) }
      s.o.position.set(m.x, s.base, m.z)
      s.o.rotation.set(0, (-m.turn * Math.PI) / 180, 0)
      root.add(s.o)
      shown.set(m.id, s)
      news = true
    }
    if (news || moved) changed()
  }
  const put = (modules: Module[]) => { const p = mine(); if (p) rebuild(p.site, modules), refresh() }

  // ---------- putting something up ----------
  function stop() {
    if (!laying) return
    scrap(laying.built.o)
    const { was } = laying
    laying = null
    if (was) put([...(mine()?.modules ?? []), was])
  }
  function take(kind: Kind, was: Module | null = null, turn = 0) {
    if (laying) scrap(laying.built.o)
    laying = { kind, turn, built: buildModule(kind, was?.flag), good: false, why: '', x: 0, z: 0, was }
    if (laying.built.heap) laying.built.heap.visible = false
    root.add(laying.built.o)
  }
  /** Why something can't stand there, or nothing. */
  function against(kind: Kind, x: number, z: number, eyes: Eyes): string {
    const r = roomOf(kind)
    if (Math.max(Math.abs(x), Math.abs(z)) > FARTHEST) return 'Too far out. Land closer by'
    if ([...shown.values()].some(({ m }) => Math.hypot(m.x - x, m.z - z) < roomOf(m.kind) + r + 0.5)) return 'Something stands there'
    if (others().some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r)) return 'Something is in the way'
    if (Math.hypot(eyes.x - x, eyes.z - z) < r + 1 && KINDS[kind].shape.form !== 'flat') return 'You stand there'
    return ''
  }
  async function build() {
    let p = mine()
    if (!laying || busy) return
    const { kind, x, z, turn, was, good, why } = laying
    if (!good) return say(why)
    const { cost, name } = KINDS[kind]
    if (!was && (p?.modules.length ?? 0) >= MOST) return say(`No more than ${MOST} things fit in one outpost`)
    if (!was && purse().cash < cost) return say(`A ${name.toLowerCase()} costs $${cost}, $${cost - purse().cash} to go`)
    const spot = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }
    if (!p) {
      // the first thing one builds somewhere makes it one's own
      busy = true
      try {
        p = await claimSite(site.on, site.lat, site.lon, spot)
        say(`This is yours now. It goes by the name of ${p.name}, until you think of a better one`)
      } catch (e) {
        return say((e as Error).message)
      } finally {
        busy = false
      }
      if (!laying) return refresh()
    }
    const m: Module = { id: was?.id ?? fresh().slice(0, 8), kind, ...spot, turn, ...(kind === 'drill' && { at: was?.at ?? Date.now() }), ...(kind === 'flag' && { flag: was?.flag ?? myFlag() }) }
    scrap(laying.built.o)
    laying = null
    put([...p.modules, m])
    sound.thump(9)
    if (!was) did(`built:${kind}`)
    if (kind === 'drill' && !powered(m, [...p.modules, m])) say('It digs at a third of its speed until it gets a solar panel')
  }

  /** The flag one looks at, or stands next to. */
  const flagBy = (e: Eyes) => (aim?.m.kind === 'flag' ? aim : [...shown.values()].find((s) => s.m.kind === 'flag' && Math.hypot(s.m.x - e.x, s.m.z - e.z) < 9)) ?? null
  refresh()
  return {
    /** Where one lands. */
    middle: () => { const p = post(); return p ? { x: p.x, z: p.z } : { x: 0, z: 0 } },
    refresh,
    post,
    mine,
    /** The floor somewhere, if anything has one there. */
    floor(x: number, z: number) {
      let high = -Infinity
      for (const s of shown.values()) { const f = floorOf(s.m, x, z); if (f !== null) high = Math.max(high, s.base + f) }
      return high
    },
    /** How high a ship has to stay there. */
    roof(x: number, z: number, wide: number) {
      let high = -Infinity
      for (const s of shown.values()) { const f = topOf(s.m, x, z, s.m.kind === 'pad' ? 0 : wide); if (f) high = Math.max(high, s.base + f) }
      return high
    },
    /** Where one ends up who walks there. */
    push(x: number, z: number, y: number, wide: number): Point {
      for (const { m, base } of shown.values()) {
        if (Math.hypot(m.x - x, m.z - z) > roomOf(m.kind) + wide + 1) continue
        const s = KINDS[m.kind].shape
        if ('high' in s && y < base + s.high) [x, z] = pushed(m, x, z, wide)
      }
      return [x, z]
    },
    /** Whether the ground is swept there, which it is under everything built. */
    swept: (x: number, z: number) => [...shown.values()].some(({ m }) => Math.hypot(m.x - x, m.z - z) < roomOf(m.kind) + 3),
    /** A spot close to that one where nothing stands. */
    free(x: number, z: number, wide: number): Point {
      const ok = (u: number, v: number) => ![...shown.values()].some(({ m }) => Math.hypot(m.x - u, m.z - v) < roomOf(m.kind) + wide)
      for (let i = 0; i < 400; i++) { const [a, f] = [i * 2.4, Math.sqrt(i) * 5]; const [u, v] = [x + Math.cos(a) * f, z + Math.sin(a) * f]; if (ok(u, v)) return [u, v] }
      return [x, z]
    },
    pad: () => [...shown.values()].find((s) => s.m.kind === 'pad')?.m ?? null,
    rovers: () => [...shown.values()].filter((s) => s.m.kind === 'rover').map((s) => ({ o: s.o, kind: 'rover', x: s.m.x, z: s.m.z, r: 0 })),
    /** A rover stays where one gets out of it, as long as that is on one's own land. */
    parked(o: T.Object3D) {
      const [s, p] = [[...shown.values()].find((s) => s.o === o), mine()]
      if (!s || !p) return
      const [x, z] = [o.position.x, o.position.z].map((n) => Math.round(n * 10) / 10)
      put(p.modules.map((m) => (m.id === s.m.id ? { ...m, x, z, turn: Math.round((-o.rotation.y * 180) / Math.PI) % 360 } : m)))
    },
    building: () => !!laying,
    stop,
    /** Whether a key was meant for the camp. */
    key(code: string, eyes: Eyes): boolean {
      if (code === 'KeyK') {
        if (laying) return (stop(), true)
        const p = post()
        if (!p && (site.left?.length || site.town)) return (say(`${site.name} belongs to everybody. Build a bit further off`), true)
        if (p && !mine()) return (say(`${p.name} is ${p.owner}’s`), true)
        const not = noBuild(story(), 'dome')
        if (not) return (say(`${not}. It is made at a workbench, once you have a door of your own`), true)
        if (p && aim) {
          const { m } = aim
          aim = null
          put(p.modules.filter((o) => o.id !== m.id))
          take(m.kind, m, m.turn)
        } else take('dome', null, Math.round((-eyes.yaw * 180) / Math.PI / 15) * 15)
        return true
      }
      if (laying) {
        if (code === 'KeyR') laying.turn = (laying.turn + 45) % 360
        else if (code === 'KeyE') void build()
        else if (code === 'KeyZ') this.wheel(1)
        else if (code === 'KeyQ') {
          const { was } = laying
          laying.was = null
          stop()
          if (was) sound.coin(), say(`Sold  +$${KINDS[was.kind].cost}`)
        } else return false
        return true
      }
      if (code !== 'KeyE') return false
      const p = mine()
      const drill = p && [...shown.values()].find((s) => s.m.kind === 'drill' && Math.hypot(s.m.x - eyes.x, s.m.z - eyes.z) < 12)
      if (p && drill) {
        const got = dug(drill.m, p.modules, Date.now())
        if (!got) return (say('It has only just begun'), true)
        put(p.modules.map((m) => (m.id === drill.m.id ? { ...m, at: Date.now() } : m)))
        sound.coin()
        say(`Rocks for the museum  +$${got}`)
        return true
      }
      const flag = p && flagBy(eyes)
      if (p && flag) return (holdFlag(p.site, flag.m.id), setHud({ over: 'flag' }), true)
      return false
    },
    /** The next thing to put up. */
    wheel(by: number): boolean {
      if (!laying) return false
      if (!laying.was) {
        const all = buildable(story())
        take(all[(all.indexOf(laying.kind) + by + all.length) % all.length], null, laying.turn)
      }
      return true
    },
    hint(eyes: Eyes): string | null {
      if (laying) return `${label(laying.kind)}. ${laying.good ? 'E: put it here' : laying.why}, R: turn, ${laying.was ? 'Q: sell' : 'wheel: something else'}, K: stop`
      const [p, own] = [post(), mine()]
      if (!p) return null
      if (!own) return `This is ${p.owner}’s. Look around, but wipe your feet`
      const drill = [...shown.values()].find((s) => s.m.kind === 'drill' && Math.hypot(s.m.x - eyes.x, s.m.z - eyes.z) < 12)
      if (drill) return `E: take $${dug(drill.m, own.modules, Date.now())} worth of rocks${powered(drill.m, own.modules) ? '' : '. It wants a solar panel'}`
      if (flagBy(eyes)) return 'E: change your flag, K: move it'
      return aim ? `K: move the ${KINDS[aim.m.kind].name.toLowerCase()}` : null
    },
    tick(eyes: Eyes, seconds: number) {
      time += seconds
      const p = post()
      for (const s of shown.values()) {
        const slow = s.m.kind === 'drill' && !powered(s.m, p?.modules ?? []) ? 1 / 3 : 1
        for (const t of s.turns) t.o.rotation.y += t.speed * slow * seconds
        if (s.heap) { const k = dug(s.m, p?.modules ?? [], Date.now()) / 360; s.heap.visible = k > 0; s.heap.scale.setScalar(0.35 + 0.65 * Math.sqrt(k)); s.heap.position.z = 5.6 * (1 - s.heap.scale.z) }
      }
      const [dx, dy, dz] = [-Math.sin(eyes.yaw) * Math.cos(eyes.pitch), Math.sin(eyes.pitch), -Math.cos(eyes.yaw) * Math.cos(eyes.pitch)]
      aim = null
      if (laying) {
        if (!eyes.afoot) return stop()
        const l = laying
        const r = roomOf(l.kind)
        const over = eyes.y - land.height(eyes.x, eyes.z)
        const flat = Math.hypot(dx, dz) || 1
        const far = Math.max(r + 4, Math.min(r + 50, dy < -0.02 ? (over / -dy) * flat + r : r + 50))
        ;[l.x, l.z] = [eyes.x + (dx / flat) * far, eyes.z + (dz / flat) * far]
        l.why = against(l.kind, l.x, l.z, eyes)
        l.good = !l.why
        for (const t of l.built.turns) t.o.rotation.y += t.speed * seconds
        l.built.o.position.set(l.x, baseOf(l) + (l.good ? 0.03 : 1.4 + Math.sin(time * 9) * 0.25), l.z)
        l.built.o.rotation.y = (-l.turn * Math.PI) / 180
      } else if (eyes.afoot && mine()) {
        // the first thing along the way one looks
        let best = 34
        for (const s of shown.values()) {
          const [u, v] = [s.m.x - eyes.x, s.m.z - eyes.z]
          const [r, flat] = [roomOf(s.m.kind), Math.hypot(dx, dz) || 1]
          const along = (u * dx + v * dz) / flat
          const off = Math.abs(u * dz - v * dx) / flat
          if (Math.hypot(u, v) < r || along < 0 || off > r) continue
          if (along - r < best) [best, aim] = [along - r, s]
        }
      }
    },
    /** What to call this place, and what to say of it. */
    title: () => { const p: Outpost | null = post(); return p ? { title: p.name, say: `${p.who === me()?.id ? 'Your' : `${p.owner}’s`} outpost on ${body(site.on).name.replace('The', 'the')}` } : null },
  }
}
export type Camp = ReturnType<typeof startCamp>
