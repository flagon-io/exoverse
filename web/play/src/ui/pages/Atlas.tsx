/**
 * The map of the earth that one opens. On one side everything there is to go to, in groups that fold, to be looked through, sorted and taken off
 * the map; on the other the same places as dots, which say what they are. What is on it is put together here, how it is grouped, joined and
 * named is rules/earth/atlas.ts, and what somebody knows of is rules/base/known.ts.
 */
import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import type { AboutLot, Post, Where } from '@/rules/base/answers'
import { away, CLOSEST, DOT, fits, GROUPS, isOff, type Kind, kindOf, KINDS, openUp, type Pin, type Row, shelve, SHOWS, spotIn } from '@/rules/earth/atlas'
import { TRADES } from '@/rules/earth/brands'
import { earthAt, stepsAt } from '@/rules/space/flight'
import { noPortal } from '@/rules/things/fluids'
import { HOME, turned } from '@/rules/home/house'
import { sights } from '@/rules/base/known'
import { PUBLIC } from '@/rules/earth/places'
import type { Point } from '@/rules/home/plan'
import { askOf, open, stepOf } from '@/rules/story/story'
import { goTo } from '@/rules/people/voices'
import { OffEarth, useOut } from './Beyond'
import { Tank } from '@/ui/hud/Belt'
import { aimAt, knownTo, toGate, useAsking } from '@/game/dial'
import { Fold, showOnly, sortBy, toggle, Unfound, useWays, ways } from '@/ui/Fold'
import { cameOver, cross } from '@/state/course'
import { type Game, note, playing, setHud, useHud } from '@/state/game'
import { nameOf, regionIn, useGates } from './Gates'
import { Dot } from '@/ui/glyphs'
import { Waiting } from '@/ui/Info'
import { call } from '@/state/live'
import { acres, claimLot, going, lotName } from '@/state/lots'
import { readyEarth, type Step } from '@/scene/space/chart'
import { type Frame, spotAt } from '@/scene/earth/map'
import { Ladder } from './Ladder'
import { useMe } from '@/state/me'
import { doesAt, lookAround, lookHere, useNearby } from '@/state/nearby'
import { Credit } from '@/ui/Credit'
import type { Owned } from '@/scene/earth/neighborhood'
import { padded } from '@/engine/input/pad'
import { useParty } from '@/state/party'
import { usePeople } from '@/state/people'
import { type Seen, startPins } from '@/scene/earth/pins'
import { FAMOUS, forget, keep, looked, usePlaces } from '@/state/places'
import { travel } from '@/game/portal'
import { usePurse } from '@/state/purse'
import { moveOut } from '@/state/reset'
import type { layWorld } from '@/scene/earth/sheets'
import { ShipNews } from './ShipNews'
import { startAt } from '@/engine/base/start'
import { closed, dead, running, story, useStory } from '@/state/story'
import { useMap } from '@/ui/useMap'
import { visited } from '@/state/visited'
import { useSeats } from '@/state/seats'
import { useWishes } from '@/engine/base/wishes'

type Ways = { onLeave: () => void; again: () => void }
/** Somewhere to go. Either in the world that is loaded, or anywhere on earth. */
type Aim = { id: string; kind: Kind; name: string; say?: string; at?: Where; earth?: { lat: number; lon: number }; /** A way to face there, if one is known. */ yaw?: number | null; lot?: Owned; /** From how close one is there. */ near?: number; gate?: { id: string; /** Under a capitol: of which region. */ region?: string }; /** How close the map comes to show it, if not as close as it is. */ scale?: number }
type Place = Pin & { aim: Aim }

/** How far one can be led along the streets, in feet. */
const LED = 90_000
/** How many of a group are listed before one asks for more. */
const [FEW, MANY] = [6, 40]
/** Pixels to a foot where all of the earth is in the picture. Past that it is a ball: see StarChart.tsx. */
const WHOLE = 6e-6
/** Feet from oneself from where on the list is about what the map shows, and no longer about where one is. */
const THERE = 6000
/** How long the map has to rest somewhere before anybody asks what is there, in milliseconds; and from how close up. */
const [RESTS, ASKS] = [320, 0.018]
/** Pixels to a foot from where on one looks at streets. */
const STREETS = 0.004
/** The card of a dot, in milliseconds: how long until the first one comes up, how long one may be off it, and how long it takes to go. */
const [SOON, OFF, FADES] = [70, 110, 130]
/** How far beside its dot one may be, once the card is up. That reaches as far as the card. */
const HOLDS = 14
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const pointOf = (game: Game, a: Pick<Aim, 'at' | 'earth'>): Point | null => {
  if (a.at) return game.hood.scene(a.at)
  const stand = game.hood.stand()
  if (!a.earth || !stand) return null
  const [e, s] = stepsAt(stand, a.earth.lat, a.earth.lon)
  return game.hood.scene({ e, s, x: 0, z: 0 })
}
/** What there is to say about a sight, if it is one of the famous ones. */
const saysOf = (l: { lat: number; lon: number }) => FAMOUS.map((f) => ({ f, far: Math.hypot(f.lat - l.lat, f.lon - l.lon) })).filter((o) => o.far < 0.012).sort((a, b) => a.far - b.far)[0]?.f.say

export function Atlas({ again, onLeave }: Ways) {
  const { metric } = useWishes()
  const { pin, post, job } = useHud()
  const [kept, spots, gates, seats] = [usePlaces(), useNearby(), useGates(), useSeats()]
  const [myself, all, { people: fellows }] = [useMe(), usePeople(), useParty()]
  const s = useStory()
  const { off, sort, show: shows } = useWays()
  // where it looks is kept in the scene, which stands still while the map is open
  const view = useRef<{ x: number; z: number; scale: number } | null>(null)
  /** Where it is on its way to. */
  const goal = useRef<{ x: number; z: number; scale: number } | null>(null)
  const [layer] = useState(() => startPins<Place>())
  const towns = useRef<ReturnType<typeof layWorld>>([])
  /** The towns the map has shown, by their names. */
  const met = useRef(new Map<string, ReturnType<typeof layWorld>[number]>())
  const [aim, setAim] = useState<Aim | null>(null)
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState(false)
  const [find, setFind] = useState('')
  /** On a phone: whether the list is up. */
  const [up, setUp] = useState(false)
  /** The dot that is pointed at, and the card it has. Going, it stays what it was until it is gone. */
  const [held, setHeld] = useState<{ id: string; node: Seen<Place>['node']; going?: boolean } | null>(null)
  const tip = held && !held.going ? held.id : null
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  /** What is about to happen to the card: another dot, or null for none. */
  const next = useRef<string | null | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const later = (what: string | null | undefined, wait: number, then: () => void) => {
    clearTimeout(timer.current)
    next.current = what
    if (what !== undefined) timer.current = setTimeout(() => { next.current = undefined; then() }, wait)
  }
  const setTip = (id: string | null) => {
    const o = id ? layer.of(id) : null
    if (o) return later(undefined, 0, () => {}), setHeld({ id: o.node.id, node: o.node })
    if (!held || held.going) return
    setHeld({ ...held, going: true })
    later(undefined, 0, () => {})
    timer.current = setTimeout(() => setHeld((was) => (was?.going ? null : was)), FADES)
  }
  /** Which way the card stands at its dot. It keeps to that for as long as it is up. */
  const side = useRef<{ id: string; above: boolean } | null>(null)
  const [close, setClose] = useState(true)
  const card = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  /** The middle of the picture, once it has come to rest away from where one is. */
  const [there, setThere] = useState<Point | null>(null)
  // the way along the streets comes a moment after the pin
  const [road, setRoad] = useState<number | null>(null)
  const [beat, setBeat] = useState(0)
  useEffect(() => { const t = setInterval(() => setRoad(playing()?.drive() ?? null), 250); return () => clearInterval(t) }, [])
  // what goes somewhere while one looks: a ship that comes, and other players
  useEffect(() => { const t = setInterval(() => { const g = playing(); if (g && (g.ship()?.to || g.spots().some((o) => o.kind === 'player' || o.kind === 'mate'))) setBeat((n) => n + 1) }, 1000); return () => clearInterval(t) }, [])
  useEffect(lookHere, [])

  const last = useRef(0)
  const rest = useRef({ x: 0, z: 0, scale: 0, since: 0, told: true })
  /** Where a controller has pushed the pointer to, from the middle of the map, and when it last did. */
  const stick = useRef<{ x: number; y: number; when: number } | null>(null)
  useEffect(() => {
    const moved = (e: globalThis.PointerEvent) => { if (!e.isTrusted && padded() && canvas.current) { const [x, y] = from(e); stick.current = { x, y, when: performance.now() } } }
    addEventListener('pointermove', moved, true)
    return () => removeEventListener('pointermove', moved, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- it only reads what is kept in refs
  }, [])
  /** By the keys: what is in the middle is pointed at. */
  const middle = useRef(false)
  /** Remembers the towns that there are names for right now: before one leaves them, and as somebody looks for one. */
  const meet = () => { for (const t of towns.current) if (!met.current.has(t.name) || met.current.get(t.name)!.size < t.size) met.current.set(t.name, t) }
  const frame = (w = 0, h = 0): Frame => {
    const game = playing()!
    const me = game.me()
    const now = performance.now()
    const seconds = Math.min(0.1, (now - last.current) / 1000)
    const v = (view.current ??= (() => {
      // whoever has come down from the chart comes closer to where that was
      const from = cameOver('earth')
      const p = from && !Number.isNaN(from.over.lat) ? pointOf(game, { earth: from.over }) : null
      if (p) goal.current = { x: p[0], z: p[1], scale: WHOLE * 2.2 }
      return p ? { x: p[0], z: p[1], scale: WHOLE } : { x: me.x, z: me.z, scale: 0.22 }
    })())
    if (w) {
      last.current = now
      const g = goal.current
      if (g) {
        const k = calm() ? 1 : 1 - Math.exp(-seconds * 9)
        v.scale *= (g.scale / v.scale) ** k
        v.x += (g.x - v.x) * k
        v.z += (g.z - v.z) * k
        if (Math.hypot(g.x - v.x, g.z - v.z) * v.scale < 0.5 && Math.abs(Math.log(g.scale / v.scale)) < 0.004) Object.assign(v, g), (goal.current = null)
      }
      const f = stick.current
      if (f && now - f.when < 60 && !drag.current) {
        // the stick only moves the pointer, so at the edge the map comes along, for as long as somebody pushes. On the left the list goes on
        const by = [f.x < -w / 2 ? 0 : f.x, f.y].map((p, i) => (Math.abs(p) > (i ? h : w) / 2 - 44 ? Math.sign(p) * 620 * seconds : 0))
        if (by[0] || by[1]) push(by[0], by[1])
      }
    }
    // the streets lie the way the house does, but a globe has its north up
    const k = Math.max(0, Math.min(1, (Math.log(0.13) - Math.log(v.scale)) / Math.log(4)))
    const north = game.hood.north()
    return { ...v, turn: -Math.atan2(Math.sin(north), Math.cos(north)) * k * k * (3 - 2 * k), world: true, pins: layer, over: tip, towns: (t) => { towns.current = t }, lot: aim?.at ? game.hood.plot(...game.hood.scene(aim.at))?.outline : null }
  }
  const canvas = useMap((w, h) => {
    const f = frame(w, h)
    if (f.scale > STREETS !== close) setClose(!close)
    const [r, now] = [rest.current, performance.now()]
    if (Math.hypot(f.x - r.x, f.z - r.z) * f.scale > 2 || Math.abs(Math.log(f.scale / (r.scale || 1))) > 0.01) Object.assign(r, { x: f.x, z: f.z, scale: f.scale, since: now, told: (r.told && meet(), false) })
    else if (!r.told && now - r.since > RESTS) {
      r.told = true
      const game = playing()!
      const me = game.me()
      setThere(Math.hypot(f.x - me.x, f.z - me.z) > THERE ? [f.x, f.z] : null)
      if (f.scale > ASKS) lookAround(game.hood.where(f.x, f.z))
    }
    if (middle.current) { const o = layer.hit(0, 0, 10); if ((o?.node.id ?? null) !== tip) setTip(o?.node.id ?? null) }
    // the card stays at its dot, whatever moves
    if (card.current && held) {
      const o = layer.of(held.id)
      // it has opened up, or gone out of the picture
      if (!o) { if (!held.going) setTip(null) }
      else {
        const { offsetWidth: a, offsetHeight: b } = card.current
        const [x, y] = [w / 2 + o.x, h / 2 + o.y]
        if (side.current?.id !== held.id) side.current = { id: held.id, above: y - b - 14 > 6 }
        const above = side.current.above
        Object.assign(card.current.style, { visibility: '', translate: `${Math.max(8, Math.min(w - a - 8, x - a / 2))}px ${above ? y - b - 14 : y + 16}px` })
      }
    }
    return f
  }, 1)

  /** Moves the map by so many pixels. */
  const push = (a: number, b: number) => {
    const v = view.current
    if (!v) return
    const k = Math.max(0, Math.min(1, (Math.log(0.13) - Math.log(v.scale)) / Math.log(4)))
    const north = playing()!.hood.north()
    const t = -Math.atan2(Math.sin(north), Math.cos(north)) * k * k * (3 - 2 * k)
    v.x += (a * Math.cos(t) + b * Math.sin(t)) / v.scale
    v.z += (b * Math.cos(t) - a * Math.sin(t)) / v.scale
  }
  const drag = useRef<{ far: number } | null>(null)
  const fingers = useRef(new Map<number, Point>())
  const still = useRef(false)
  const from = (e: { clientX: number; clientY: number }): Point => {
    const r = canvas.current!.getBoundingClientRect()
    return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]
  }
  const at = (e: { clientX: number; clientY: number }): Point => spotAt(frame(), ...from(e))
  const past = useRef(1)
  const zoom = (k: number, e?: { clientX: number; clientY: number }) => {
    const v = view.current
    if (!v) return
    goal.current = null
    if (v.scale * k < 2e-3) readyEarth()
    // farther out than all of it: the ball it lies on, and what is around that
    past.current = v.scale * k < WHOLE ? past.current * k : 1
    const stand = past.current < 0.85 && playing()?.hood.stand()
    if (stand) return leave('ball')
    const was = e ? at(e) : [0, 0]
    v.scale = Math.max(WHOLE, Math.min(CLOSEST, v.scale * k))
    if (e) {
      // turning the sheet moves what is under the pointer
      const [p, q] = at(e)
      v.x += was[0] - p
      v.z += was[1] - q
    }
  }
  /** Up from the ground, to the ball that all of this lies on or farther. */
  const leave = (step: Step) => {
    const [v, game] = [view.current, playing()]
    const stand = game?.hood.stand()
    if (v && stand) cross('sky', earthAt(stand, ...game!.hood.over(v.x, v.z)), step)
    setHud({ over: 'stars' })
  }
  const glide = (x: number, z: number, scale: number) => void (goal.current = { x, z, scale: Math.max(WHOLE, Math.min(CLOSEST, scale)) })

  const game = playing()
  const out = useOut()
  // ---------- what there is ----------
  const dwelling = myself?.home
  const { pins, quests, hidden } = useMemo(() => {
    if (!game) return { pins: [] as Place[], quests: [], hidden: 0 }
    const pins: Place[] = []
    const add = (a: Aim, more: Pick<Pin, 'can' | 'words'> = {}) => { const p = pointOf(game, a); if (p) pins.push({ id: a.id, kind: a.kind, name: a.name, say: a.say, ...more, at: p, aim: a }) }
    const me = game.me()
    const stand = game.hood.stand()
    const here = stand ? earthAt(stand, ...game.hood.over(me.x, me.z)) : null
    const known = sights(s, here, seats)
    const h = game.hood.home()
    // ---------- quests
    const quests = s.begun ? open(s).map((q) => {
      const { step, now, many } = stepOf(s, q)
      const say = goTo(s, q) ?? `${step ? askOf(s, step, !!post) : q.say}${many > 1 ? ` ${now}/${many}` : ''}`
      const [to, sight] = [game.errand(q.id), known.led.find((l) => l.quest.id === q.id)?.at]
      const id = `quest ${q.id}`
      if (to) add({ id, kind: 'quest', name: q.name, say, at: game.hood.where(...to), near: 30 })
      else if (sight) add({ id, kind: 'quest', name: q.name, say, earth: { lat: sight.lat, lon: sight.lon }, near: 180 })
      return { id, name: q.name, say }
    }) : []
    const target = game.target()
    if (target) add({ id: 'quest job', kind: 'quest', name: job?.title ?? 'The job', say: job?.say, at: game.hood.where(...target), near: 30 })
    // ---------- home, the ship, what one drives, and friends
    if (dwelling !== null) {
      const front: Where = dwelling && dwelling.plot !== 'house' ? dwelling.at : game.hood.where(...turned(h.x, h.z, h.turn, [HOME.HOUSE.start[0], HOME.HOUSE.start[1]]))
      add({ id: 'home', kind: 'home', name: 'Home', say: dwelling?.yaw === null ? 'Your lot' : 'Your front walk', at: front })
    }
    const ship = game.ship()
    if (ship) add({ id: 'ship', kind: 'ship', name: 'Your ship', say: ship.to ? 'On its way to you' : 'Parked, more or less', at: game.hood.where(ship.x, ship.z) })
    game.mine().forEach((c, i) => add({ id: `car ${i}`, kind: 'car', name: c.name, say: 'Where you left it', at: game.hood.where(c.x, c.z) }))
    const about = game.spots()
    for (const p of all) {
      if (p.id === myself?.id) continue
      // where somebody of the party is the server says anew every few seconds, and whoever is close by one sees
      const seen = about.find((o) => o.who === p.id)
      const at = fellows.find((f) => f.id === p.id)?.at ?? p.at
      // and whoever is somewhere that isn't theirs to know is on no map
      const spot = seen ? game.hood.where(seen.x, seen.z) : at?.spot
      if (at && spot) add({ id: `mate ${p.id}`, kind: 'mate', name: p.name, say: at.apart ? 'Close by, in another copy of this place' : fellows.some((f) => f.id === p.id) ? 'In your party' : 'Playing right now', at: spot })
      // one house is one place, however many live there
      if (p.home && !p.with && p.id !== myself?.household?.owner) add({ id: `friend ${p.id}`, kind: 'friend', name: `${p.name}’s place`, say: 'They live here', at: p.home.at, yaw: p.home.yaw })
    }
    // the others only show close by, and not by name; a friend is there already
    const friends = pins.filter((p) => p.kind === 'mate')
    about.filter((o) => o.kind === 'player' && !friends.some((f) => Math.hypot(f.at[0] - o.x, f.at[1] - o.z) < 60)).forEach((o, i) => add({ id: `other ${i}`, kind: 'other', name: 'Another player', say: 'Go and say hello', at: game.hood.where(o.x, o.z) }))
    // ---------- gates, and what there is to do
    for (const p of gates.all ?? []) add({ id: `bureau ${p.id}`, kind: 'gate', name: nameOf(p), say: gateSays(p), at: p.at, near: 60, gate: { id: p.id, region: regionIn(p) } }, { can: 'Blue goes there for nothing', words: 'bureau capital portal blue' })
    const stamped = new Set(pins.filter((p) => p.kind === 'gate').map((p) => p.id))
    const had = new Set<string>()
    for (const { id, kind, name, say, can, words, at, gate, near } of spots) if (!stamped.has(id)) had.add(id), add({ id, kind, name, say, at, gate, near }, { can, words })
    for (const l of known.near) add({ id: `sight ${l.id}`, kind: 'sight', name: l.name, say: saysOf(l) ?? 'Worth the walk', earth: { lat: l.lat, lon: l.lon }, near: 180 }, { words: 'landmark monument' })
    for (const l of known.capitals) add({ id: `sight ${l.id}`, kind: 'capital', name: l.name.replace(/ Building$/, ''), say: `The capitol, in ${l.city}`, earth: { lat: l.lat, lon: l.lon }, near: 180 }, { words: 'landmark monument sight capital state' })
    // ---------- where one has been
    for (const l of known.been) add({ id: `sight ${l.id}`, kind: 'been', name: l.name, say: l.city ? `The capitol, in ${l.city}` : (saysOf(l) ?? 'You have stood in front of it'), earth: { lat: l.lat, lon: l.lon }, near: 180 }, { words: `landmark monument sight ${l.city ? 'capital capitol' : ''}` })
    for (const w of known.walked) add({ id: `walk ${w.id}`, kind: 'been', name: w.name, say: `On foot: ${w.of}`, earth: { lat: w.lat, lon: w.lon }, near: 120 }, { words: 'walk' })
    // a shop that is on the map already keeps its own sign, and is among those one has been to as well
    const by = new Map(pins.map((p) => [p.id, p]))
    for (const v of visited()) { const p = by.get(v.id); if (p) p.been = true; else add({ id: v.id, kind: kindOf(v.trade), name: v.name, say: TRADES[v.trade], at: v.at, near: 120 }, { can: doesAt(v.trade) }), (pins.at(-1)!.been = true) }
    for (const k of kept) add({ id: `kept ${k.name}`, kind: 'kept', name: k.name, say: 'You named it', at: k.at })
    // nobody says what these are, only that there is something
    known.hidden.forEach((o, i) => add({ id: `unknown ${i}`, kind: 'unknown', name: 'Something to see', say: 'Nobody has told you what', earth: o, near: 180 }))
    return { pins, quests, hidden: known.hidden.length }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- beat stands for whatever moves
  }, [game, s, post, job, dwelling, all, myself, gates.all, spots, kept, seats, beat])
  const shown = useMemo(() => {
    const gone = new Set(off)
    const some = pins.filter((p) => p.id === aim?.id || !(isOff(gone, p.kind) || (p.kind === 'unknown' && gone.has('todo'))))
    const own = game?.pin()
    // a spot without a name of its own, and a pin from before the map was closed
    if (game && aim && !some.some((p) => p.id === aim.id)) { const p = pointOf(game, aim); if (p) some.push({ id: aim.id, kind: 'spot', name: aim.name, at: p, aim }) }
    else if (game && own && !aim) { const a: Aim = { id: 'pin', kind: 'spot', name: 'Your pin', at: game.hood.where(...own) }; some.push({ id: a.id, kind: 'spot', name: a.name, at: own, aim: a }) }
    return some
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pin says that there is another one
  }, [pins, off, aim, pin, game])
  useEffect(() => layer.put(shown, aim?.id ?? null), [layer, shown, aim])

  // another page may have sent somebody here to look at something
  const show = useRef<(a: Aim) => void>(null)
  useEffect(() => {
    const to = show.current && looked()
    if (to) show.current!({ id: 'looked', kind: 'spot', name: to.name, say: 'For an achievement', earth: { lat: to.lat, lon: to.lon } })
  }, [])
  useEffect(() => {
    // on a phone it is a sheet, and what is left of it below shows the way back up
    if (!up && list.current?.querySelector<HTMLElement>('.handle')?.offsetParent) return void (list.current.scrollTop = 0)
    // only the list moves, and never the page around it
    const [all, one] = [list.current, aim && list.current?.querySelector(`[data-id="${CSS.escape(aim.id)}"]`)]
    if (!all || !one) return
    const [a, b] = [all.getBoundingClientRect(), one.getBoundingClientRect()]
    if (b.top < a.top + 60 || b.bottom > a.bottom) all.scrollBy({ top: b.top - a.top - a.height / 3, behavior: calm() ? 'auto' : 'smooth' })
  }, [aim, up])
  if (!game) return null
  const me = game.me()
  const far = (a: Aim) => { const p = pointOf(game, a); return p && Math.hypot(p[0] - me.x, p[1] - me.z) }
  /** Picks a place, and shows it if the map has it. stay: it is in the picture already. */
  const choose = (a: Aim, stay = false) => {
    setWrong('')
    setTip(null)
    setAim(a)
    setUp(false)
    game.setPin(null)
    const [p, d] = [pointOf(game, a), far(a)]
    if (view.current && p && !stay) glide(...p, a.scale ?? Math.max(0.1, Math.min(1, view.current.scale)))
    if (stay) for (const id of [KINDS[a.kind].group, `${KINDS[a.kind].group}:${a.kind}`]) if (id && !ways().open.includes(id)) toggle('open', id)
    if (p && d !== null && d < LED) game.setPin(a.at ?? game.hood.where(...p), a.near)
  }
  // eslint-disable-next-line react-hooks/refs -- the effect above runs once, and wants the one of now
  show.current = (a) => { frame(); choose(a) }
  const lead = (a: Aim, d: number) => { choose(a, true); note(`${a.name === 'This spot' ? 'To the pin' : a.name}: ${away(d, metric)}. Follow the green arrows over the road`); game.resume() }
  const unpin = () => {
    game.setPin(null)
    setAim(null)
    setWrong('')
  }
  /** Something about the lot that is picked, and then a look at how it is now. */
  const deal = async (work: () => Promise<unknown>) => {
    setBusy(true)
    setWrong('')
    try {
      await work()
      await game.hood.asked()
      if (aim?.at) {
        const lot = game.hood.plot(...game.hood.scene(aim.at)) ?? undefined
        setAim({ ...aim, lot, name: lot ? lotName(lot) : aim.name })
      }
    } catch (e) {
      setWrong((e as Error).message)
    }
    setBusy(false)
  }
  const whereTo = async (a: Aim) => a.at ?? (await call<Where>('POST', '/api/world', a.earth))
  const go = async (a: Aim) => {
    if (a.gate && a.at && knownTo(story(), a.gate.id)) return aimAt(toGate(a.name, a.gate.id, a.gate.region))
    setBusy(true)
    try {
      const to = a.kind === 'home' ? 'home' : await whereTo(a)
      // every portal gun has one way home in it, and that one is free
      if (story().kit.includes('portalgun')) aimAt({ name: a.name, reach: to === 'home' ? null : 'sun', to: to === 'home' ? to : { at: to, yaw: a.yaw ?? undefined } })
      else {
        const old = game
        setHud({ over: null })
        travel({ kind: 'ink', name: a.name, go: () => (startAt('home'), again()), arrival: () => (playing() === old ? null : (playing()?.arrival() ?? null)), land: () => playing()?.land() })
      }
    } catch (e) {
      setWrong((e as Error).message)
    }
    setBusy(false)
  }
  /** The same trip through the air. */
  const fly = async (a: Aim) => {
    setBusy(true)
    try { game.flyTo(await whereTo(a), a.name) } catch (e) { setWrong((e as Error).message) }
    setBusy(false)
  }

  // ---------- the list ----------
  const looks = find.trim()
  const shelves = shelve(pins, { find, sort, from: there ?? [me.x, me.z], show: shows })
  /** Nothing but what one has standing around. */
  const things = shows === 'things' && !looks
  const rows = (some: Row<Place>[], few = FEW) => <Rows key={`${looks} ${few}`} rows={some} few={few} chosen={aim?.id} row={({ pin: p, far }) => (
    <li key={p.id} data-id={p.id}>
      <button className="found" aria-pressed={aim?.id === p.id} onClick={() => choose(p.aim)}><Dot of={KINDS[p.kind].glyph} color={KINDS[p.kind].color} size={22} /><b>{p.name}</b><em>{away(far, metric)}</em><span>{p.say}</span></button>
    </li>
  )} />
  const typed = spotIn(find)
  const cities = looks.length > 1 && !typed ? [...met.current.values()].filter((t) => fits(looks, { name: t.name }) >= 4).sort((a, b) => b.size - a.size).slice(0, 5) : []
  const nothing = !typed && !cities.length && shelves.every((g) => !g.rows.length) && !out.rows.some((o) => fits(looks, o))
  const gun = s.kit.includes('portalgun')
  /** Whoever stands in a door only wants to say where to. */
  const inDoor = !!useAsking()
  const d = aim && far(aim)
  const no = knownTo(s, aim?.gate?.id) ? '' : noPortal(s, 'sun')
  const over = held && { node: (held.going ? null : layer.of(held.id)?.node) ?? held.node }
  /** Whether there is anything on the card to press. If not, the pointer goes through it to whatever is under it. */
  const press = !!over && !held?.going && (over.node.crowd || (far(over.node.lead.aim) ?? LED) < LED)

  return (
    <div className="atlas" data-up={up || undefined}>
      <div className="where" ref={list}>
        <button className="handle" aria-expanded={up} onClick={() => setUp(!up)}>{up ? 'Back to the map' : 'Places'}</button>
        <input className="find" type="search" aria-label="Look for a place" placeholder="Find a bar, a shop, a friend" value={find} onFocus={() => setUp(true)} onChange={(e) => { meet(); setFind(e.target.value) }} />
        <div className="order" role="group" aria-label="Sorted by">
          <button aria-pressed={sort === 'near'} onClick={() => sortBy('near')}>Nearest</button>
          <button aria-pressed={sort === 'name'} onClick={() => sortBy('name')}>Name</button>
          <small>{there ? 'From mid-map' : 'From where you are'}</small>
        </div>
        <div className="order shows" role="group" aria-label="What is listed">
          {SHOWS.map((o) => <button key={o} aria-pressed={shows === o} disabled={!!looks} onClick={() => showOnly(o)}>{{ places: 'Places', things: 'Things', both: 'Both' }[o]}</button>)}
        </div>
        {typed && <ul><li><button className="found" onClick={() => choose({ id: 'typed', kind: 'spot', name: `${typed.lat.toFixed(3)}, ${typed.lon.toFixed(3)}`, earth: typed, scale: 0.05 })}><Dot of="kept" color={KINDS.spot.color} size={22} /><b>{typed.lat.toFixed(3)}, {typed.lon.toFixed(3)}</b><span>Latitude and longitude</span></button></li></ul>}
        {cities.length > 0 && <Fold id="towns" name="Towns on the map" glyph="service" color="#f6eede" count={cities.length} forced><ul>{cities.map((t) => <li key={t.name}><button className="found" onClick={() => choose({ id: `town ${t.name}`, kind: 'spot', name: t.name, say: 'A town', earth: { lat: t.lat, lon: t.lon }, scale: 0.03 })}><Dot of="service" color="#f6eede" size={22} /><b>{t.name}</b></button></li>)}</ul></Fold>}
        {looks && nothing && <p className="unfound">Nothing you know of goes by that name. Move the map, and what is there can be found as well.</p>}
        {shelves.map((g) => {
          if (things && g.id !== 'yours') return null
          const { name, color, glyph } = GROUPS[g.id]
          if (g.id === 'quests') {
            // what has no place on the map is still something to do
            const homely = quests.filter((q) => !g.rows.some((r) => r.pin.id === q.id) && fits(find, q))
            return g.rows.length + homely.length > 0 && (
              <Fold key={g.id} id={g.id} name={name} color={color} glyph={glyph} count={g.rows.length + homely.length} hides forced={!!looks}>
                {rows(g.rows, MANY)}
                <ul>{homely.map((q) => <li key={q.id} className="quest"><div><b>{q.name}</b><span>{q.say}</span></div></li>)}</ul>
              </Fold>
            )
          }
          if (looks && !g.rows.length) return null
          if (g.id === 'yours') return (
            <Fold key={g.id} id={g.id} name={things ? 'Your ship and cars' : name} color={color} glyph={things ? 'car' : glyph} count={g.rows.length} hides={!things} forced={!!looks || things}>
              {things && !g.rows.length && <p>Nothing of yours is standing around yet.</p>}
              {!looks && !things && dwelling === null && <p>You have no home yet. Click a lot on the map and claim it: the first one is free.</p>}
              {rows(g.rows, MANY)}
              {!looks && shows !== 'places' && <ShipNews />}
            </Fold>
          )
          if (g.id === 'gates' && !gun) return null
          if (g.id === 'gates') return (gates.all?.length !== 0 || gates.wrong) && (
            <Fold key={g.id} id={g.id} name={name} color={color} glyph={glyph} count={g.rows.length} hides forced={!!looks}>
              {!gates.all && <p role={gates.wrong ? 'alert' : 'status'}>{gates.wrong || 'Asking the gates…'}</p>}
              {rows(g.rows)}
            </Fold>
          )
          if (g.id === 'todo') return (
            <Fold key={g.id} id={g.id} name={there ? 'To do there' : 'To do nearby'} color={color} glyph={glyph} count={g.rows.length} hides forced={!!looks}>
              {!g.rows.length && <p>{there && (view.current?.scale ?? 1) < ASKS ? 'Come closer, and the map says what is there.' : 'Nothing around here so far. The map may still be unfolding.'}</p>}
              {looks ? rows(g.rows, 12) : g.kinds.map((k) => (
                <Fold key={k.id} id={`todo:${k.id}`} small name={KINDS[k.id].many} color={KINDS[k.id].color} glyph={KINDS[k.id].glyph} count={k.rows.length} note={away(Math.min(...k.rows.map((r) => r.far)), metric)} hides>{rows(k.rows)}</Fold>
              ))}
            </Fold>
          )
          if (g.id === 'been') return (
            <Fold key={g.id} id={g.id} name={name} color={color} glyph={glyph} count={g.rows.length} hides forced={!!looks}>
              {rows(g.rows)}
              {!looks && <Unfound many={hidden} why="somewhere on earth" />}
            </Fold>
          )
          return g.rows.length > 0 && <Fold key={g.id} id={g.id} name={name} color={color} glyph={glyph} count={g.rows.length} hides forced={!!looks}>{rows(g.rows)}</Fold>
        })}
        {!things && <OffEarth out={out} find={looks} />}
      </div>
      <div className="bigmap">
        <canvas
          ref={canvas}
          data-point
          tabIndex={0}
          aria-label="Map. Drag it, or move it with the arrow keys. Plus and minus come closer and go farther away, Enter picks what is in the middle"
          onWheel={(e) => zoom(Math.exp(-e.deltaY * 0.0015), e)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            fingers.current.set(e.pointerId, [e.clientX, e.clientY])
            goal.current = null
            middle.current = false
            // a second finger is never a click
            drag.current = { far: fingers.current.size > 1 ? 99 : 0 }
          }}
          onPointerMove={(e) => {
            const was = fingers.current.get(e.pointerId)
            if (!drag.current || !was) return point(e)
            const by: Point = [e.clientX - was[0], e.clientY - was[1]]
            const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
            fingers.current.set(e.pointerId, [e.clientX, e.clientY])
            drag.current.far += Math.hypot(...by)
            if (tip && drag.current.far > 4) setTip(null)
            if (!other) return push(-by[0], -by[1])
            // two fingers hold on to the map: half of the way of each is that of the middle
            push(-by[0] / 2, -by[1] / 2)
            const long = (p: Point) => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1]))
            zoom(long([e.clientX, e.clientY]) / long(was), { clientX: (e.clientX + other[0]) / 2, clientY: (e.clientY + other[1]) / 2 })
          }}
          onPointerUp={(e) => {
            still.current = !!drag.current && drag.current.far < 5
            fingers.current.delete(e.pointerId)
            if (!fingers.current.size) drag.current = null
          }}
          onPointerCancel={(e) => { fingers.current.delete(e.pointerId); if (!fingers.current.size) drag.current = null }}
          onPointerLeave={gone}
          // not as the finger lifts: the panel would open under it, and take the click that comes after
          onClick={(e) => {
            if (!still.current) return
            still.current = false
            pick(...from(e))
          }}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 160 : 60
            const way = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, Point | undefined>)[e.key]
            if (way) goal.current = null, push(...way)
            else if (e.key === '+' || e.key === '=') zoom(1.25)
            else if (e.key === '-') zoom(0.8)
            else if (e.key === 'Enter' && middle.current) pick(0, 0)
            else return
            middle.current = true
            e.preventDefault()
            e.stopPropagation()
          }}
          onBlur={() => { middle.current = false }}
        />
        <i className="cross" aria-hidden />
        {over && (
          <div className="tip" ref={card} role="status" data-going={held?.going || undefined} data-press={press || undefined} onPointerEnter={() => later(undefined, 0, () => {})} onPointerLeave={gone}>
            {over.node.crowd ? (
              <>
                <b>{over.node.pins.length} places</b>
                <ul>{over.node.pins.slice(0, 5).map((p) => <li key={p.id}><button onClick={() => choose(p.aim)}><Dot of={KINDS[p.kind].glyph} color={KINDS[p.kind].color} size={20} />{p.name}</button></li>)}</ul>
                <span>{over.node.pins.length > 5 && `And ${over.node.pins.length - 5} more. `}Click the number to open it up.</span>
              </>
            ) : (
              <>
                <b>{over.node.lead.name}</b>
                <span>{[kindSays(over.node.lead), away(far(over.node.lead.aim) ?? 0, metric)].filter(Boolean).join(', ')}</span>
                <p>{over.node.lead.can ?? over.node.lead.say}</p>
                {over.node.pins.length > 1 && <span>{over.node.pins.length - 1} more right next to it. Come closer to see.</span>}
                {(far(over.node.lead.aim) ?? LED) < LED && <button className="primary" onClick={() => lead(over.node.lead.aim, far(over.node.lead.aim)!)}>Lead me there</button>}
              </>
            )}
          </div>
        )}
        <div className="zooms">
          <button aria-label="Zoom in" onClick={() => zoom(1.4)}>+</button>
          <button aria-label="Zoom out" onClick={() => zoom(0.7)}>−</button>
          <button onClick={() => glide(me.x, me.z, Math.max(0.12, view.current?.scale ?? 0.22))}>Me</button>
          <Ladder at={close ? 'street' : 'ball'} onPick={(to) => (to === 'street' ? glide(me.x, me.z, 0.22) : leave(to))} />
        </div>
        <div className="aimed" data-empty={!aim || undefined}>
          {aim ? (
            <>
              <div>
                <h2>{aim.name}</h2>
                <p>{d !== null ? `${pin && road ? `${away(road, metric)} by road, about ${Math.max(1, Math.round(road / 3000))} min` : `${away(d, metric)} from you`}${aim.say ? `. ${aim.say.replace(/\.$/, '')}.` : ''}` : `${aim.say ?? 'Somewhere on earth'}.`}</p>
              </div>
              <div className="row">
                {pin && d !== null && !inDoor && <button className="primary" onClick={() => lead(aim, road ?? d)}>Lead me there</button>}
                <button onClick={unpin}>{pin ? 'Clear the pin' : 'Never mind'}</button>
                {game.aboard() && !inDoor && <button disabled={busy} onClick={() => void fly(aim)}>Fly there</button>}
                {(gun || aim.kind === 'home') && <button className={inDoor ? 'primary' : undefined} disabled={busy || (aim.kind !== 'home' && !!no)} onClick={() => void go(aim)}>{busy ? 'Turning the dial…' : inDoor ? 'Go there' : !gun ? 'Take me home' : 'Open a portal there'}</button>}
              </div>
              {!closed() && no && aim.kind !== 'home' && <p className="why">{running() ? no : `${dead()}. Until then: on foot, or by car`}.</p>}
              {!closed() && <Tank />}
              {aim.lot && <Land key={`${aim.lot.id} ${aim.lot.whose}`} lot={aim.lot} at={aim.at!} busy={busy} deal={deal} onMove={(to) => { going.to = to; onLeave() }} />}
              {aim.at && !['home', 'ship', 'car', 'quest', 'mate', 'other'].includes(aim.kind) && <Keep key={aim.id} name={aim.name} at={aim.at} known={kept.some((k) => k.name === aim.name)} onKept={(name) => setAim({ id: `kept ${name}`, kind: 'kept', name, at: aim.at, say: 'You named it' })} onGone={unpin} />}
            </>
          ) : (
            <p>Click a dot, a number, or anywhere else to put a pin.</p>
          )}
          {!aim && pin && <div className="row"><button onClick={unpin}>Clear the pin</button></div>}
          {wrong && <p role="alert" className="wrong">{wrong}</p>}
        </div>
      </div>
    </div>
  )
  /** Somebody points there, and what is there says what it is. Hoisted, since the picture above uses them. */
  function point(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    const [u, v] = from(e)
    // whoever has a dot keeps it a little beyond its edge, unless they are right on another one
    const own = tip ? layer.of(tip) : null
    const id = layer.hit(u, v)?.node.id ?? (own && Math.hypot(own.x - u, own.y - v) < DOT / 2 + HOLDS ? tip : null)
    e.currentTarget.setAttribute('data-on', id ? 'dot' : '')
    if (id && id === tip) return later(undefined, 0, () => {})
    if (!id) return gone()
    // the first one takes a moment, so that nothing comes up on the way across the map. From one to the next it is at once
    if (tip) setTip(id)
    else if (next.current !== id) later(id, SOON, () => setTip(id))
  }
  /** Away from it. The time runs once, and not anew with every move, or it would never be over. */
  function gone() {
    if (!tip) later(undefined, 0, () => {})
    else if (next.current !== null) later(null, OFF, () => setTip(null))
  }
  function pick(u: number, v: number) {
    const hit = layer.hit(u, v, 7)
    if (hit?.node.crowd) {
      const { clientWidth: w, clientHeight: h } = canvas.current!
      const to = openUp(hit.node.pins, w, h)
      if (to) return setTip(null), glide(to.x, to.z, Math.max(to.scale, view.current!.scale * 1.3))
      // they are all in one spot: the card has a list of them
      return setTip(hit.node.id)
    }
    // a click on the pin takes it out again
    if (hit?.node.lead.kind === 'spot') return unpin()
    if (hit) return choose(hit.node.lead.aim, true)
    const [x, z] = spotAt(frame(), u, v)
    const lot = game!.hood.plot(x, z)
    choose({ id: 'spot', kind: 'spot', name: lot ? lotName(lot) : 'This spot', say: lot ? acres(lot.acres, metric) : undefined, at: game!.hood.where(x, z), lot: lot ?? undefined }, true)
  }
}
const gateSays = (p: Post) => (p.capital?.here ? `The counter under it, for all of ${p.capital.name}` : 'The Bureau under it')
/** What kind of a place it is, in a word. */
const kindSays = (p: Place) => (KINDS[p.kind].group === 'todo' && p.kind !== 'sight' && p.kind !== 'bureau' ? p.say : p.kind === 'home' || p.kind === 'ship' || p.kind === 'spot' ? '' : KINDS[p.kind].one)

/** The first few of them, and the rest for whoever asks. The one that is picked is always among them. */
function Rows({ rows, few, chosen, row }: { rows: Row<Place>[]; few: number; chosen?: string; row: (r: Row<Place>) => ReactNode }) {
  const [most, setMost] = useState(few)
  const some = rows.slice(0, most)
  const more = rows.length - some.length
  const other = more > 0 && rows.slice(most).find((r) => r.pin.id === chosen)
  return (
    <>
      <ul>{some.map(row)}{other && row(other)}</ul>
      {more > 0 && <button className="more" onClick={() => setMost(most + 20)}>{more > 20 ? `20 more of ${more}` : `${more} more`}</button>}
    </>
  )
}
const ONE_LOT = 'Everybody has one lot. If you move here, the one you have now is free for others.'
/** Whose land it is, and what one can do about that. */
function Land({ lot, at, busy, deal, onMove }: { lot: Owned; at: Where; busy: boolean; deal: (work: () => Promise<unknown>) => Promise<void>; onMove: (to: AboutLot['at']) => void }) {
  const myself = useMe()
  const { cash } = usePurse()
  const h = playing()!.hood.home()
  const first = !!myself?.home && playing()!.hood.plot(h.x, h.z)?.id === lot.id
  const [about, setAbout] = useState<AboutLot | null>(null)
  const [wrong, setWrong] = useState('')
  useEffect(() => {
    if (lot.why) return
    let over = false
    call<AboutLot>('POST', '/api/claims/about', at).then((a) => over || setAbout(a), (e: Error) => over || setWrong(e.message))
    return () => void (over = true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a lot is the same one wherever on it one clicks
  }, [])
  const by = about?.made && <Credit of={about.made} />
  if (lot.whose === 'mine') {
    if (lot.id === myself?.household?.kept) return <div className="row"><span>Your own house. It waits for you.</span><button disabled={busy} onClick={() => void deal(moveOut)}>Move back in</button></div>
    return (
      <div className="row">
        {(first || myself?.home?.plot === lot.id) && <span>You live here.{by}</span>}
        {!first && <button disabled={busy} onClick={() => void deal(() => call('DELETE', `/api/claims/${lot.id}`))}>Give it up</button>}
      </div>
    )
  }
  if (lot.of !== null) return lot.of ? by : <><p>It belongs to somebody. Only whoever has their key knows who.</p>{by}</>
  if (lot.why) return <p>{lot.why === 'fuel' ? 'It is a gas station, and it is not for sale.' : `${PUBLIC[lot.why]} belongs to everybody. Nobody can claim it.`}</p>
  if (wrong) return <p>{wrong}</p>
  if (!about) return <Waiting say="Looking at the lot…" rows={1} />
  if (about.why) return <p>{about.why}</p>
  const [us, { price }] = [myself?.household, about]
  if (us && !us.mine && us.own) return <p>You live with {us.name}. To move here, go back to your own house first.</p>
  const poor = cash < price && `Costs $${price.toLocaleString('en-US')}, $${(price - cash).toLocaleString('en-US')} to go`
  const costs = price ? ` for $${price.toLocaleString('en-US')}` : ''
  return (
    <>
      {about.leaves && <p>{ONE_LOT}</p>}
      {us?.mine ? <button disabled={busy || !!poor} onClick={() => onMove(about.at)}>{poor || `Move here${costs}…`}</button>
        : <button disabled={busy || !!poor} onClick={() => void deal(() => claimLot(at))}>{poor || (about.leaves ? `Take this lot instead${costs}` : 'Claim this lot. Your first is free')}</button>}
    </>
  )
}
/** Keeps a spot under a name, or forgets it. */
function Keep({ name: called, at, known, onKept, onGone }: { name: string; at: Where; known: boolean; onKept: (name: string) => void; onGone: () => void }) {
  const [name, setName] = useState('')
  if (known) return <button onClick={() => (forget(called), onGone())}>Forget this place</button>
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return
        keep(name.trim(), at)
        onKept(name.trim())
      }}
    >
      <input type="text" aria-label="A name for this place" placeholder="Name it to keep it" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
      <button disabled={!name.trim()}>Keep</button>
    </form>
  )
}
