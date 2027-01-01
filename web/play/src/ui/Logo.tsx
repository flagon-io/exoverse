/**
 * The name of the game. EX is cut from one slab, the O is a portal that somebody left open, and VERSE is what lies behind it: glass, and
 * something in it has been filled to the same line in all five letters. Every shape is our own, on a grid where a capital is a hundred high.
 */
type P = [number, number]
const SLANT = -0.14
const lean = ([x, y]: P): P => [x + (100 - y) * -SLANT, y]
const n = (v: number) => v.toFixed(1)
const shape = (points: P[], x = 0) => `M${points.map((p) => { const [a, b] = lean([p[0] + x, p[1]]); return `${n(a)} ${n(b)}` }).join('L')}Z`

// broad stems, and a corner knocked off wherever a stroke ends
const E: P[] = [[0, 0], [56, 0], [48, 23], [27, 23], [27, 38], [49, 38], [49, 60], [27, 60], [27, 77], [56, 77], [56, 90], [46, 100], [0, 100]]
const X: P[] = [[0, 0], [30, 0], [41, 27], [52, 0], [82, 0], [58, 49], [82, 90], [77, 100], [53, 100], [41, 72], [29, 100], [0, 100], [24, 49]]
const V: P[] = [[0, 0], [28, 0], [41, 60], [54, 0], [82, 0], [56, 100], [36, 100], [27, 90]]
const R: P[] = [[0, 0], [54, 0], [67, 12], [67, 45], [56, 57], [70, 100], [42, 100], [31, 64], [27, 64], [27, 100], [0, 100]]
const R_: P[] = [[26, 21], [40, 21], [40, 43], [26, 43]]
const S: P[] = [[12, 0], [62, 0], [54, 23], [27, 23], [27, 38], [50, 38], [62, 50], [62, 87], [49, 100], [0, 100], [8, 77], [35, 77], [35, 61], [12, 61], [0, 49], [0, 12]]
// the portal stands between two letters that leave it room, halfway up, where they lean by 7
const [EX, XX, OX, VX, E2, RX_, SX, E3] = [0, 63, 192, 230, 318, 381, 456, 524]
const SLAB = [shape(E, EX), shape(X, XX)].join('')
const GLASS = [shape(V, VX), shape(E, E2), shape(R, RX_) + shape(R_, RX_), shape(S, SX), shape(E, E3)].join('')

// ---------- the portal ----------
const [RX, RY] = [47, 66]
const at = (a: number, r: number): P => { const [x, y] = [Math.cos(a) * r * RX, Math.sin(a) * r * RY]; return [OX + x - y * -SLANT, 50 + y] }
const round = (r: (a: number) => number) => `M${Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; return at(a, r(a)).map(n).join(' ') }).join('L')}Z`
/** An edge that never quite holds still. */
const wild = (k: number, by: number) => round((a) => k + by * (Math.sin(a * 5 + 0.6) * 0.55 + Math.sin(a * 8 + 2) * 0.35 + Math.sin(a * 13) * 0.2))
/** An arm of the swirl: broad at the rim and thin where it goes in. */
const arm = (turn: number, wide: number, from: number, to: number) => {
  const side = (s: number) => Array.from({ length: 25 }, (_, i) => { const k = i / 24; const r = from + (to - from) * k; return at(turn + Math.log(r / 0.3) * 1.75 + s * wide * Math.sin(Math.min(1, k * 1.25 + 0.04) * Math.PI) ** 0.7, r) })
  return `M${[...side(-0.5), ...side(0.5).reverse()].map((p) => p.map(n).join(' ')).join('L')}Z`
}
const ARMS = [0, 1, 2, 3].map((i) => arm(i * 1.571 + 0.5, 0.72, 0.1, 0.99)).join('')
const GLINTS = [0, 1, 2, 3].map((i) => arm(i * 1.571 + 0.98, 0.26, 0.13, 0.9)).join('')
/** What has come off the rim, and is on its way. */
const DROPS: [number, number, number][] = [[-2.45, 1.21, 4.6], [-2.2, 1.27, 2.4], [0.72, 1.2, 4.2], [0.95, 1.3, 2.2]]
/** The line in the glass: one liquid, whatever letter it is in. */
const FOAM = `M225 55Q242 45 259 54${Array.from({ length: 10 }, (_, i) => `T${294 + i * 35} ${53 + (i % 3)}`).join('')}`
const LEVEL = `${FOAM}V106H210V55Z`
const BUBBLES: [number, number, number][] = [[262, 72, 4], [270, 88, 2.6], [333, 71, 3.4], [350, 89, 3], [394, 74, 3.8], [398, 90, 2.4], [433, 84, 3.2], [503, 72, 4], [480, 90, 2.8], [540, 70, 3], [555, 89, 4]]

const DRAWN = (
  <svg viewBox="-16 -30 624 168" aria-hidden>
    <defs>
      <clipPath id="logo-glass"><path d={GLASS} clipRule="evenodd" /></clipPath>
      <clipPath id="logo-hole"><path d={wild(0.93, 0.03)} /></clipPath>
    </defs>
    {/* one block of ink behind all of it, which is what holds it together */}
    <g className="block" strokeLinejoin="round">
      {[8, 6, 4, 2, 0].map((d) => <g key={d} transform={`translate(${d} ${d * 1.25})`}><path d={SLAB + GLASS} /><path d={wild(1.06, 0.07)} /></g>)}
    </g>
    <path d={SLAB} className="slab" />
    <g>
      <path d={GLASS} className="glass" fillRule="evenodd" />
      <g clipPath="url(#logo-glass)">
        <path d={LEVEL} className="goo" />
        <path d={FOAM} className="foam" />
        {BUBBLES.map(([x, y, r]) => <circle key={x} cx={x + (100 - y) * -SLANT * 0.4} cy={y} r={r} className="bubble" />)}
      </g>
      <path d={GLASS} className="rim" fillRule="evenodd" />
    </g>
    <g>
      {DROPS.map(([a, r, s]) => <circle key={a} cx={at(a, r)[0]} cy={at(a, r)[1]} r={s} className="drop" />)}
      <path d={wild(1.06, 0.07)} className="lip" />
      <path d={wild(0.93, 0.03)} className="well" />
      <g clipPath="url(#logo-hole)">
        <path d={ARMS} className="arm" />
        <path d={GLINTS} className="glint" />
      </g>
      <path d={wild(0.15, 0.02)} className="far" />
    </g>
  </svg>
)

/** href: where it leads, if anywhere. */
export const Logo = ({ href }: { href?: string }) => (
  <h1 className="logo" aria-label="Exoverse">
    {href ? <a href={href} aria-label="Exoverse: to the website">{DRAWN}</a> : DRAWN}
  </h1>
)
