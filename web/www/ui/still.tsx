import type { CSSProperties } from 'react'
import { BRIDGE, type Drop, FLUIDS } from '@/lib/doors'
import type { Fluid } from './goo'

/**
 * What is drawn live needs its script first. Until that has come, and where it can't draw at all, these stand in the page itself: the same shapes at the
 * same place, holding still. The live one fades in over them (.live in globals.css), so that nothing pops in.
 */
const frac = (n: number) => n - Math.floor(n)
const hash = (n: number) => frac(Math.sin(n * 91.345) * 47453.5453)
const hash2 = (x: number, y: number) => {
  let [a, b, c] = [frac(x * 0.1031), frac(y * 0.103), frac(x * 0.0973)] as [number, number, number]
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  [a, b, c] = [a + d, b + d, c + d]
  return frac((a + b) * c)
}
const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`

/** The troughs of the bridge as in Bridge.tsx, piece by piece, for a picture this many times as wide as it is high. In hundredths of the picture. */
function troughs(wide: number, tall: boolean) {
  const [mx, my] = [wide * (tall ? 1.15 : 0.5), -0.06]
  const [rx, ry, part, from] = [mx - 0.012, tall ? 1.12 : 0.98, tall ? 0.42 : 1, tall ? 0.15 : 0.055]
  const k = Math.log((tall ? 0.02 : 0.3) / from)
  const point = (at: number, u: number) => {
    const [a, rho] = [Math.PI * (1 - at * part), 1 - u * from * Math.exp(k * at)]
    return `${((mx + rx * rho * Math.cos(a)) / wide * 100).toFixed(2)} ${((1 - my - ry * rho * Math.sin(a)) * 100).toFixed(2)}`
  }
  const along = (at: number) => (1 - Math.exp(-k * at)) / (k * from) * 3.1 * part * (rx + ry) / 2 / ry
  const piece = (b: number, a: number, z: number) => {
    const steps = Array.from({ length: Math.max(2, Math.ceil((z - a) * 60)) + 1 }, (_, i, ) => a + (z - a) * i / Math.max(2, Math.ceil((z - a) * 60)))
    return `M${steps.map((at) => point(at, b / 6)).join('L')}L${steps.reverse().map((at) => point(at, (b + 1) / 6)).join('L')}Z`
  }
  return BRIDGE.map((_, b) => {
    let [broken, begun, is] = ['', 0, false]
    for (let i = 0; i <= 500; i++) {
      const at = i / 500
      const hurt = 1 - Math.abs(at - (0.5 + 0.1 * Math.sin(b * 2.4))) / (0.15 + 0.05 * hash(b + 4))
      const there = i < 500 && hash2(Math.floor(along(at) * 1.35 + b * 0.37), b * 7 + 1) >= hurt * 1.25
      if (there && !is) begun = at
      if (!there && is) broken += piece(b, begun, at)
      is = there
    }
    return { broken, whole: piece(b, 0, 1) }
  })
}
const [WIDE, TALL] = [troughs(2.7, false), troughs(1.39, true)]

export const StillBridge = ({ of }: { of: Drop[] }) => (
  <>{[WIDE, TALL].map((all, n) => (
    <svg key={n} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className={`still absolute inset-0 size-full ${n ? 'min-[630px]:hidden' : 'max-[629px]:hidden'}`} stroke="var(--color-ink)" strokeWidth="1.5">
      {all.map(({ broken, whole }, b) => {
        const [deep, mid, warm] = FLUIDS[BRIDGE[b]!]
        const wet = of.includes(BRIDGE[b]!)
        return <path key={b} d={wet ? whole : broken} fill={wet ? warm : mix(deep, mid, 0.32)} vectorEffect="non-scaling-stroke" />
      })}
    </svg>
  ))}</>
)

/** A ring of goo around the middle, this many hundredths wide. */
const blob = (r: number, turn: number) => `M${Array.from({ length: 72 }, (_, i) => {
  const a = i / 36 * Math.PI
  const far = r * (1 + 0.045 * Math.sin(a * 3 + turn) + 0.035 * Math.sin(a * 5 - turn) + 0.022 * Math.sin(a * 9 + turn))
  return `${(50 + far * Math.cos(a)).toFixed(1)} ${(50 + far * Math.sin(a)).toFixed(1)}`
}).join('L')}Z`
export function StillDoor({ fluid, shut, open }: { fluid: Fluid; shut: boolean; open: number }) {
  const [r, hole] = [open * 100, shut ? '' : blob(open * 60, 2)]
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden className="still absolute inset-0 size-full overflow-visible" fillRule="evenodd">
      <path d={blob(r, 0) + hole} fill={fluid[3]} stroke="var(--color-ink)" strokeWidth="1" />
      <path d={blob(r * 0.9, 1) + hole} fill={fluid[2]} /><path d={blob(r * 0.78, 3) + hole} fill={fluid[1]} /><path d={blob(r * 0.67, 5) + hole} fill={fluid[0]} />
    </svg>
  )
}

/** The tubes under the jars, without their fittings: Pipes.tsx measures first, and this one leaves it to the browser. */
export const StillPipes = ({ on }: { on: Drop[] }) => (
  <>{BRIDGE.map((d, i) => <i key={d} aria-hidden className="tube" style={{ '--i': i, background: on.includes(d) ? FLUIDS[d][2] : '#2b3357' } as CSSProperties} />)}</>
)
