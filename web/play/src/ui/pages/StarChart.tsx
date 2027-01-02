/**
 * Everything there is past the sky, in one picture: from the earth as a ball, over the planets, the stars nearby and our galaxy to all the others.
 * It goes on where the map of the earth ends, and that map where this one does. How one looks at it is scene/space/chart.ts.
 */
import { reachTo } from '@/rules/things/fluids'
import { aimAt, isTurning, pourOf, useAsking } from '@/game/dial'
import { saucer } from '@/scene/earth/map'
import { news, SHIP, tellTime } from '@/state/moored'
import { dead, openTo, running, story } from '@/state/story'
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { serverNow } from '@/rules/base/clock'
import { groundOf } from '@/rules/space/footing'
import { noPortal } from '@/rules/things/fluids'
import { cameOver, cross, plan, usePlanned } from '@/state/course'
import { Ladder, Sides } from './Ladder'
import { useWishes } from '@/engine/base/wishes'
import { between, drawBall, facing, floorOf, glide, OPEN, middleOf, over as overAt, paceAt, relOf, type Step, stepAt, STEPS, takes, today, under, type View, WIDEST, worldsOf, starAt } from '@/scene/space/chart'
import { deepAround, dimAt, galaxiesAround, galaxyHere, HOME, into, isFar, nameIn, outOf, sift, SORTS, WEB_DIM } from '@/rules/space/deep'
import { kmOf, LIGHT_YEAR, yearsOf } from '@/rules/space/galaxy'
import { BODIES, type Body, body, bodyNamed, type BodyId, siteNamed, SURE, sure, type V3 } from '@/rules/space/planets'
import { findsOn } from '@/rules/space/species'
import { around, DEEP, hex, isMade, paintOf, pinned, rootOf, starfield } from '@/rules/space/systems'
import { FIRST, HOMES, REGIONS, STARS } from '@/rules/lore/homes'
import { knows } from '@/rules/story/story'
import { Icon } from '@/ui/icons'
import { load, save } from '@/engine/base/storage'
import { FUELS, reachOf, ringOf, tooFar } from '@/rules/space/range'
import { engineOf } from '@/rules/space/warp'
import { note, setHud, voyaging } from '@/state/game'
import { VISITED } from '@/rules/universes/works'
import { useFinds } from '@/state/finds'
import { fits, type Glyph } from '@/rules/earth/atlas'
import { beenTo } from '@/rules/story/achievements'
import { ledOff } from '@/rules/base/known'
import { useMe } from '@/state/me'
import { Fold, Unfound } from '@/ui/Fold'

const REAL = BODIES.filter((b) => b.at && !b.sky && (b.star || b.id === 'hole' || (b.mist && reachTo(b.id) === 'stars'))).map((b) => ({ id: b.id, at: yearsOf(b.at!) }))
/** And the ones that are galaxies by themselves. */
const WHOLES = BODIES.filter((b) => b.at && !b.sky && (b.mist || b.id === 'andromeda') && reachTo(b.id) === 'beyond').map((b) => ({ id: b.id, at: yearsOf(b.at!) }))
/** Universes that are still being built. They are out past every galaxy, so what the chart has of them is the way there: a striped ring on its rim. */
const SITES_TO_BE = VISITED.map((w) => ({ id: w.id as BodyId, at: yearsOf(body(w.id).at!) }))
/** Those that people have had a name for since long before anybody flew there. */
const FAMED = new Set<BodyId>([...REAL, ...WHOLES].map((o) => o.id))
const isWorks = (id: BodyId) => SITES_TO_BE.some((s) => s.id === id)
/** On the rim of a picture so wide and high, the way that something lies that is far out of it: where a line to it from the middle ends. */
const rimAt = ([x, y]: V3, w: number, h: number): V3 => {
  const [u, v] = [x - w / 2, y - h / 2]
  const k = Math.min((w / 2 - 90) / Math.max(1e-6, Math.abs(u)), (h / 2 - 46) / Math.max(1e-6, Math.abs(v)))
  return [w / 2 + u * k, h / 2 + v * k, 0]
}
/** The ones that have room for their name on the whole galaxy. */
const lone = (id: BodyId) => id === 'sun' || id === 'hole' || !!body(id).mist
const long = (years: number) => (years < 0.05 ? 'Right here' : years >= 1e9 ? `${(years / 1e9).toFixed(1)} billion light years` : years >= 1e6 ? `${(years / 1e6).toFixed(1)} million light years` : `${years < 100 ? years.toFixed(1) : Math.round(years).toLocaleString('en-US')} light years`)
/** How much of that shows all of the galaxy, and from where on it is one among many. */
const [ALL, MANY] = [62_000, 4e5]
const SKY = SORTS.map((s) => DEEP[s].color)
/** From light years about the sun to the frame of the chart, and back. */
const onChart = (p: V3) => into(HOME, p.map((v) => v * LIGHT_YEAR) as V3)
const offChart = (p: V3) => kmOf(p).map((v) => v / LIGHT_YEAR) as V3
const where = (id: BodyId): V3 => yearsOf(body(starAt(id)).at ?? [0, 0, 0])
/** What is out of reach is drawn like this: it is there, and that is all. */
const GRAY = '#6d6888'
/** How long what is pointed at takes to light up and to fade, in milliseconds. */
const FADES = 130
const REACH = 'house:reach'
/** How far out one was looking the last time. */
const LAST = 'house:chart'
/** For whoever gets no farther than the moon: that far around the earth, in light years. */
const MOONWARD = 6.5e-8
/** And for a ship that runs on sunlight. */
const TO_MARS = 3.2e-5
/** What goes around our own sun has a name for everybody. */
const ours = (id: BodyId) => starAt(id) === 'sun' && !isMade(id)
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** From one world to another, in kilometers or what somebody reads instead. */
const apart = (km: number, metric: boolean) => { const v = metric ? km : km / 1.609344; const unit = metric ? 'km' : 'miles'; return v >= 1e9 ? `${(v / 1e9).toFixed(1)} billion ${unit}` : v >= 1e6 ? `${Math.round(v / 1e6).toLocaleString('en-US')} million ${unit}` : `${(Math.round(v / 1000) * 1000).toLocaleString('en-US')} ${unit}` }
/** The sky behind everything: where so many lights are, a way each. */
const LIGHTS = Array.from({ length: 420 }, (_, i) => { const y = 1 - ((i + 0.5) / 420) * 2; const a = i * 2.399963; const r = Math.sqrt(1 - y * y); return [Math.cos(a) * r, y * (i % 3 ? 0.35 : 1), Math.sin(a) * r, i % 11 ? 1 : 2] as const })
/** How far apart the rings are that say how far something is, and what stands on them. */
const RULER = [5, 10, 50, 100, 500, 1000, 5000, 10_000, 50_000]

const LINE = '#0b0820'
type Spot = { id: BodyId; x: number; y: number; r: number }

/** For whoever only looks, in Explore: nobody is anywhere, nothing costs anything, and where the chart ends something else goes on. */
export type Looking = {
  /** What is in the middle first, and over which spot, if that is the earth. from: what one comes from, which says how far off one begins. */
  begin: { on: BodyId; over?: Ground; from: 'ball' | 'all' | Step }
  /** Right up to something, and closer still. */
  into: (id: BodyId, over?: Ground) => void
  /** Further off than all the galaxies. */
  past: () => void
  /** Whether there is something to see close by. */
  close: (id: BodyId) => boolean
  places: (id: BodyId) => { id: string; name: string; go: () => void }[]
  step: (s: Step) => void
  /** It may say the name of everything. */
  all: boolean
}
type Ground = { lat: number; lon: number }

export function StarChart({ only }: { only?: Looking }) {
  const finds = useFinds()
  const plans = usePlanned()
  const { metric } = useWishes()
  const mine = useMe()?.id
  const [find, setFind] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  // what one looks at doesn't move while the page is open: the game waits
  const [days] = useState(() => today(serverNow()))
  const [here] = useState(() => {
    const v = only ? null : voyaging()?.at()
    if (!v) return { on: 'earth' as BodyId, star: 'sun' as BodyId, at: where('sun'), wheel: false, ground: true, open: false }
    const [at, star] = [yearsOf(v.from), starAt(v.on)]
    const home = where(star)
    return { on: v.on, star, at, wheel: v.wheel, ground: false, open: Math.hypot(at[0] - home[0], at[1] - home[1], at[2] - home[2]) > 1 }
  })
  const [set, setSet] = useState<BodyId | null>(() => (only ? null : voyaging()?.at().course ?? null))
  const course = only ? null : here.wheel ? set : plans
  /** How far one gets from here: with the ship one sits in, or else with a portal as well. */
  const able = only?.all ? 3 : here.wheel ? engineOf(story().kit) : Math.max(0, reachOf(story()))
  /** And how far one sees, for which it takes nothing. */
  const can = only ? 3 : able
  const far = (id: BodyId) => id !== 'sun' && ringOf(id) > can
  const [picked, setPicked] = useState<BodyId | null>(course)
  /** Something in the middle, so far from the edge. */
  const on = (id: BodyId, reach: number, look: { turn: number; tip: number }): View => {
    const whole = floorOf(id) === OPEN
    return { turn: look.turn, tip: look.tip, reach, on: whole ? null : id, at: where(id), off: whole || starAt(id) === id ? [0, 0, 0] : relOf(id, days) }
  }
  const [begin] = useState((): { view: View; then?: View; step?: Step } => {
    if (only) {
      const { on: id, over, from } = only.begin
      const look = over ? overAt(over.lat, over.lon, days) : { turn: 0.5, tip: 0.5 }
      if (from === 'all') return { view: { ...look, reach: WIDEST, on: null, at: here.at, off: [0, 0, 0] }, then: { ...look, reach: 2e8, on: null, at: here.at, off: [0, 0, 0] } }
      if (from !== 'ball') return { view: on(id, floorOf(id) * 1.7, look), step: from }
      return { view: on(id, floorOf(id) * 0.9, look), then: on(id, floorOf(id) * 1.7, look) }
    }
    const [came, usual] = [here.ground ? cameOver('sky') : null, { turn: 0.5, tip: 0.75 }]
    // the map of the earth has just rolled itself up into a ball
    if (came) { const look = overAt(came.over.lat, came.over.lon, days); return { step: came.step, view: on('earth', floorOf('earth') * 0.92, look), then: on('earth', floorOf('earth') * 1.7, look) } }
    if (here.open) return { view: { ...usual, reach: 40, on: null, at: here.at, off: [0, 0, 0] } }
    if (here.star !== 'sun' || (course && starAt(course) !== 'sun')) return { view: on(here.on, 30, usual) }
    // never wider than one gets by now. Whoever gets everywhere finds it the way they left it
    if (!here.wheel && reachOf(story()) < 0) return { view: on(here.on, here.on === 'earth' ? MOONWARD : floorOf(here.on) * 1.7, usual) }
    const last = can === FUELS.length - 1 ? load<Step>(LAST, localStorage) : null
    return { view: on(here.on, can < 1 ? TO_MARS : 1e-4, usual), step: last && last !== 'sun' && STEPS.includes(last) ? last : undefined }
  })
  const view = useRef<View>(begin.view)
  const trip = useRef<{ from: View; to: View; since: number; long: number } | null>(null)
  const fly = (to: View) => void (trip.current = { from: view.current, to, since: performance.now(), long: calm() ? 1 : takes(view.current, to) * 1000 })
  useEffect(() => {
    if (begin.then) trip.current = { from: begin.view, to: begin.then, since: performance.now(), long: calm() ? 1 : 1100 }
    if (begin.step && (begin.step !== 'ball' || !begin.then)) goTo(begin.step)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it comes up
  }, [begin])
  const [step, setStep] = useState<Step>(() => stepAt(begin.view.reach))
  const told = useRef(only?.step)
  useEffect(() => { told.current = only?.step })
  // on the way to where one asked to go, what one flies past is no place one is at
  const bound = useRef(only ? begin.step : undefined)
  const now = useRef(step)
  useEffect(() => {
    now.current = step
    if (bound.current && bound.current !== step) return
    bound.current = undefined
    if (told.current) told.current(step); else save(LAST, step, localStorage)
  }, [step])
  useEffect(() => { const t = setTimeout(() => { if (bound.current) { bound.current = undefined; told.current?.(now.current) } }, 3000); return () => clearTimeout(t) }, [])
  const [world, setWorld] = useState<BodyId>(here.on)
  const fingers = useRef(new Map<number, [number, number]>())
  /** Whether one gets farther than the last time one looked, and how far that is. */
  const [grown, setGrown] = useState(() => { const was = load<number>(REACH, localStorage); return !only && !here.wheel && was !== null && can > was ? can : 0 })
  const looking = !!only
  useEffect(() => { if (!here.wheel && !looking) save(REACH, can, localStorage) }, [here, can, looking])
  const drag = useRef<{ far: number } | null>(null)
  /** What is pointed at, and since when. gone: when one has left it, since it takes a moment to fade. */
  const hover = useRef<{ id: BodyId; since: number; gone?: number } | null>(null)
  const pointAt = (id: BodyId | null) => {
    const [was, now] = [hover.current, performance.now()]
    if (id) hover.current = was?.id === id ? (was.gone ? { id, since: now - Math.max(0, FADES - (now - was.gone)) } : was) : { id, since: was && !was.gone ? now - FADES : now }
    else if (was && !was.gone) hover.current = { ...was, gone: now }
    canvas.current?.setAttribute('data-on', id ? 'dot' : '')
  }
  /** What was drawn with an edge or a name, and where. */
  const spots = useRef<Spot[]>([])
  const [near] = useState(() => around(here.at, 9))
  const [bright] = useState(() => around(here.at, 9, true))
  const [others] = useState(() => galaxiesAround(offChart(here.at), 4000, 4e7).filter((g) => g.rank < 0.35).slice(0, 8).map((g) => ({ id: `x${g.key}` as BodyId, far: g.far })))
  /** What there is around the middle of the picture: the small stars, or the galaxies, each where it is drawn. */
  const small = useRef<{ stars: ReturnType<typeof sift>; many: ReturnType<typeof sift>; spots: Float32Array; ready: number; for: string } | null>(null)
  // where one has been: what one has found something at oneself, and what one has landed on
  const been = new Set<string | null>([...finds].filter(([, f]) => f.who === mine).map(([id]) => rootOf(id.split('/')[0])))
  const stars = (sites: Iterable<string>) => [...sites].flatMap((id) => { const p = siteNamed(id); return p ? [starAt(p.on)] : [] })
  const visited = new Set<BodyId>([...stars([...beenTo(story())].filter((m) => m.startsWith('land:')).map((m) => m.slice(5))), here.star, 'sun'])
  /** Where a quest leads. */
  const led = new Set([...ledOff(story())].flatMap((id) => (siteNamed(id) ? stars([id]) : [starAt(id as BodyId)])))
  /** Whether it has a name for whoever looks at the chart. The rest is a point of light. */
  const known = (id: BodyId) => { const s = starAt(id); return ours(id) || FAMED.has(s) || id === 'sun' || ringOf(id) <= able || visited.has(s) || led.has(s) || been.has(rootOf(id)) || isWorks(id) }
  const middle = useRef<V3>([0, 0, 0])
  const shown = useRef({ picked, been, known, course })
  useEffect(() => { shown.current = { picked, been, known, course } })
  /** From light years to a spot on the picture. */
  const lens = (w: number, h: number) => {
    const v = view.current
    const [rows, mid] = [facing(v), middleOf(v)]
    const [x0, y0, z0] = [v.at[0] + mid[0], v.at[1] + mid[1], v.at[2] + mid[2]]
    const k = Math.min(w, h) / 2 / v.reach
    const put = (x: number, y: number, z: number): V3 => [w / 2 + (rows[0][0] * x + rows[0][1] * y + rows[0][2] * z) * k, h / 2 + (rows[1][0] * x + rows[1][1] * y + rows[1][2] * z) * k, (rows[2][0] * x + rows[2][1] * y + rows[2][2] * z) * k]
    return {
      rows, k, see: (p: V3) => put(p[0] - x0, p[1] - y0, p[2] - z0),
      /** Something that belongs to a star, measured from it. */
      from: (star: V3) => { const [a, b, c] = [star[0] - v.at[0] - mid[0], star[1] - v.at[1] - mid[1], star[2] - v.at[2] - mid[2]]; return (p: V3) => put(p[0] + a, p[1] + b, p[2] + c) },
    }
  }
  useEffect(() => {
    let id = requestAnimationFrame(function draw() {
      id = requestAnimationFrame(draw)
      const el = canvas.current
      if (!el?.clientWidth) return
      const [w, h, ratio, now] = [el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, 2), performance.now()]
      if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) [el.width, el.height] = [Math.round(w * ratio), Math.round(h * ratio)]
      const t = trip.current
      if (t) {
        const k = Math.min(1, (now - t.since) / t.long)
        view.current = glide(t.from, t.to, k)
        if (k === 1) trip.current = null
      }
      const p = el.getContext('2d')!
      p.setTransform(ratio, 0, 0, ratio, 0, 0)
      p.globalAlpha = 1
      p.fillStyle = LINE
      p.fillRect(0, 0, w, h)
      p.lineJoin = 'round'
      const { reach, at } = view.current
      const { rows, k, see, from } = lens(w, h)
      const { picked, been, known, course } = shown.current
      const out = (x: number, y: number) => x < 0 || y < 0 || x > w || y > h
      setStep(stepAt(reach))
      const focus = view.current.on
      if (focus) setWorld(focus)
      spots.current = []
      // ---------- the sky behind it
      const wide = Math.hypot(w, h) * 0.55
      p.fillStyle = '#8f86c9'
      for (const [x, y, z, r] of LIGHTS) {
        if (rows[2][0] * x + rows[2][1] * y + rows[2][2] * z > 0) continue
        p.globalAlpha = r === 2 ? 0.55 : 0.32
        p.fillRect(w / 2 + (rows[0][0] * x + rows[0][1] * y + rows[0][2] * z) * wide, h / 2 + (rows[1][0] * x + rows[1][1] * y + rows[1][2] * z) * wide, r, r)
      }
      const big = Math.max(1.2, Math.min(4.5, 2.2 * (9000 / reach) ** 0.4))
      const g = galaxyHere(kmOf(at))
      const starry = reach > 0.05
      // ---------- the clouds of light that a galaxy is made of, from far off
      if (reach > 700 && reach < 9e5) {
        const come = between(reach, 700, 9000) * (1 - between(reach, 2e5, 9e5))
        const r = Math.max(4, Math.min(120, 1500 * k))
        starfield().forEach((s, i) => {
          if (i % 15 || Math.hypot(s.at[0], s.at[2]) > (s.kind ? 46_000 : 15_000)) return
          const [x, y] = see(s.at)
          if (x < -r || y < -r || x > w + r || y > h + r) return
          p.globalAlpha = come * 0.04
          p.fillStyle = s.kind === 0 ? '#ffb56b' : s.kind === 1 ? '#7a7cff' : '#ff6fb8'
          p.beginPath(); p.arc(x, y, r * (0.7 + s.big), 0, 7); p.fill()
        })
      }
      // ---------- how far it is, in rings around oneself that lie in the disc of the galaxy
      if (reach > 2 && reach < 9e4) for (const far of RULER) {
        const r = far * k
        if (r < 70 || r > Math.hypot(w, h) * 0.8) continue
        p.globalAlpha = 0.5 * Math.min(1, (r - 70) / 60)
        Object.assign(p, { lineWidth: 1, strokeStyle: '#4a4383' })
        p.beginPath()
        let low: V3 = [0, -1, 0]
        for (let i = 0; i <= 72; i++) { const a = (i / 72) * Math.PI * 2; const q = see([here.at[0] + Math.cos(a) * far, here.at[1], here.at[2] + Math.sin(a) * far]); p.lineTo(q[0], q[1]); if (q[1] > low[1]) low = q }
        p.stroke()
        if (out(low[0], low[1] + 6)) continue
        Object.assign(p, { font: `600 13px ${getComputedStyle(el).fontFamily}`, fillStyle: '#8f86c9', textAlign: 'center' })
        p.globalAlpha *= 1.8
        p.fillText(`${far.toLocaleString('en-US')} light years`, low[0], low[1] - 6)
        p.textAlign = 'left'
      }
      if (starry && g && isFar(g)) {
        paintOf(g).more(900)
        const k = 52_000 / g.reach
        for (const s of paintOf(g).stars) {
          const [x, y] = see(yearsOf(outOf(g, s.at)))
          if (out(x, y)) continue
          p.globalAlpha = 0.8
          p.fillStyle = been.has(s.id) ? '#d9ff8f' : can < 3 ? GRAY : DEEP[s.sort].color
          const r = Math.max(1, Math.min(3.5, 1.8 * (9000 / (reach * k)) ** 0.4))
          p.fillRect(x - r / 2, y - r / 2, r, r)
        }
      }
      small.current ??= { stars: sift(48_000, 'stars'), many: sift(32_000, 'galaxies'), spots: new Float32Array(144_000), ready: 0, for: '' }
      const some = small.current
      // nothing is looked for while the picture is on its way somewhere else
      const level = starry && reach < 260 && g ? 'stars' : reach > MANY ? 'many' : null
      if (level) {
        const s = some[level]
        const from = level === 'stars' ? into(g!, kmOf(at)) : offChart(at)
        const slack = level === 'stars' ? 12 : 3e7
        const sort = `${level}${level === 'stars' ? g!.key : ''}`
        if (some.for !== sort || (s.done && Math.hypot(from[0] - s.from[0], from[1] - s.from[1], from[2] - s.from[2]) > slack)) {
          s.begin(from, level === 'stars' ? dimAt(g!, from) : WEB_DIM, slack, g ?? HOME)
          some.for = sort
          some.ready = 0
        }
        if (s.step(performance.now() + 5) && !some.ready) {
          for (let i = 0; i < s.many; i++) {
            const o: V3 = [s.from[0] + s.at[i * 3], s.from[1] + s.at[i * 3 + 1], s.from[2] + s.at[i * 3 + 2]]
            some.spots.set(level === 'stars' ? yearsOf(outOf(g!, o)).map((v, j) => v - at[j]) : onChart(o).map((v, j) => v - at[j]), i * 3)
          }
          some.ready = s.many || 1
          middle.current = [...at]
        }
        const m = middle.current
        const come = Math.min(1, (level === 'stars' ? 260 - reach : reach - MANY) / (level === 'stars' ? 80 : 6e5)) * between(reach, 0.05, 0.5)
        for (let i = 0; some.ready && i < s.many; i++) {
          const o = some.spots
          const [x, y] = see([m[0] + o[i * 3], m[1] + o[i * 3 + 1], m[2] + o[i * 3 + 2]])
          if (out(x, y)) continue
          const rank = s.rank[i]
          p.globalAlpha = come * (level === 'stars' ? 0.85 - rank * 0.35 : rank < 0.06 ? 0.95 : 0.6)
          if (can < (level === 'stars' && !isFar(g!) ? 2 : 3)) p.globalAlpha *= 0.6
          p.fillStyle = level === 'stars' ? SKY[s.look[i]] : hex(170 + s.look[i] * 170, 0.6, 0.82)
          const r = level === 'stars' ? 1.3 + 2 * (1 - rank) ** 6 : rank < 0.06 ? 3 : rank < 0.35 ? 2.2 : 1.5
          p.fillRect(x - r / 2, y - r / 2, r, r)
        }
      }
      if (starry && reach < 3e6) starfield().forEach((s, i) => {
        const off = Math.abs(s.at[0] - at[0]) + Math.abs(s.at[1] - at[1]) + Math.abs(s.at[2] - at[2])
        if (off > reach * 3) return
        const [x, y] = see(s.at)
        if (out(x, y)) return
        p.globalAlpha = (off < reach * 0.9 ? 0.95 : 0.35) * (can < 2 ? 0.55 : 1)
        p.fillStyle = been.has(`x${i}`) ? '#d9ff8f' : s.kind === 0 ? '#ffd9a0' : s.kind === 1 ? '#b9ccff' : '#ff8fc4'
        const r = big * (0.6 + s.big * 0.7)
        p.fillRect(x - r / 2, y - r / 2, r, r)
      })
      // where somebody comes from, for whoever knows that there is somebody
      if (starry && reach < 3e6) pinned.forEach((s, i) => {
        const [x, y] = see(s.at)
        if (out(x, y)) return
        const r = big * (knows(story()) ? 2 : 1.2)
        p.globalAlpha = 1
        p.fillStyle = been.has(`x${FIRST + i}`) ? '#d9ff8f' : knows(story()) ? '#ffcf5a' : '#ffd9a0'
        p.beginPath(); p.arc(x, y, r / 1.6, 0, 7); p.fill()
      })
      p.globalAlpha = 1
      const font = getComputedStyle(el).fontFamily
      /** Names keep off each other: whoever comes first has the room. */
      const taken: [number, number, number, number][] = []
      const name = (text: string, x: number, y: number, color: string, must = false, size = 15) => {
        if (!text) return
        p.font = `700 ${size}px ${font}`
        const box: [number, number, number, number] = [x - 2, y - size, x + p.measureText(text).width + 4, y + 5]
        if (!must && taken.some((o) => o[0] < box[2] && o[2] > box[0] && o[1] < box[3] && o[3] > box[1])) return
        taken.push(box)
        Object.assign(p, { lineWidth: 4, strokeStyle: LINE, fillStyle: color })
        p.strokeText(text, x, y)
        p.fillText(text, x, y)
      }
      /** A star or a galaxy: a point, four rays if it shines by itself, and its name. */
      const say = (id: BodyId, text: string, color: string, dot = color) => {
        const [x, y] = see(where(id))
        if (out(x, y)) return
        spots.current.push({ id, x, y, r: 5 })
        p.fillStyle = dot
        if (body(id).star) { p.beginPath(); for (let i = 0; i < 8; i++) { const [a, r] = [(i / 8) * Math.PI * 2, i % 2 ? 2.6 : 9]; p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) } p.fill() }
        else { p.beginPath(); p.arc(x, y, 4, 0, 7); p.fill() }
        name(text, x + 14, y + 5, color)
      }
      const rung = (x: number, y: number, r: number, color: string) => { Object.assign(p, { lineWidth: 2.5, strokeStyle: color }); p.beginPath(); p.arc(x, y, r, 0, 7); p.stroke() }

      // ---------- the worlds around the star in the middle
      const star = focus ? starAt(focus) : here.open ? null : here.star
      const come = star && floorOf(star) !== OPEN ? 1 - between(reach, 0.02, 0.4) : 0
      const [worlds, near_] = [come > 0 ? worldsOf(star!, days) : [], come > 0 ? from(where(star!)) : null]
      const placed = new Map<BodyId, Spot & { z: number }>()
      if (near_) {
        const sun = near_([0, 0, 0])
        const one = body(star!)
        placed.set(star!, { id: star!, x: sun[0], y: sun[1], z: sun[2], r: Math.max((one.radius / LIGHT_YEAR) * k, 4 + 5 * come) })
        for (const o of worlds) { const q = near_(o.at); placed.set(o.b.id, { id: o.b.id, x: q[0], y: q[1], z: q[2], r: Math.max((o.b.radius / LIGHT_YEAR) * k, (o.b.gas ? 7 : 4.5) * come) }) }
        /** Whether it stands clear of what it goes around. */
        const clear = (o: (typeof worlds)[number]) => { const [a, b] = [placed.get(o.b.id)!, placed.get(o.from) ?? placed.get(star!)!]; return o.b.id === focus || o.b.id === picked || Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > b.r + a.r + 5 }
        for (const o of worlds) {
          const round = worlds.find((w) => w.b.id === o.from)?.at ?? [0, 0, 0]
          const wide = Math.hypot(...o.way[0]) * k
          if (wide < 12 || wide > 14_000 || !clear(o)) continue
          p.globalAlpha = come * Math.min(1, (wide - 12) / 30) * (o.b.id === picked ? 1 : 0.6)
          Object.assign(p, { lineWidth: o.b.id === picked ? 2 : 1.4, strokeStyle: o.b.id === picked ? '#d9ff8f' : far(o.b.id) ? '#4a4383' : '#7d74c4' })
          p.beginPath()
          for (const q of o.way) { const [x, y] = near_([q[0] + round[0], q[1] + round[1], q[2] + round[2]]); p.lineTo(x, y) }
          p.closePath()
          p.stroke()
        }
        p.globalAlpha = come
        const all = [{ b: one, at: [0, 0, 0] as V3, clear: true }, ...worlds.map((o) => ({ b: o.b, at: o.at, clear: clear(o) }))].filter((o) => o.clear).toSorted((a, b) => placed.get(a.b.id)!.z - placed.get(b.b.id)!.z)
        for (const { b, at } of all) {
          const o = placed.get(b.id)!
          if (o.x < -o.r * 3 || o.y < -o.r * 3 || o.x > w + o.r * 3 || o.y > h + o.r * 3) continue
          const l = Math.hypot(...at) || 1
          drawBall(p, b, o.x, o.y, o.r, rows, [-at[0] / l, -at[1] / l, -at[2] / l], days, !!drag.current || !!trip.current)
          spots.current.push(o)
        }
        p.globalAlpha = 1
        // the one that is picked and the one that one is on first, so that they have the room
        for (const { b } of all.toSorted((a, b) => Number(b.b.id === picked) - Number(a.b.id === picked) || Number(b.b.id === here.on) - Number(a.b.id === here.on))) {
          const o = placed.get(b.id)!
          if (out(o.x, o.y) || (o.r > Math.min(w, h) * 0.3 && b.id !== here.on)) continue
          if (b.id === picked && o.r < 40) rung(o.x, o.y, o.r + 6, far(b.id) ? '#b8b3d0' : '#d9ff8f')
          const inside = o.r > Math.min(w, h) * 0.25
          if (inside) continue
          name(known(b.id) ? b.name : '', o.x + o.r + 9, o.y + 5, b.id === picked ? (far(b.id) ? '#b8b3d0' : '#d9ff8f') : far(b.id) ? '#8f8aad' : '#f6eede', b.id === picked)
          if (b.id === here.on && !here.wheel && !looking) name('You are here', o.x + o.r + 9, o.y + 21, '#ff8a6b', true, 13)
        }
      }
      /** Where something is in the picture, whatever it is. */
      const spotOf = (id: BodyId): V3 => { const o = placed.get(id); if (o) return [o.x, o.y, o.z]; const s = starAt(id); return s === star && near_ ? near_(relOf(id, days)) : see(where(id)) }
      const me: V3 = here.open || here.wheel ? see(here.at) : spotOf(here.on)

      // ---------- the ways: the one that is set, and the one to what is picked
      const run = calm() ? 0 : now / 45
      const line = (id: BodyId, color: string, wide: number) => {
        const [a, b] = [[...me], isWorks(id) ? rimAt(spotOf(id), w, h) : [...spotOf(id)]]
        // from edge to edge, and not over what it joins
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
        const [far, r, q] = [Math.hypot(dx, dy), placed.get(here.on)?.r ?? 0, (placed.get(id)?.r ?? 0) + 5]
        if (far < r + q + 8) return
        a[0] += (dx / far) * r, a[1] += (dy / far) * r, b[0] -= (dx / far) * q, b[1] -= (dy / far) * q
        Object.assign(p, { strokeStyle: color, lineWidth: wide, lineDashOffset: -run })
        p.setLineDash([9, 7])
        p.beginPath()
        p.moveTo(a[0], a[1])
        p.lineTo(b[0], b[1])
        p.stroke()
        p.setLineDash([])
      }
      if (course && course !== here.on) line(course, '#d9ff8f', 3)
      if (picked && picked !== course && picked !== here.on && !far(picked)) line(picked, '#8fa86a', 2)

      // ---------- names
      if (picked && starry && !placed.has(picked) && !isWorks(picked)) {
        const [x, y] = see(where(picked))
        rung(x, y, 11, far(picked) ? '#b8b3d0' : '#d9ff8f')
        spots.current.push({ id: picked, x, y, r: 9 })
        name(starAt(picked) === here.star || !known(picked) ? '' : body(picked).name, x + 17, y + 5, far(picked) ? '#b8b3d0' : '#d9ff8f', true)
      }
      if (looking && starry && reach < MANY && !placed.has('sun')) { rung(me[0], me[1], 7, '#ffd84a'); name('The sun', me[0] + 14, me[1] + 5, '#ffe9a0', true) }
      if (!looking && starry && !here.wheel && !placed.has(here.star)) { rung(me[0], me[1], 9, '#ff5b3d'); name('You', me[0] + 14, me[1] + 5, '#ff8a6b', true) }
      if (here.wheel || here.open) { rung(me[0], me[1], 9, '#ff5b3d'); name('You', me[0] + 14, me[1] + 5, '#ff8a6b', true) }
      const dotOf = (id: BodyId) => (known(id) ? (body(id).star ?? '#f6eede') : GRAY)
      if (reach > 2e6) { const [x, y] = see([0, 0, 0]); p.fillStyle = '#f6eede'; p.beginPath(); p.arc(x, y, 4, 0, 7); p.fill(); name('Our galaxy', x + 14, y + 5, '#f6eede') }
      if (starry && reach < 40) for (const s of [...REAL, ...near.slice(0, 7).map(({ id }) => ({ id, at: where(id) }))]) {
        // a thread from the star to the plane that the rings lie in, for how high up it is
        const [a, b] = [see(s.at), see([s.at[0], here.at[1], s.at[2]])]
        if (out(a[0], a[1])) continue
        Object.assign(p, { globalAlpha: 0.55, lineWidth: 1, strokeStyle: '#5a529a' })
        p.beginPath(); p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]); p.stroke()
        p.beginPath(); p.ellipse(b[0], b[1], 3, 1.6, 0, 0, 7); p.stroke()
        p.globalAlpha = 1
      }
      // those around home are all in one spot, unless one looks closely
      for (const s of REAL) if (starry && s.id !== picked && !placed.has(s.id) && reach < MANY && (reach < 200 || lone(s.id)) && (s.id !== here.star || here.open)) say(s.id, known(s.id) ? body(s.id).name : '', far(s.id) ? '#8f8aad' : '#f6eede', dotOf(s.id))
      if (reach > MANY) for (const s of WHOLES) if (s.id !== picked) say(s.id, known(s.id) ? body(s.id).name : '', far(s.id) ? '#8f8aad' : '#f6eede', dotOf(s.id))
      if (knows(story())) for (const s of SITES_TO_BE) if (reach > MANY || s.id === picked) {
        const [x, y] = rimAt(see(s.at), w, h)
        spots.current.push({ id: s.id, x, y, r: 16 })
        Object.assign(p, { lineWidth: 7, strokeStyle: '#2a2733' })
        p.beginPath(); p.arc(x, y, 13, 0, 7); p.stroke()
        Object.assign(p, { lineWidth: 5, strokeStyle: '#ffc93a' })
        p.setLineDash([6.8, 6.8])
        p.beginPath(); p.arc(x, y, 13, 0, 7); p.stroke()
        p.setLineDash([])
        p.font = `700 15px ${font}`
        // under it, or over it where there is no more room
        name(body(s.id).name, x - p.measureText(body(s.id).name).width / 2, y > h - 60 ? y - 24 : y + 34, s.id === picked ? '#d9ff8f' : '#ffc93a', true)
      }
      if (starry && reach < 6000) for (const { id } of reach < 24 ? near.slice(0, 7) : bright) if (id !== picked && !placed.has(id)) say(id, known(id) ? body(id).name : '', far(id) ? '#8f8aad' : '#c9c4f0', dotOf(id))
      const ship = looking ? null : news()
      if (ship && reach > 2e-8) {
        const [a, b] = [ship.at, ship.to ?? ship.at].map((o) => spotOf(o.on as BodyId))
        const [x, y] = [a[0] + (b[0] - a[0]) * ship.share, a[1] + (b[1] - a[1]) * ship.share]
        // next to oneself it says nothing that one doesn't know
        if (Math.hypot(x - me[0], y - me[1]) > 24 || ship.to) {
          p.save()
          p.translate(x, y - 20)
          p.scale(1.3, 1.3)
          saucer(p, LINE, '#f6eede', '#c9f0ff')
          p.restore()
          const text = ship.to ? `Your ship, ${tellTime(ship.left)} out` : 'Your ship'
          p.font = `700 15px ${font}`
          name(text, x - 22 - p.measureText(text).width, y - 14, SHIP, true)
        }
      }
      // ---------- what is pointed at
      const held = hover.current
      const at_ = held?.id
      const lit = held ? (held.gone ? 1 - (performance.now() - held.gone) / FADES : Math.min(1, (performance.now() - held.since) / FADES)) : 0
      if (at_ && at_ !== picked && lit > 0) {
        p.globalAlpha = lit
        const [x, y] = spotOf(at_)
        const r = placed.get(at_)?.r ?? 5
        if (r < Math.min(w, h) * 0.25) rung(x, y, r + 5, '#f6eede')
        if (r < Math.min(w, h) * 0.25) name(known(at_) ? body(at_).name : 'Too far to make out', x + r + 9, y + 5, '#ffffff', true)
        p.globalAlpha = 1
      }
    })
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the rest is read from refs, or never changes
  }, [here, near, can, looking])

  /** Closer or farther away. Where the earth fills the picture it goes on in the map of it, for whoever stands there. */
  const past = useRef(1)
  const zoom = (k: number) => {
    trip.current = null
    const v = view.current
    const floor = floorOf(v.on)
    const reach = v.reach * k ** paceAt(v.reach)
    past.current = reach < floor || (only && reach > WIDEST) ? past.current * k : 1
    if (only && past.current > 1.4) return only.past()
    if (only && v.on && past.current < 0.72 && only.close(v.on)) return only.into(v.on, v.on === 'earth' ? under(v, days) : undefined)
    if (!only && here.ground && v.on === 'earth' && past.current < 0.85) return cross('earth', under(v, days)), setHud({ over: 'map' })
    view.current = { ...v, reach: Math.max(floor, Math.min(WIDEST, reach)) }
  }
  /** How far off one sees all that goes around a star. */
  const allOf = (star: BodyId) => (star === 'sun' ? 1e-4 : Math.max(floorOf(star) * 4, 1.4 * Math.max(0, ...worldsOf(star, days).map((o) => Math.hypot(...o.at)))))
  const isWhole = (id: BodyId) => floorOf(id) === OPEN
  /** Has something in the middle, from as far off as it takes to see it and to tell it from the rest. close: right up to it. */
  const show = (id: BodyId, close = false) => {
    setPicked(id)
    const [v, reach] = [view.current, view.current.reach]
    if (isWorks(id)) return fly({ ...v, on: null, off: [0, 0, 0], reach: 2e8, at: here.at })
    if (isWhole(id)) return fly(on(id, reachTo(id) === 'beyond' || id === 'andromeda' ? (reach < MANY ? 3e7 : reach) : Math.max(200, Math.min(3000, reach)), v))
    if (starAt(id) === id) return fly(on(id, close ? allOf(id) : id === 'hole' ? 9000 : id === view.current.on && reach < 0.05 ? reach : near.some((s) => s.id === id) ? 12 : Math.max(8, Math.min(reach, 3200)), v))
    const way = Math.hypot(...worldsOf(starAt(id), days).find((o) => o.b.id === id)?.way[0] ?? relOf(id, days))
    fly(on(id, close ? floorOf(id) * 1.7 : reach > way * 2.4 ? way * 1.5 : reach, v))
  }
  const goTo = (to: Step) => {
    const v = view.current
    const star = v.on ? starAt(v.on) : here.star
    if (to === 'ball') { const id = v.on && starAt(v.on) !== v.on ? v.on : here.on; return fly(on(id, floorOf(id) * 1.7, v)) }
    if (to === 'sun') return fly(on(star, allOf(star), v))
    if (to === 'stars') return fly(here.open && !v.on ? { ...v, at: here.at, reach: 14 } : on(star, 14, v))
    if (to === 'many') return fly({ ...v, on: null, off: [0, 0, 0], reach: 2e8, at: here.at })
    const g = galaxyHere(kmOf(here.at))
    fly(g && isFar(g) ? { ...v, on: null, off: [0, 0, 0], reach: g.reach * 1.2, at: yearsOf(g.at) } : { ...v, on: null, off: [0, 0, 0], at: [0, 0, 0], reach: ALL, tip: Math.max(0.6, Math.abs(v.tip)) })
  }
  const spotIn = (e: { clientX: number; clientY: number }, el: HTMLElement) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height] as const }
  /** What there is at a spot of the picture. */
  const hit = (x: number, y: number, w: number, h: number): BodyId | null => {
    let [best, least] = [null as BodyId | null, 18]
    for (const s of spots.current) { const off = Math.hypot(s.x - x, s.y - y) - s.r - 4; if (off < least) [best, least] = [s.id, off] }
    const { see } = lens(w, h)
    const { reach, at } = view.current
    if (reach < 0.05) return best
    const look = (id: BodyId, p: V3, dear: number) => {
      const [u, v] = see(p)
      const off = Math.hypot(u - x, v - y) - dear + (Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]) / reach) * 3
      if (off < least) [best, least] = [id, off]
    }
    if (reach < 3e6) starfield().forEach((s, i) => look(`x${i}`, s.at, 0))
    if (reach < 3e6) pinned.forEach((s, i) => look(`x${FIRST + i}`, s.at, 5))
    const g = galaxyHere(kmOf(at))
    if (g && isFar(g) && reach < g.reach * 4) for (const s of paintOf(g).stars) look(s.id, yearsOf(outOf(g, s.at)), 0)
    const some = small.current
    if (some?.ready && (reach < 260 || reach > MANY)) {
      const s = reach > MANY ? some.many : some.stars
      let to = -1
      for (let i = 0; i < s.many; i++) {
        const [o, m] = [some.spots, middle.current]
        const was = least
        look('sun', [m[0] + o[i * 3], m[1] + o[i * 3 + 1], m[2] + o[i * 3 + 2]], 0)
        if (least < was) to = i
      }
      if (to >= 0) {
        const o: V3 = [s.from[0] + s.at[to * 3], s.from[1] + s.at[to * 3 + 1], s.from[2] + s.at[to * 3 + 2]]
        const star = reach > MANY ? null : g && deepAround(g, o, 1)[0]
        const whole = reach > MANY ? galaxiesAround(o, 1, 1e5)[0] : null
        best = star ? nameIn(star.cube, star.n) : whole ? `x${whole.key}` : null
      }
    }
    return best
  }
  const up = (e: PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current
    fingers.current.delete(e.pointerId)
    if (fingers.current.size) return
    drag.current = null
    if (!d || d.far > 6) return
    const best = hit(...spotIn(e, e.currentTarget))
    if (best) show(best)
  }
  const last = useRef(0)
  const turn = (dx: number, dy: number) => { trip.current = null; const v = view.current; view.current = { ...v, turn: v.turn - dx * 0.006, tip: Math.max(-1.55, Math.min(1.55, v.tip + dy * 0.006)) } }
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const [d, was] = [drag.current, fingers.current.get(e.pointerId)]
    if (!d || !was) {
      // what is under the pointer, a few times a second: that is a look at every star there is
      if (e.pointerType === 'touch' || performance.now() - last.current < 60) return
      last.current = performance.now()
      pointAt(hit(...spotIn(e, e.currentTarget)))
      return
    }
    pointAt(null)
    const [dx, dy] = [e.clientX - was[0], e.clientY - was[1]]
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    fingers.current.set(e.pointerId, [e.clientX, e.clientY])
    d.far += Math.abs(dx) + Math.abs(dy)
    if (!other) { if (d.far > 3) turn(dx, dy); return }
    const long = (x: number, y: number) => Math.max(20, Math.hypot(x - other[0], y - other[1]))
    zoom(long(was[0], was[1]) / long(e.clientX, e.clientY))
  }
  const star = picked && bodyNamed(picked)
  const worlds: Body[] = !star ? [] : starAt(star.id) === star.id && !isWhole(star.id) && !isWorks(star.id) ? worldsOf(star.id, days).filter((o) => o.from === star.id || !bodyNamed(o.from)).map((o) => o.b) : star.id === 'earth' ? [body('moon')] : BODIES.filter((b) => b.round?.id === star.id && !b.craft)
  const found = (b: Body) => { const all = findsOn(b); return b.world && finds.has(b.id) ? `${all.filter((f) => finds.has(f.id)).length} of ${all.length} found, first seen by ${finds.get(b.id)!.owner}` : b.say }
  // ---------- how one gets there
  /** The ship that one sits in goes right away. The one on the ground takes it from there. */
  const inDoor = !!useAsking()
  const byShip = (id: BodyId) => running() && ringOf(id) <= engineOf(story().kit)
  const sail = (id: BodyId) => {
    if (here.wheel) return setHud({ over: null }), setSet(id), voyaging()?.setCourse(id)
    plan(id)
    note(`Course set for ${body(id).name}. ${here.ground ? 'Take your ship up until the sky turns black' : 'Take off with your ship'}, and it goes there by itself`)
  }
  const dialTo = (id: BodyId) => ({ name: body(id).name, reach: reachTo(id), to: { out: { space: id } } })
  /** A portal goes where there is something to stand on. In the ship out there it opens right ahead. */
  const byDoor = (id: BodyId) => (here.wheel ? isTurning() : story().kit.includes('portalgun') && !noPortal(story(), reachTo(id)) && (isTurning() || !!voyaging()?.site() || !here.ground || !!groundOf(id)))
  const portal = (id: BodyId) => {
    const d = dialTo(id)
    if (isTurning() || here.ground || (!here.wheel && voyaging()?.site())) return void aimAt(d)
    setHud({ over: null })
    const tint = pourOf(story(), d)?.color
    if (openTo(d.reach)) voyaging()?.go(d.to.out, { tint })
  }
  const kmTo = (id: BodyId) => { const [a, b] = [relOf(id, days), here.open || here.wheel ? ((h) => [here.at[0] - h[0], here.at[1] - h[1], here.at[2] - h[2]] as V3)(where(here.star)) : relOf(here.on, days)]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * LIGHT_YEAR }
  const farTo = (id: BodyId) => { const p = where(id); return Math.hypot(p[0] - here.at[0], p[1] - here.at[1], p[2] - here.at[2]) }
  const tellFar = (id: BodyId) => (id === here.on && !here.open ? 'You are here' : starAt(id) === here.star && !here.open ? apart(kmTo(id), metric) : long(farTo(id)))
  const line = (id: BodyId) => <li key={id}><button aria-pressed={picked === id} data-far={far(id) || undefined} onClick={() => show(id)}><b>{lived(id) || body(id).name}{far(id) && <Icon of="lock" size={16} />}</b><span>{lived(id) && `${body(id).name}, `}{tellFar(id)}{been.has(rootOf(id)) ? ', you have finds there' : ''}</span></button></li>
  const looks = find.trim()
  const lived = (id: BodyId) => { const i = Number(id.slice(1)) - FIRST; const s = isMade(id) ? STARS[i] : undefined; return s && knows(story()) ? HOMES.filter((h) => h.star === s.id).map((h) => h.name).join(', ') : '' }
  /** Every list there is, each star on the first one that it fits, and what is unknown on none. */
  const all: { id: string; name: string; glyph: Glyph; color: string; ids: BodyId[] }[] = [
    { id: 'led', name: 'A quest leads there', glyph: 'quest', color: '#ffcf2e', ids: [...led].filter((id) => id !== 'sun') },
    { id: 'sun', name: 'Around our sun', glyph: 'sight', color: '#ffd84a', ids: ['sun', ...worldsOf('sun', days).map((o) => o.b.id)] },
    { id: 'been', name: 'Places you’ve been', glyph: 'been', color: '#c9a6ff', ids: [...visited, ...([...been].filter((id) => id) as BodyId[])] },
    { id: 'close', name: 'Close by', glyph: 'sight', color: '#fff3b0', ids: near.slice(0, 9).map((s) => s.id) },
    { id: 'bright', name: 'Bright ones', glyph: 'sight', color: '#ffd9a0', ids: bright.slice(0, 9).map((s) => s.id) },
    ...(knows(story()) ? REGIONS.map((r) => ({ id: r.id, name: r.name, glyph: 'home' as const, color: '#ffcf5a', ids: STARS.flatMap((s, i) => (s.region === r.id ? [`x${FIRST + i}` as BodyId] : [])) })) : []),
    { id: 'old', name: 'Known for ages', glyph: 'sight', color: '#b9ccff', ids: REAL.map((s) => s.id) },
    { id: 'galaxies', name: 'Other galaxies', glyph: 'sight', color: '#ff8fc4', ids: [...WHOLES, ...others].map((s) => s.id) },
    ...(knows(story()) ? [{ id: 'works', name: 'Under construction', glyph: 'tools' as const, color: '#ffc93a', ids: SITES_TO_BE.map((s) => s.id) }] : []),
  ]
  const listed = new Set<BodyId>()
  let hidden = 0
  const lists = all.map((l) => ({ ...l, ids: l.ids.filter((id) => {
    if (listed.has(id)) return false
    listed.add(id)
    if (!known(id)) return hidden++, false
    return fits(looks, { name: body(id).name, words: `${lived(id)} ${body(id).say}` })
  }) }))
  const names: Partial<Record<Step, string>> = { ball: body(world === starAt(world) ? here.on : world).name, sun: starAt(world) === 'sun' ? 'Our sun' : 'This sun' }
  return (
    <div className="atlas chart" data-only={looking || undefined}>
      {!only && <div className="where">
        {!here.ground && <Sides list={false} />}
        <input className="find" type="search" aria-label="Look for a star or a planet" placeholder="Find a planet or a star" value={find} onChange={(e) => setFind(e.target.value)} />
        {lists.map(({ id, name, glyph, color, ids }) => ids.length > 0 && <Fold key={id} id={`stars:${id}`} name={name} glyph={glyph} color={color} count={ids.length} forced={!!looks}><ul>{ids.map(line)}</ul></Fold>)}
        {looks && lists.every((l) => !l.ids.length) && <p className="unfound">Nothing you know of goes by that name.</p>}
        {!looks && <Unfound many={hidden} why={running() || can ? `too far for ${FUELS[can as 0 | 1 | 2 | 3].name}` : 'farther out than you get'} />}
      </div>}
      <div className="bigmap">
        <canvas
          ref={canvas}
          data-point
          data-lifts={begin.then ? '' : undefined}
          tabIndex={0}
          aria-label="Chart of space. Drag or use the arrow keys to turn it, the wheel or plus and minus to come closer and go farther away, and click something to pick it"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, [e.clientX, e.clientY]); drag.current = { far: fingers.current.size > 1 ? 99 : 0 } }}
          onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => { fingers.current.delete(e.pointerId); if (!fingers.current.size) drag.current = null }}
          onPointerLeave={() => pointAt(null)}
          onDoubleClick={() => { if (picked) { if (only?.close(picked) && view.current.on === picked && view.current.reach < floorOf(picked) * 2) only.into(picked); else show(picked, true) } }}
          onWheel={(e) => zoom(Math.exp(Math.max(-240, Math.min(240, e.deltaY)) * 0.0018))}
          onKeyDown={(e) => {
            const way = ({ ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] } as Record<string, [number, number] | undefined>)[e.key]
            if (way) turn(...way)
            else if (e.key === '+' || e.key === '=') zoom(0.75)
            else if (e.key === '-') zoom(1.33)
            else return
            e.preventDefault()
            e.stopPropagation()
          }}
        />
        <div className="zooms">
          <button aria-label="Closer" onClick={() => zoom(0.6)}>+</button>
          <button aria-label="Farther away" onClick={() => zoom(1.7)}>−</button>
          {/* the street has one more button, and the steps stay where they are */}
          {here.ground && !only && <button aria-hidden disabled tabIndex={-1} style={{ visibility: 'hidden' }}>Me</button>}
          <Ladder at={step} names={names} street={here.ground && !only} onPick={(to) => { if (to !== 'street') return goTo(to); cross('earth', { lat: NaN, lon: NaN }); setHud({ over: 'map' }) }} />
        </div>
        {grown > 0 && <div className="grown" role="status"><b>It goes on</b><p>{FUELS[grown as 1].goes}. All of that is in reach now.</p><button className="primary" onClick={() => { setGrown(0); goTo(grown === 1 ? 'sun' : grown === 2 ? 'stars' : 'many') }}>Show me</button></div>}
        {star && only && (
          <div className="aimed">
            <h2>{known(star.id) ? star.name : 'Too far to make out'}</h2>
            <p>{star.id !== 'earth' && `${starAt(star.id) === 'sun' ? apart(kmTo(star.id), metric) : long(farTo(star.id))} from the earth. `}{known(star.id) ? `${star.say}.` : 'Nobody has a name for it until somebody has been there.'}</p>
            {known(star.id) && worlds.length > 0 && <ul className="worlds">{worlds.map((b) => <li key={b.id}><button onClick={() => show(b.id, true)}><b>{b.name}</b> <span>{b.say}</span></button></li>)}</ul>}
            {known(star.id) && <div className="row">
              {only.close(star.id) && <button className="primary" onClick={() => only.into(star.id)}>{star.id === 'earth' ? 'Back to the map' : 'Look at it'}</button>}
              {only.places(star.id).map((p) => <button key={p.id} onClick={p.go}>{p.name}</button>)}
            </div>}
          </div>
        )}
        {star && !only && !grown && (
          <div className="aimed">
            <h2>{known(star.id) ? star.name : 'Too far to make out'}</h2>
            <p>{tellFar(star.id)}. {known(star.id) && `${star.say}.`}</p>
            {known(star.id) && !ours(star.id) && SURE[sure(star)] && <p className="sure">{sure(star) === 'made' ? SURE.made : 'The star is real, and so are its worlds. What it looks like on them is our guess'}.</p>}
            {known(star.id) && worlds.length > 0 && <ul className="worlds">{worlds.map((b) => <li key={b.id}><button onClick={() => show(b.id, true)}><b>{b.name}</b> <span>{found(b)}</span>{far(b.id) && <Icon of="lock" size={16} />}</button></li>)}</ul>}
            {far(star.id) && <p className="takes locked"><Icon of="lock" size={22} />{running() || can ? tooFar(known(star.id) ? star.name : 'It', can as 0 | 1 | 2 | 3) : `${dead()}. Until then you can only look`}.</p>}
            {!far(star.id) && !running() && !here.wheel && star.id !== here.on && !byDoor(star.id) && <p className="takes">{dead()}. Until then you can only look.</p>}
            {course === star.id && <p className="takes set">Course set. {here.wheel ? 'You are on your way.' : `${here.ground ? 'Take your ship up until the sky turns black' : 'Take off with your ship'}, and it goes there by itself.`}</p>}
            {star.id !== here.on && !far(star.id) && <div className="row">
              {!inDoor && (here.wheel ? !isTurning() : byShip(star.id)) && (course === star.id ? !here.wheel && <button onClick={() => plan(null)}>Forget the course</button> : <button className="primary" onClick={() => sail(star.id)}>Set course</button>)}
              {byDoor(star.id) && <button className={!inDoor && (byShip(star.id) || here.wheel) ? undefined : 'primary'} onClick={() => portal(star.id)}>{inDoor ? 'Go there' : 'Open a portal there'}</button>}
            </div>}
          </div>
        )}
      </div>
    </div>
  )
}
