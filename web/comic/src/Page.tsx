import type { CSSProperties, ReactNode } from 'react'
import { type Corners, type Gap, type Leaf, type Loud, type Panel, picture, type Spot, type Words } from './format'
import Film from './Film'
import { carve, chance } from './letters'

type Kind = 'w' | 't'
type Box = { x: number; y: number; w: number; h: number }
const KINDS: Kind[] = ['w', 't']
const n = (v: number) => +v.toFixed(2)
const pairs = (c: Corners) => Array.from({ length: c.length / 2 }, (_, i): Spot => [c[i * 2]!, c[i * 2 + 1]!])
function around(c: Corners): Box { const p = pairs(c); const [xs, ys] = [p.map((q) => q[0]), p.map((q) => q[1])]; const [x, y] = [Math.min(...xs), Math.min(...ys)]; return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y } }
const polygon = (points: Spot[], { x, y, w, h }: Box) => `polygon(${points.map(([a, b]) => `${n(((a - x) / w) * 100)}% ${n(((b - y) / h) * 100)}%`).join(',')})`
const corners = (l: Leaf, k: Kind, p: Panel) => (k === 'w' ? l.wide : l.tall)[p.on]!
/** Where the whole picture lies, of which the panel shows a part. */
function laid(p: Panel, b: Box, k: Kind): Box {
  const [grow, [fx, fy]] = [(k === 't' ? p.tallGrow : undefined) ?? p.grow ?? 1, (k === 't' ? p.tallFocus : undefined) ?? p.focus ?? [50, 50]]
  const s = Math.max(b.w / p.size[0], b.h / p.size[1]) * grow
  const [w, h] = [p.size[0] * s, p.size[1] * s]
  return { x: b.x - (w - b.w) * (fx / 100), y: b.y - (h - b.h) * (fy / 100), w, h }
}
/** The same thing in two places: one on a large screen, one on a phone. The CSS in comic.css picks. */
const spots = (f: (k: Kind) => Record<string, string | number>) => Object.fromEntries(KINDS.flatMap((k) => Object.entries(f(k)).map(([name, v]) => [`--${k}${name}`, v]))) as CSSProperties
const put = (b: Box) => ({ x: n(b.x), y: n(b.y), w: n(b.w), h: n(b.h) })

/** Ink along the edge of a panel, by hand: never as thick at both ends, and it goes on a little beyond the corner. */
function edge(c: Corners, seed: number, k: Kind) {
  const [p, much] = [pairs(c), k === 'w' ? 1 : 0.95]
  return p.map(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length]!
    const long = Math.hypot(bx - ax, by - ay) || 1
    const [tx, ty] = [(bx - ax) / long, (by - ay) / long]
    const [a, b, over] = [0.32 + chance(seed + i * 5) * 0.34, 0.32 + chance(seed + i * 5 + 2) * 0.34, 0.25 + chance(seed + i * 3) * 0.5].map((v) => v * much) as [number, number, number]
    const q: Spot[] = [[ax - tx * over - ty * a, ay - ty * over + tx * a], [bx + tx * over - ty * b, by + ty * over + tx * b], [bx + tx * over + ty * b, by + ty * over - tx * b], [ax - tx * over + ty * a, ay - ty * over - tx * a]]
    return `M${q.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`
  }).join('')
}
/** Lines that run towards something, from the edge of the panel. */
function rush({ at, from }: NonNullable<Panel['lines']>, b: Box, seed: number) {
  const [cx, cy, r] = [b.x + (b.w * at[0]) / 100, b.y + (b.h * at[1]) / 100, (from / 100) * Math.max(b.w, b.h)]
  return Array.from({ length: 54 }, (_, i) => {
    const a = ((i + chance(seed + i) * 0.8) / 54) * Math.PI * 2
    const [near, thin] = [r * (1 + chance(seed + i * 2) * 0.5), 0.006 + chance(seed + i * 5) * 0.014]
    const far = b.w + b.h
    return `M${n(cx + Math.cos(a) * near)} ${n(cy + Math.sin(a) * near)}L${n(cx + Math.cos(a - thin) * far)} ${n(cy + Math.sin(a - thin) * far)}L${n(cx + Math.cos(a + thin) * far)} ${n(cy + Math.sin(a + thin) * far)}Z`
  }).join('')
}
/** Drawn letters: ink around them, a block of it behind, and the color printed a little beside where it belongs. */
function Drawn({ text, high, x, y, turn = 0, grow = 1, color, light = '#fff', gone }: { text: string; high: number; x: number; y: number; turn?: number; grow?: number; color: string; light?: string; gone?: boolean }) {
  const { letters } = carve(text, grow)
  const d = letters.map((l) => l.path).join('')
  if (gone) return <path d={d} transform={`translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${high})`} fill="none" stroke={color} strokeWidth="0.075" strokeDasharray="0.2 0.12" strokeLinejoin="round" />
  return (
    <g transform={`translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${high})`} strokeLinejoin="round" fillRule="evenodd">
      <path d={d} transform="translate(0.07 0.08)" fill="#120d20" stroke="#120d20" strokeWidth="0.2" />
      <path d={d} fill={light} stroke="#120d20" strokeWidth="0.19" />
      <path d={d} fill={light} />
      <path d={d} transform="translate(0.022 0.026)" fill={color} />
    </g>
  )
}
/** Thirty-one stays on one line. */
const whole = (t: string) => t.replaceAll('-', '\u2060-\u2060')
const stressed = (text: string) => text.split('*').map((t, i) => (i % 2 ? <b key={i}>{whole(t)}</b> : whole(t)))
/** On a postcard: a small lamp that is on. */
const Stamp = () => <svg aria-hidden viewBox="0 0 20 24" className="comic-stamp"><path d="M1 1H19V23H1Z" fill="#ffc233" strokeDasharray="1.6 1.3" /><path d="M10 11V20M7 20H13M7 10.5L6 5.5H14L13 10.5Z" fill="#fffdf4" /></svg>
/** What is told, in a box, and what somebody says, in a balloon: its tail runs to their mouth. */
function Say({ w, p, l, seed }: { w: Words; p: Panel; l: Leaf; seed: number }) {
  const at = (k: Kind) => { const b = around(corners(l, k, p)); const [x, y] = (k === 't' ? w.tall : undefined) ?? w.at; return { x: b.x + (b.w * x) / 100, y: b.y + (b.h * y) / 100 } }
  const style = spots((k) => { const c = at(k); return { x: n(c.x), y: n(c.y), m: (k === 't' ? w.tallWide : undefined) ?? (k === 't' ? Math.min(90, (w.wide ?? 40) * 1.55) : w.wide ?? 40) } })
  const j = (i: number, much: number) => (chance(seed * 13 + i) - 0.5) * much
  if (!w.who) return (
    <p className={`comic-told${w.voice === 'card' ? ' comic-card' : ''}`} style={style}>
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none"><path d={`M${n(1 + j(1, 2))} ${n(3 + j(2, 6))}L${n(99 + j(3, 2))} ${n(2 + j(4, 6))}L${n(99 + j(5, 2))} ${n(97 + j(6, 6))}L${n(1 + j(7, 2))} ${n(98 + j(8, 6))}Z`} /></svg>
      <span>{w.voice === 'card' && <Stamp />}{stressed(w.text)}</span>
    </p>
  )
  const round = Array.from({ length: 22 }, (_, i): Spot => { const a = (i / 22) * Math.PI * 2; const [c, s] = [Math.cos(a), Math.sin(a)]; const r = 48.5 + j(i, 2.6); return [50 + Math.sign(c) * Math.abs(c) ** 0.62 * r, 50 + Math.sign(s) * Math.abs(s) ** 0.62 * r] })
  const mid = (a: Spot, b: Spot) => `${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2)}`
  const flat = [[1, 2], [99, 0.5], [99.6, 98], [0.4, 99.4]].map(([x, y], i) => `${n(x! + j(i, 1.2))} ${n(y! + j(i + 4, 3))}`)
  const body = w.voice === 'square' ? `M${flat.join('L')}Z` : `M${mid(round[21]!, round[0]!)}${round.map((q, i) => `Q${n(q[0])} ${n(q[1])} ${mid(q, round[(i + 1) % 22]!)}`).join('')}Z`
  const tail = (k: Kind) => {
    const [c, o] = [at(k), laid(p, around(corners(l, k, p)), k)]
    const [x, y] = [o.x + (o.w * w.to![0]) / 100 - c.x, o.y + (o.h * w.to![1]) / 100 - c.y]
    const long = Math.hypot(x, y) || 1
    const [nx, ny, half, reach] = [-y / long, x / long, k === 'w' ? 1.7 : 2.4, Math.max(0.5, (long - (k === 'w' ? 2.6 : 4)) / long)]
    const [ex, ey, bend] = [x * reach, y * reach, long * 0.07 * (chance(seed) > 0.5 ? 1 : -1)]
    return `M${n(nx * half)} ${n(ny * half)}Q${n(x * 0.5 + nx * (half * 0.6 + bend))} ${n(y * 0.5 + ny * (half * 0.6 + bend))} ${n(ex)} ${n(ey)}Q${n(x * 0.5 + nx * (bend - half * 0.6))} ${n(y * 0.5 + ny * (bend - half * 0.6))} ${n(-nx * half)} ${n(-ny * half)}Z`
  }
  const tails = w.to && KINDS.map((k) => ({ k, d: tail(k) }))
  return (
    <p className={`comic-said${w.voice ? ` comic-${w.voice}` : ''}`} style={style}>
      {tails?.map(({ k, d }) => <svg key={k} aria-hidden viewBox="0 0 1 1" className={`comic-tail comic-only-${k}`}><path d={d} fill="#fff" stroke="#120d20" strokeWidth={k === 'w' ? 0.9 : 1.1} strokeLinejoin="round" /></svg>)}
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none"><path d={body} /></svg>
      {/* so that there is no line between the two */}
      {tails?.map(({ k, d }) => <svg key={k} aria-hidden viewBox="0 0 1 1" className={`comic-tail comic-only-${k}`}><path d={d} fill="#fff" /></svg>)}
      <span><span className="comic-heard">{w.who}: </span>{stressed(w.text)}</span>
    </p>
  )
}
/** Whoever comes out of a panel: only what lies beyond its edge, since the rest is in the picture already. */
function Out({ p, l, pics }: { p: Panel; l: Leaf; pics: string }) {
  const style = spots((k) => {
    const c = pairs(corners(l, k, p))
    const o = laid(p, around(corners(l, k, p)), k)
    if (p.out === 'all') return { ...put(o), c: 'none' }
    const [a, b] = p.out === 'up' ? [c[0]!, c[1]!] : [c[3]!, c[2]!]
    const [into, away] = p.out === 'up' ? [0.7, -60] : [-0.7, 60]
    return { ...put(o), c: polygon([[a[0] + 0.3, a[1] + into], [a[0] - 5, a[1] + away], [b[0] + 5, b[1] + away], [b[0] - 0.3, b[1] + into]], o) }
  })
  return <img src={picture(pics, `${p.pic}-out`)} alt="" className="comic-lies" style={style} />
}
/** How high the cover is, if it is 100 wide: the same shape as a page. */
export const COVER = 125
/** What lies open: on a large screen two pages next to each other, on a phone one long one. first: it is there as soon as somebody comes. */
export default function Page({ leaf: l, first = false, still = false, poster = false, no, pics = '/film/' }: { leaf: Leaf; first?: boolean; /** Nothing in it moves. */ still?: boolean; /** One wide sheet that isn't out of a book: 160 by 90, and no spine. */ poster?: boolean; /** The number of its left page. */ no?: number; /** Where the pictures are. */ pics?: string }) {
  const sized = l.cover ? { w: [100, COVER], t: [100, COVER] } : { w: [poster ? 160 : 144, 90], t: [100, l.high] }
  const sheet = (k: Kind, draw: (k: Kind) => ReactNode, key: string) => <svg key={key + k} aria-hidden viewBox={`0 0 ${sized[k][0]} ${sized[k][1]}`} className={`comic-sheet comic-only-${k}`}>{draw(k)}</svg>
  const louds = (under: boolean) => (k: Kind) => l.panels.flatMap((p) => (p.loud ?? []).filter((o) => !!o.under === under).map((o: Loud) => { const b = around(corners(l, k, p)); const [x, y] = (k === 't' ? o.tall : undefined) ?? o.at; return <Drawn key={`${p.on} ${o.text} ${o.at}`} {...o} x={b.x + (b.w * x) / 100} y={b.y + (b.h * y) / 100} high={(k === 't' ? o.tallHigh : undefined) ?? o.high} /> }))
  return (
    <div className={`comic-page${l.cover ? ' comic-cover' : poster ? ' comic-poster' : ''}`} style={{ '--tall': l.cover ? COVER : l.high } as CSSProperties}>
      {no !== undefined && [no, no + 1].map((n) => <span key={n} aria-hidden className="comic-number">{n}</span>)}
      {l.panels.map((p, i) => {
        const [o, inside] = [{} as Record<Kind, Box>, {} as Record<Kind, string>]
        const style = spots((k) => { const c = corners(l, k, p); const b = around(c); o[k] = laid(p, b, k); inside[k] = polygon(pairs(c), b); return { ...put(b), c: inside[k] } })
        // the picture lies inside of its panel, in the same measure
        const pic = spots((k) => { const b = around(corners(l, k, p)); return put({ ...o[k], x: o[k].x - b.x, y: o[k].y - b.y }) })
        return (
          <div key={p.on} style={{ display: 'contents' }}>
            {p.pic ? <figure className="comic-lies comic-panel" style={{ ...style, background: p.tint }}><Film name={p.pic} still={p.pic} alt={p.seen} on={!!p.moves && !still} first={first} pics={pics} className="comic-lies" style={pic} /></figure> : <div className="comic-lies" role="img" aria-label={p.seen} style={style} />}
            {KINDS.map((k) => sheet(k, () => <>{p.lines && <><clipPath id={`${p.pic}-${k}`}><path d={`M${pairs(corners(l, k, p)).map((q) => q.join(' ')).join('L')}Z`} /></clipPath><path clipPath={`url(#${p.pic}-${k})`} d={rush(p.lines, around(corners(l, k, p)), i + 3)} fill={p.lines.color ?? '#120d20'} /></>}<path d={edge(corners(l, k, p), i * 17 + (p.pic ?? p.on).length, k)} fill="#120d20" /></>, p.on))}
          </div>
        )
      })}
      {l.cover && <Title cover={l.cover} />}
      {!l.cover && !poster && <i aria-hidden className="comic-spine" />}
      {KINDS.map((k) => sheet(k, louds(true), 'under'))}
      {l.panels.map((p) => p.out && <Out key={p.on} p={p} l={l} pics={pics} />)}
      {KINDS.map((k) => sheet(k, louds(false), 'over'))}
      {l.panels.flatMap((p, i) => p.words.map((w, j) => <Say key={`${p.on} ${j}`} w={w} p={p} l={l} seed={i * 5 + j + 1} />))}
      {l.cover && <Block cover={l.cover} />}
    </div>
  )
}
/** Blank paper, where pages would be that somebody doesn't have. */
export const Blank = ({ first, gap, say }: Gap & { first: number }) => (
  <div className="comic-page comic-blank" style={{ '--tall': 120 } as CSSProperties}><div><b>{gap > 1 ? `Pages ${first} to ${first + gap - 1}` : `Page ${first}`}</b><p>{say}</p></div><i aria-hidden className="comic-spine" /></div>
)
/** An issue as it stands on a shelf: its cover, or plain paper with its number, and its name if it is known. It is as wide as its place. */
export const Front = ({ leaf, no, name, pics }: { leaf?: Leaf; no: number; name?: string; pics?: string }) => (
  <div className="comic-stands">{leaf?.cover ? <Page leaf={leaf} first still pics={pics} /> : <div className="comic-page comic-cover comic-unknown"><b aria-label={`Number ${no}`}>{no}</b>{name && <span>{name}</span>}</div>}</div>
)
const Title = ({ cover: { title, ink } }: { cover: NonNullable<Leaf['cover']> }) => {
  let y = 13
  return (
    <svg aria-hidden viewBox={`0 0 100 ${COVER}`} className="comic-sheet">
      {title.map((line, i) => { const { wide } = carve(line, 1.12); const high = Math.min(27, 88 / wide); y += high / 2 + (i ? 3 : 0); const at = y; y += high / 2; return <Drawn key={line} text={line} high={high} x={49} y={at + 4} turn={-4} grow={1.12} color={ink} light="#fff6dc" /> })}
    </svg>
  )
}
const Block = ({ cover: { issue, price, tag, before } }: { cover: NonNullable<Leaf['cover']> }) => (
  <>
    <p className="comic-block"><b>{issue}</b><span>{price}</span></p>
    <p className="comic-tag">{tag}</p>
    {before && <p className="comic-before"><b>The story so far</b> {before}</p>}
  </>
)
