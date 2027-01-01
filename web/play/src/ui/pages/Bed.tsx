/**
 * Gardening as a game of its own: the garden from above, on a grid of feet. One lays beds and moves them, draws up what is to grow where, and
 * sows, waters and picks by sweeping over the squares.
 */
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { advise, type Brush, clear, countdown, countOf, covers, type Crop, CROPS, cropOf, foesOf, friendsOf, type Gap, grown, middleOf, nextRipe, places, type Planting, type Plot, ripeIn, seasons, snapBed, squareAt, squaresOf, tuck, WHOLE, worth } from '@/rules/things/garden'
import { HOME, turned } from '@/rules/home/house'
import { wants } from '@/rules/story/story'
import type { Point } from '@/rules/home/plan'
import { playing, resume, useHud } from '@/state/game'
import { garden, mean, tend, useGarden } from '@/state/garden'
import { BED, type Board } from '@/game/hands/gardening'
import { useStored } from '@/engine/base/hooks'
import { Icon, Sticker } from '@/ui/icons'
import { usePurse } from '@/state/purse'
import { clock, story, useStory } from '@/state/story'

const [INK, SOIL, WET, WOOD] = ['#1d1526', '#7d5c46', '#4f382c', '#b98a58']
const SIZES: [w: number, d: number][] = [[4, 4], [8, 4], [6, 3], [8, 2], [12, 4], [3, 3]]
type Tool = 'hand' | 'seed' | 'trowel' | { w: number; d: number }
type Held = { key?: string; plot: Plot & { tight: boolean; over: boolean; gaps: Gap[] }; good: boolean }
const BRUSHES: [Brush, string, string][] = [['whole', 'Whole', 'M1 1H11V11H1Z'], ['half', 'Half', 'M1 1H6V11H1Z'], ['quarter', 'Quarter', 'M1 1H6V6H1Z']]
/** What grows in the squares of a bed, along with what is still meant to. */
const together = (plan: Record<number, Planting[]> = {}, sown: Record<number, Planting[]> = {}) => Object.fromEntries([...new Set([...Object.keys(plan), ...Object.keys(sown)])].map((i) => [i, [...(sown[+i] ?? []), ...(plan[+i] ?? []).filter((m) => !(sown[+i] ?? []).some((s) => s.c === m.c))]]))
const lines = (q: Point[]) => q.map((p) => p.join()).join(' ')
/** The box around a bed that stands askew, for whatever wants to line up with it. */
const boxOf = ({ x, z, w, d, turn }: Board): Plot => { const a = (turn * Math.PI) / 180; const [c, s] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))]; return { x, z, w: w * c + d * s, d: w * s + d * c } }
const sameSeason = () => { const now = new Date(); return `${now.getFullYear() + (now.getMonth() > 6 ? 1 : 0)}-05-15` }
const day = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })

/** One square foot from above, as large as it is by now, in tenths. */
const Plants = memo(function Plants({ letter, q, size, ripe }: { letter: string; q: number; size: number; ripe: boolean }) {
  const crop = cropOf(letter)
  if (!crop) return null
  const r = (0.46 / Math.sqrt(crop.each)) * (0.34 + 0.066 * size)
  const leaves = crop.each > 4 ? [20, 200] : [0, 72, 144, 216, 288]
  return places(crop, q).map(([x, z], i) => (
    <g key={i} transform={`translate(${x * 0.9} ${z * 0.9}) rotate(${i * 47})`} stroke={INK} strokeWidth={crop.each > 4 ? 0.012 : 0.02}>
      {leaves.map((a) => <ellipse key={a} cx={r * 0.5} rx={r * 0.52} ry={r * 0.34} fill={crop.leaf} transform={`rotate(${a})`} />)}
      {ripe && <circle r={r * 0.42} fill={crop.fruit ?? '#e9f7b4'} />}
    </g>
  ))
})
/** What doesn't change while one gardens: the lot, the house, the shed, and what is built around them. */
const Yard = memo(function Yard() {
  const { lot, shed, solids, fences, trees, street, spruces, shrubs, junipers, sidewalk } = HOME.SITE
  return (
    <g stroke={INK} strokeWidth={0.14} strokeLinejoin="round">
      {lot && <polygon points={lines(lot)} fill="#b4d965" strokeDasharray="1 .6" />}
      <polyline points={lines(sidewalk ?? [])} fill="none" stroke="#ead7c8" strokeWidth={4} />
      {solids.filter(([kind]) => kind === 'slab' || kind === 'step').map(([, q], i) => <polygon key={i} points={lines(q)} fill="#ddd2c0" strokeWidth={0.06} />)}
      <polygon points={lines(HOME.SITE.house ?? [])} fill="#f3eee2" strokeWidth={0.3} />
      <polygon points={lines(shed)} fill="#f3eee2" strokeWidth={0.2} />
      <g fill={INK} stroke="none" fontSize={2} fontWeight={700} textAnchor="middle"><text x={20} y={16}>HOUSE</text><text x={(shed[0][0] + shed[2][0]) / 2} y={(shed[0][1] + shed[2][1]) / 2 + 0.5} fontSize={1.4}>SHED</text></g>
      {fences.map((q, i) => <polyline key={i} points={lines(q)} fill="none" stroke="#8d6a45" strokeWidth={0.45} />)}
      {[...trees, ...street, ...spruces, ...junipers, ...shrubs].map(([x, z, r], i) => <circle key={i} cx={x} cy={z} r={r} fill="#6fa545" strokeWidth={0.1} fillOpacity={r > 5 ? 0.55 : 1} />)}
    </g>
  )
})

/** What is low lies under what is tall, seen from above; but a big leaf must not hide all of it, so what is small goes on top. */
const tallest = <P extends { c: string }>(all: P[]) => [...all].sort((a, b) => (cropOf(a.c)?.each ?? 0) - (cropOf(b.c)?.each ?? 0))
const Soil = memo(function Soil({ bed, mark, moving }: { bed: Board; mark?: Set<number>; moving?: boolean }) {
  const { plan } = useGarden()
  const sown = useStory().garden
  const [now, setNow] = useState(clock)
  useEffect(() => { const t = setInterval(() => setNow(clock()), 1000); return () => clearInterval(t) }, [])
  const [cols, rows] = squaresOf(bed.w, bed.d)
  const [sx, sz] = [(bed.w - 0.26) / cols, (bed.d - 0.26) / rows]
  return (
    <g transform={`translate(${bed.x} ${bed.z}) rotate(${bed.turn})`} opacity={moving ? 0.35 : 1}>
      <rect x={-bed.w / 2 + 0.12} y={-bed.d / 2 + 0.16} width={bed.w} height={bed.d} fill="#6f9a3a" />
      <rect x={-bed.w / 2} y={-bed.d / 2} width={bed.w} height={bed.d} fill={WOOD} stroke={INK} strokeWidth={0.07} />
      {Array.from({ length: cols * rows }, (_, i) => {
        const [x, z] = middleOf(bed.w, bed.d, i)
        const grows = (sown[bed.key]?.[i] ?? []).map((s) => ({ ...s, p: grown(s, now) }))
        // what is meant to go where something grows already is not worth drawing
        const meant = (plan[bed.key]?.[i] ?? []).filter((m) => !grows.some((s) => s.c === m.c && (s.q & m.q) === m.q))
        const dry = grows.some((s) => s.p < 1 && s.wet <= now)
        const ripe = grows.some((s) => s.p >= 1)
        const left = nextRipe(grows, now)
        return (
          <g key={i} transform={`translate(${x} ${z})`}>
            <rect x={-sx / 2 + 0.02} y={-sz / 2 + 0.02} width={sx - 0.04} height={sz - 0.04} fill={grows.length && !dry ? WET : SOIL} stroke={mark?.has(i) ? '#fff3a0' : ripe ? '#ffd23f' : '#e8dcc0'} strokeWidth={mark?.has(i) || ripe ? 0.09 : 0.035} />
            {meant.length > 0 && <g opacity={0.62}>{tallest(meant).map((m) => <Plants key={m.c} letter={m.c} q={m.q} size={10} ripe />)}</g>}
            {tallest(grows).map((s) => <Plants key={s.c} letter={s.c} q={s.q} size={Math.min(10, Math.floor(s.p * 10))} ripe={s.p >= 1} />)}
            {!grows.length && meant.length > 0 && <rect x={-0.4} y={-0.4} width={0.8} height={0.8} fill="none" stroke="#fff" strokeWidth={0.035} strokeDasharray=".1 .08" />}
            {dry && <path d="M.32 -.44C.4 -.33 .42 -.3 .42 -.26A.1 .1 0 0 1 .22 -.26C.22 -.3 .24 -.33 .32 -.44Z" fill="#5fc3ee" stroke={INK} strokeWidth={0.02} />}
            {left !== null && !ripe && !moving && <text y={0.42} textAnchor="middle" fontSize={0.23} fontWeight={800} fill="#fff8ea" stroke={INK} strokeWidth={0.07} paintOrder="stroke" style={{ fontVariantNumeric: 'tabular-nums' }} transform={`rotate(${-bed.turn})`}>{countdown(left)}</text>}
          </g>
        )
      })}
    </g>
  )
})

/** A crop's year in a strip: on the windowsill, in the ground, and when there is something to eat. */
function Year({ crop, last }: { crop: Crop; last: Date }) {
  const s = seasons(crop, last)
  const at = (d: Date) => ((d.getTime() - Date.UTC(last.getUTCFullYear(), 0, 1)) / 86_400_000 / 365) * 130
  return (
    <svg viewBox="0 0 130 14" role="img" aria-label={`${s.inside ? `start inside ${day(s.inside)}, ` : ''}${s.sown ? 'sow' : 'plant out'} ${day(s.out)}, pick from ${day(s.harvest)}`}>
      {Array.from({ length: 13 }, (_, i) => <line key={i} x1={(i * 130) / 12} x2={(i * 130) / 12} y2={14} stroke="currentColor" strokeOpacity={0.2} />)}
      {s.inside && <rect x={at(s.inside)} y={4} width={at(s.out) - at(s.inside)} height={6} fill="#5fc3ee" />}
      <rect x={at(s.out)} y={4} width={at(s.harvest) - at(s.out)} height={6} fill="#6fae4c" />
      <rect x={at(s.harvest)} y={2} width={14} height={10} fill={crop.fruit ?? '#ffd23f'} stroke={INK} />
    </svg>
  )
}

export function Bed() {
  const { bed: from } = useHud()
  const { seed, plan, laid } = useGarden()
  const { garden: sown, basket } = useStory()
  const { cash } = usePurse()
  const [planning, setPlanning] = useStored('house:planning', true)
  const [path, setPath] = useStored('house:path', 3)
  // whoever is here for leaves finds them in their hand, and nothing to plan first
  useEffect(() => {
    if (!wants(story(), 'grow:sown')) return
    setPlanning(false)
    if (!cropOf(garden().seed)?.herb) tend({ seed: 'l' })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [frost, setFrost] = useStored('house:frost', sameSeason())
  const [tool, setTool] = useState<Tool>('seed')
  const [brush, setBrush] = useState<Brush>('whole')
  const [said, setSaid] = useState('')
  const [held, setHeld] = useState<Held | null>(null)
  const [tip, setTip] = useState('')
  const [marked, setMarked] = useState<string | null>(null)
  const [undo, setUndo] = useState<(typeof plan)[]>([])
  const svg = useRef<SVGSVGElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const gardener = playing()?.garden
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the beds change with what is laid
  const beds = useMemo(() => (from && gardener ? gardener.beds(from) : []), [from, gardener, laid])
  const [view, setView] = useState(() => {
    const me = beds.find((b) => b.key === from) ?? { x: 0, z: 0 }
    const near = beds.filter((b) => Math.hypot(b.x - me.x, b.z - me.z) < 26)
    const [xs, zs] = [near.flatMap((b) => [b.x - b.w / 2, b.x + b.w / 2]), near.flatMap((b) => [b.z - b.d / 2, b.z + b.d / 2])]
    return near.length ? { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, wide: Math.max(20, Math.max(...xs) - Math.min(...xs) + 7) } : { x: me.x, z: me.z, wide: 26 }
  })
  const stroke = useRef<{ what: 'paint' | 'pan' | 'move'; last: Point; did: string | null; grip?: Point; bed?: Board } | null>(null)
  useEffect(() => first.current?.focus(), [])
  // turning a bed around before it is put down
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === 'KeyR') setTool((t) => (typeof t === 'object' ? { w: t.d, d: t.w } : t))
      if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) back()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const last = new Date(`${frost}T00:00:00Z`)
  /** What is to be in every bed: what grows, and where nothing does, what is meant to. */
  const wanted = useMemo(() => beds.map((b) => ({ ...b, crops: Object.fromEntries(Object.entries(together(plan[b.key], sown[b.key])).map(([i, all]) => [i, all.map((p) => p.c)])) as Record<number, string[]> })), [beds, plan, sown])
  const north = gardener?.north() ?? 0
  const advice = useMemo(() => advise(wanted, north), [wanted, north])
  if (!from || !gardener) return null
  const crop = cropOf(seed) ?? CROPS[0]
  const count = new Map<string, number>()
  for (const b of beds) for (const p of Object.values(together(plan[b.key], sown[b.key])).flat()) count.set(p.c, (count.get(p.c) ?? 0) + countOf(cropOf(p.c) ?? CROPS[0], p.q))
  const now = clock()
  const squares = beds.flatMap((b) => Object.entries(sown[b.key] ?? {}).map(([i, all]) => ({ key: b.key, i: +i, ripe: all.some((s) => grown(s, now) >= 1), dry: all.some((s) => grown(s, now) < 1 && s.wet <= now) })))
  const [ripe, dry] = [squares.filter((q) => q.ripe), squares.filter((q) => q.dry)]
  const bare = beds.flatMap((b) => Object.entries(plan[b.key] ?? {}).filter(([i, all]) => all.some((m) => !(sown[b.key]?.[+i] ?? []).some((s) => s.c === m.c))).map(([i]) => ({ key: b.key, i: +i })))
  const mark = advice.find((a) => a.say === marked)

  function back() {
    const was = undo.at(-1)
    if (!was) return
    tend({ plan: was })
    setUndo(undo.slice(0, -1))
  }
  const at = (e: { clientX: number; clientY: number }): Point => {
    const m = svg.current!.getScreenCTM()!.inverse()
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m)
    return [p.x, p.y]
  }
  const under = ([x, z]: Point) => {
    for (const b of beds) {
      const [u, v] = turned(0, 0, -b.turn, [x - b.x, z - b.z])
      if (Math.abs(u) <= b.w / 2 && Math.abs(v) <= b.d / 2) {
        const i = squareAt(b.w, b.d, u, v)
        const [mu, mv] = i === null ? [0, 0] : middleOf(b.w, b.d, i)
        return { b, i, u: u - mu, v: v - mv }
      }
    }
    return null
  }
  /** One square under the brush. A stroke does one thing: whoever starts to water doesn't pick on the way. */
  const touch = (p: Point) => {
    const hit = under(p)
    if (!hit || hit.i === null) return
    const { b, i } = hit
    const q = tool === 'trowel' ? covers(brush, hit.u, hit.v) : covers(brush, hit.u, hit.v, crop)
    if (planning) {
      const was = garden().plan[b.key]?.[i] ?? []
      const next = tool === 'trowel' ? clear(was, q) : tuck(was, { c: crop.letter, q })
      if (JSON.stringify(was) !== JSON.stringify(next)) mean(b.key, i, next)
      return
    }
    const s = stroke.current!
    const did = gardener.work(b.key, i, q, tool === 'trowel' ? 'pull' : null, s.did)
    if (did) s.did = did.what
    if (did?.say) setSaid(did.say)
  }
  const hold = (plot: Plot, key?: string) => {
    const snapped = snapBed(plot, beds.filter((b) => b.key !== key).map(boxOf), path)
    setHeld({ key, plot: snapped, good: !snapped.over && gardener.free(snapped) })
  }
  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = at(e)
    const hit = under(p)
    if (typeof tool === 'object' && !e.button) {
      if (!held?.good) return setSaid(held?.plot.over ? 'There is a bed there already' : 'A bed goes on your own ground, clear of the house')
      if (!gardener.put(held.plot)) return setSaid(`A bed costs $${BED}`)
      return setSaid(held.plot.tight ? 'It stands, but the path beside it is narrow' : 'There it stands')
    }
    if (e.button || !hit || (tool === 'hand' && !hit.b.loose)) {
      if (tool === 'hand' && hit && !e.button) setSaid('That one belongs to the house. New beds can be moved')
      return void (stroke.current = { what: 'pan', last: [e.clientX, e.clientY], did: null })
    }
    if (tool === 'hand') return void (stroke.current = { what: 'move', last: p, did: null, grip: [p[0] - hit.b.x, p[1] - hit.b.z], bed: hit.b })
    if (planning) setUndo([...undo.slice(-40), plan])
    stroke.current = { what: 'paint', last: p, did: null }
    touch(p)
  }
  const move = (e: React.PointerEvent) => {
    const s = stroke.current
    const p = at(e)
    if (!s) {
      if (typeof tool === 'object') return hold({ x: p[0], z: p[1], ...tool })
      const hit = under(p)
      const [grows, meant] = hit && hit.i !== null ? [sown[hit.b.key]?.[hit.i] ?? [], plan[hit.b.key]?.[hit.i] ?? []] : [[], []]
      const name = (p: { c: string; q: number }) => { const c = cropOf(p.c)!; const n = countOf(c, p.q); return `${n} ${c.name.toLowerCase()}${n > 1 ? ' plants' : ''}` }
      const text = [...grows.map((s) => { const p = grown(s, now); return `${name(s)}, ${p >= 1 ? 'ripe' : `ripe in ${countdown(ripeIn(s, now))}${s.wet > now ? '' : ', thirsty'}`}` }), ...meant.filter((m) => !grows.some((s) => s.c === m.c)).map((m) => `${name(m)}, planned`)].join('  +  ')
      return setTip(!hit ? '' : text || `Raised bed, ${hit.b.w.toFixed(0)} × ${hit.b.d.toFixed(0)} feet`)
    }
    if (s.what === 'pan') {
      const k = view.wide / svg.current!.clientWidth
      const [dx, dz] = [(e.clientX - s.last[0]) * k, (e.clientY - s.last[1]) * k]
      s.last = [e.clientX, e.clientY]
      return setView((v) => ({ ...v, x: v.x - dx, z: v.z - dz }))
    }
    if (s.what === 'move') { const b = boxOf(s.bed!); return hold({ ...b, x: p[0] - s.grip![0], z: p[1] - s.grip![1] }, s.bed!.key) }
    // a quick hand skips no square
    const far = Math.hypot(p[0] - s.last[0], p[1] - s.last[1])
    for (let k = 0.3; k < far; k += 0.3) touch([s.last[0] + ((p[0] - s.last[0]) * k) / far, s.last[1] + ((p[1] - s.last[1]) * k) / far])
    touch(p)
    s.last = p
  }
  const up = () => {
    const s = stroke.current
    stroke.current = null
    if (s?.what !== 'move') return
    if (held?.good) {
      const b = s.bed!
      gardener.put({ ...held.plot, w: b.w, d: b.d }, b.key)
      setSaid(held.plot.tight ? 'The path beside it is narrow now' : '')
    } else if (held) setSaid('It doesn’t fit there')
    setHeld(null)
  }
  const zoom = (by: number, p?: Point) => setView((v) => {
    const wide = Math.max(8, Math.min(180, v.wide * by))
    const k = wide / v.wide
    return p ? { wide, x: p[0] + (v.x - p[0]) * k, z: p[1] + (v.z - p[1]) * k } : { ...v, wide }
  })
  /** What a whole row of squares needs, all at once. */
  const all = (list: { key: string; i: number }[], what: string) => { const n = list.filter(({ key, i }) => gardener.work(key, i, WHOLE, null, what)).length; setSaid(`${n} square${n === 1 ? '' : 's'}: ${{ sow: 'sown', water: 'watered', pick: 'picked' }[what]}`) }
  const pick = (t: Tool) => { setTool(t); setHeld(null) }
  const [good, bad] = [friendsOf(crop.letter), foesOf(crop.letter)]
  const s = seasons(crop, last)
  const at_ = beds.find((b) => b.key === held?.key)
  return (
    <div className="pause plot" role="dialog" aria-label="Garden">
      <header className="bar">
        <Sticker of="bed" size={52} color="#8dfc5a" />
        <h1>Garden</h1>
        <div className="modes" role="group" aria-label="What a stroke does">
          <button aria-pressed={planning} onClick={() => setPlanning(true)}>Plan</button>
          <button aria-pressed={!planning} onClick={() => setPlanning(false)}>Grow</button>
        </div>
        <p role="status">{said || (planning ? 'Pick a crop and sweep over the squares. A plan costs nothing.' : 'Sweep over the squares: empty ones get sown, thirsty ones watered, ripe ones picked.')}</p>
        <span className="chip cash"><Sticker of="coin" size={26} color="#ffd16b" />${cash.toLocaleString('en-US')}</span>
        <button ref={first} className="primary" onClick={resume}>Done</button>
      </header>
      <section>
        <aside>
          <h2>Beds</h2>
          <div className="cuts">
            {SIZES.map(([w, d]) => <button key={`${w} ${d}`} aria-pressed={typeof tool === 'object' && tool.w * tool.d === w * d && Math.max(tool.w, tool.d) === Math.max(w, d)} onClick={() => pick(typeof tool === 'object' && Math.max(tool.w, tool.d) === Math.max(w, d) && tool.w * tool.d === w * d ? 'hand' : { w, d })}>{d} × {w} ft</button>)}
            <button aria-pressed={tool === 'hand'} onClick={() => pick('hand')}><Icon of="hand" size={22} />Move</button>
            <button disabled={typeof tool !== 'object'} onClick={() => typeof tool === 'object' && pick({ w: tool.d, d: tool.w })}><Icon of="turn" size={20} />Turn<kbd>R</kbd></button>
          </div>
          <label>Path between them <select value={path} onChange={(e) => setPath(+e.target.value)}>{[2, 2.5, 3, 4].map((n) => <option key={n} value={n}>{n} ft</option>)}</select></label>
          <h2>In the squares</h2>
          <div className="modes brush" role="group" aria-label="How much of a square">
            {BRUSHES.map(([b, name, shape]) => <button key={b} aria-pressed={brush === b} onClick={() => setBrush(b)}><svg viewBox="0 0 12 12" aria-hidden><rect width={12} height={12} rx={1.5} fill="none" stroke="currentColor" /><path d={shape} fill="currentColor" /></svg>{name}</button>)}
          </div>
          <div className="seeds">
            <button aria-pressed={tool === 'trowel'} onClick={() => pick('trowel')}><Icon of="trowel" size={20} />{planning ? 'Eraser' : 'Trowel'}<small>{planning ? '' : 'pulls out'}</small></button>
            {CROPS.map((c) => (
              <button key={c.letter} aria-pressed={tool === 'seed' && crop === c} onClick={() => { tend({ seed: c.letter }); pick('seed') }}><i className="dot" style={{ background: c.fruit ?? c.leaf }} />{c.name}<small>{c.each}</small></button>
            ))}
          </div>
        </aside>
        <div className="ground">
          <svg ref={svg} data-point viewBox={`${view.x - view.wide / 2} ${view.z - view.wide / 2} ${view.wide} ${view.wide}`} preserveAspectRatio="xMidYMid slice" style={{ cursor: tool === 'hand' ? 'grab' : 'crosshair' }}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { setTip(''); if (!stroke.current) setHeld(null) }} onContextMenu={(e) => e.preventDefault()} onWheel={(e) => zoom(Math.exp(e.deltaY * 0.0012), at(e))}>
            <defs>
              <pattern id="feet" width={1} height={1} patternUnits="userSpaceOnUse"><path d="M0 0H1M0 0V1" stroke="#4d7a2a" strokeOpacity={0.35} strokeWidth={0.03} /></pattern>
              <pattern id="yards" width={4} height={4} patternUnits="userSpaceOnUse"><path d="M0 0H4M0 0V4" stroke="#4d7a2a" strokeOpacity={0.5} strokeWidth={0.07} /></pattern>
            </defs>
            <Yard />
            {view.wide < 90 && <rect x={view.x - 200} y={view.z - 200} width={400} height={400} fill="url(#feet)" pointerEvents="none" />}
            <rect x={view.x - 200} y={view.z - 200} width={400} height={400} fill="url(#yards)" pointerEvents="none" />
            {beds.map((b) => <Soil key={b.key} bed={b} moving={held?.key === b.key} mark={mark && new Set(mark.at.filter((a) => a.key === b.key).map((a) => a.square))} />)}
            {held && (
              <g pointerEvents="none">
                {at_ && held.good ? <g opacity={0.85}><Soil bed={{ ...at_, x: held.plot.x, z: held.plot.z }} /></g> : null}
                <rect x={held.plot.x - held.plot.w / 2} y={held.plot.z - held.plot.d / 2} width={held.plot.w} height={held.plot.d} fill={held.good ? '#fff3a0' : '#e0452f'} fillOpacity={at_ && held.good ? 0 : 0.6} stroke={held.good ? (held.plot.tight ? '#e9764a' : '#fff') : '#e0452f'} strokeWidth={0.14} />
                {held.plot.gaps.map((g, i) => (
                  <g key={i}>
                    <line x1={g.from[0]} y1={g.from[1]} x2={g.to[0]} y2={g.to[1]} stroke={INK} strokeWidth={0.1} />
                    <text x={(g.from[0] + g.to[0]) / 2} y={(g.from[1] + g.to[1]) / 2 - 0.25} fontSize={Math.max(0.7, view.wide / 42)} fontWeight={700} textAnchor="middle" fill={INK} stroke="#fff" strokeWidth={0.22} paintOrder="stroke">{+g.feet.toFixed(1)} ft</text>
                  </g>
                ))}
              </g>
            )}
          </svg>
          {tip && <p className="tip">{tip}</p>}
          <svg viewBox="-20 -20 40 40" style={{ left: 'auto', bottom: 'auto', right: 12, top: 12, width: 58, height: 58, position: 'absolute' }} role="img" aria-label="North"><circle r={18} fill="#f3eee2" stroke={INK} strokeWidth={2} /><g transform={`rotate(${(north * 180) / Math.PI})`}><path d="M0 -14L5 2H-5Z" fill="#cf3a24" stroke={INK} /><text y={13} fontSize={11} fontWeight={700} textAnchor="middle" fill={INK}>N</text></g></svg>
          <div className="deeds">
            <button onClick={() => zoom(0.75)} aria-label="Closer">+</button><button onClick={() => zoom(1.33)} aria-label="Farther">−</button>
            {planning ? <button disabled={!undo.length} onClick={back}><Icon of="back" size={20} />Undo</button> : <>
              <button disabled={!bare.length} onClick={() => all(bare, 'sow')}><Icon of="bed" size={22} />Sow the plan{bare.length ? ` (${bare.length})` : ''}</button>
              <button disabled={!dry.length} onClick={() => all(dry, 'water')}><Icon of="water" size={22} />Water all{dry.length ? ` (${dry.length})` : ''}</button>
              <button disabled={!ripe.length} onClick={() => all(ripe, 'pick')}><Icon of="basket" size={22} />Pick all{ripe.length ? ` (${ripe.length})` : ''}</button>
            </>}
            {beds.filter((b) => b.loose && !Object.keys(sown[b.key] ?? {}).length).length > 0 && tool === 'hand' && beds.filter((b) => b.loose && !Object.keys(sown[b.key] ?? {}).length).map((b) => <button key={b.key} onClick={() => gardener.drop(b.key) && setSaid('Taken away')}>Take the {Math.min(b.w, b.d)} × {Math.max(b.w, b.d)} away</button>)}
          </div>
        </div>
        <aside>
          <h2><i className="dot" style={{ background: crop.fruit ?? crop.leaf }} /> {crop.name}</h2>
          <p>{crop.each} in a square, {+(12 / Math.sqrt(crop.each)).toFixed(0)} inches apart. {crop.high} ft high, {crop.days} days, ${worth(crop)} a square{basket[crop.letter] ? `, ${basket[crop.letter]} handful${basket[crop.letter] === 1 ? '' : 's'} in the kitchen` : ''}.{crop.herb && ' Leaves one can eat.'}</p>
          <p>{s.inside && `Start inside ${day(s.inside)}. `}{s.sown ? 'Sow' : 'Plant out'} {day(s.out)}, pick from {day(s.harvest)}.</p>
          {crop.tip && <p>{crop.tip}</p>}
          <p>{crop.each === 1 ? (crop.high >= 1.5 && crop.look !== 'head' ? 'Takes a whole square, but lettuce, radishes and other low crops grow at its feet: sow those by halves or quarters.' : 'Takes a whole square for itself.') : crop.each === 2 ? 'Half a square is enough for one.' : 'Shares a square: sow halves or quarters.'}</p>
          {good.length > 0 && <p>Likes {good.map((c) => c.name.toLowerCase()).join(', ')}.</p>}
          {bad.length > 0 && <p>Keep it away from {bad.map((c) => c.name.toLowerCase()).join(', ')}.</p>}
          <h2>Worth a thought</h2>
          <ul className="advice">
            {advice.map((a) => <li key={a.say}><button className={a.good ? 'good' : ''} aria-pressed={marked === a.say} onClick={() => setMarked(marked === a.say ? null : a.say)}>{a.say}</button></li>)}
          </ul>
          {!advice.length && <p>{count.size ? 'Nothing gets in the way of anything.' : 'Plan something, and it gets looked over here.'}</p>}
          <h2>The whole garden</h2>
          <label>Last frost of spring <input type="date" value={frost} onChange={(e) => e.target.value && setFrost(e.target.value)} /></label>
          <table><tbody>
            {CROPS.filter((c) => count.has(c.letter)).map((c) => <tr key={c.letter}><td>{c.name}</td><td>{count.get(c.letter)!}</td><td><Year crop={c} last={last} /></td></tr>)}
          </tbody></table>
          {count.size > 0 && <p><small>January to December. Blue: inside. Green: in the ground. Then it is ripe.</small></p>}
        </aside>
      </section>
    </div>
  )
}
