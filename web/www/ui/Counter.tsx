import type { CSSProperties, ReactNode } from 'react'
import { BRIDGE, type Drop, FLUIDS } from '@/lib/doors'
import Pipes, { type Foot } from './Pipes'
import { StillPipes } from './still'

/** One jar for each color, and no two alike. They all stand on y 96, and are 80 wide. */
const JARS: Record<Drop | 'black', { glass: string; /** From where to where its mouth goes, and how high up that is. */ mouth: [number, number, number]; /** How high it is filled. */ full: number }> = {
  red: { glass: 'M31 18V34C18 38 8 50 8 65C8 84 21 96 40 96S72 84 72 65C72 50 62 38 49 34V18Z', mouth: [28, 52, 18], full: 48 },
  orange: { glass: 'M31 18V30Q15 33 15 46V89Q15 96 22 96H58Q65 96 65 89V46Q65 33 49 30V18Z', mouth: [28, 52, 18], full: 42 },
  yellow: { glass: 'M21 26V34Q8 42 8 64Q8 88 24 96H56Q72 88 72 64Q72 42 59 34V26Z', mouth: [17, 63, 26], full: 48 },
  green: { glass: 'M31 18V42L9 86Q6 96 16 96H64Q74 96 71 86L49 42V18Z', mouth: [28, 52, 18], full: 53 },
  blue: { glass: 'M31 18V32H18Q10 32 10 40V88Q10 96 18 96H62Q70 96 70 88V40Q70 32 62 32H49V18Z', mouth: [28, 52, 18], full: 43 },
  purple: { glass: 'M32 18V28Q23 32 23 41Q23 49 30 53Q9 59 9 77Q9 96 28 96H52Q71 96 71 77Q71 59 50 53Q57 49 57 41Q57 32 48 28V18Z', mouth: [29, 51, 18], full: 40 },
  black: { glass: 'M23 26V34Q12 37 12 48V88Q12 96 20 96H60Q68 96 68 88V48Q68 37 57 34V26Z', mouth: [19, 61, 26], full: 0 },
}
const INK = 'var(--color-ink)'
const Jar = ({ of, on }: { of: Drop | 'black'; on: boolean }) => {
  const [{ glass, mouth: [a, b, top], full }, f] = [JARS[of], FLUIDS[of]]
  return (
    <svg viewBox="0 0 80 122" aria-hidden className="jar w-full overflow-visible" data-on={on || undefined} strokeLinejoin="round" strokeLinecap="round">
      <defs><clipPath id={`jar-${of}`}><path d={glass} /></clipPath></defs>
      <path d={glass} fill={of === 'black' ? f[0] : '#3d4474'} />
      <g clipPath={`url(#jar-${of})`}>
        {of === 'black' ? (
          // it is empty, and that goes on for a long way
          <g fill={f[4]}><path d="M12 40Q30 58 26 98H12Z" fill={f[1]} /><circle cx="33" cy="58" r="1.7" /><circle cx="52" cy="48" r="1.2" /><circle cx="47" cy="75" r="2.1" /><circle cx="28" cy="81" r="1.1" /><circle cx="59" cy="66" r="1.3" /></g>
        ) : (
          <g className="fill" style={{ transform: `translateY(${on ? 76 : full}px)` }}>
            <path d="M-60 0q15-5 30 0t30 0 30 0 30 0 30 0V110H-60z" fill={f[3]} className="slosh back" />
            <path d="M-60 5q15 5 30 0t30 0 30 0 30 0 30 0V110H-60z" fill={f[2]} className="slosh" />
            <path d="M80 6Q60 30 66 90H80Z" fill={f[1]} />
            <g fill={f[3]} className="bubbles"><circle cx="24" cy="36" r="3" /><circle cx="44" cy="27" r="2" /><circle cx="34" cy="20" r="1.5" /></g>
          </g>
        )}
      </g>
      <path d={glass} fill="none" stroke={INK} strokeWidth="4.5" />
      <path d={of === 'green' ? 'M31 50L18 79' : of === 'purple' ? 'M17 80Q16 68 25 63M30 44Q28 38 33 35' : of === 'orange' || of === 'blue' ? 'M20 45V77M20 84v2' : 'M16 70Q14 52 26 43'} fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="4" />
      {/* the rim, and the cork in it, which hops out when the tap is open: else nothing would come */}
      <g className="cork">{of === 'yellow'
        // whatever is in this one has to breathe
        ? <><path d="M20 24Q18 8 40 8T60 24Q66 30 61 31Q40 25 19 31Q14 30 20 24Z" fill="#f1e2c6" stroke={INK} strokeWidth="3.6" /><path d="M20 24Q40 18 60 24" fill="none" stroke="#c9543f" strokeWidth="3.4" /></>
        : <path d={`M${a + 4} ${top}l1.5-12h${b - a - 11}l1.5 12z`} fill="#c98f56" stroke={INK} strokeWidth="3.6" />}</g>
      <path d={`M${a} ${top}H${b}`} stroke={INK} strokeWidth="8.5" /><path d={`M${a + 1} ${top}H${b - 1}`} stroke="#cfd6ff" strokeWidth="3" />
      {of !== 'black' && <>
        <path d="M33 84h14v13l-3 13h-8l-3-13z" fill="#e8b23a" stroke={INK} strokeWidth="3.6" /><path d="M37 98v8" stroke="#ffe79a" strokeWidth="2.6" />
        <g className="turn" style={{ transform: `rotate(${on ? 90 : 0}deg)` }}><path d="M29 90h22" stroke={INK} strokeWidth="10" /><path d="M29 90h22" stroke="#ffd36b" strokeWidth="4.6" /></g>
        <circle cx="40" cy="90" r="3.6" fill="#b07a1c" stroke={INK} strokeWidth="2" />
      </>}
    </svg>
  )
}
const Chalk = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 80 122" aria-hidden className="jar w-full overflow-visible" data-on={on || undefined} strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="42" cy="97" rx="31" ry="3" fill="#eceef6" fillOpacity="0.45" /><circle cx="73" cy="95" r="2" fill="#eceef6" /><circle cx="9" cy="95.5" r="1.5" fill="#eceef6" />
    <g className="stub"><path d="M14 83L60 72Q68 74 69 82T64 92L20 96Q11 94 14 83Z" fill="#f7f7fb" stroke={INK} strokeWidth="4.2" /><path d="M18 91L64 87" stroke="#b9bed2" strokeWidth="4.5" /><path d="M60 72Q54 80 64 92" fill="none" stroke={INK} strokeWidth="2.6" /><path d="M24 84l22-5" stroke="#fff" strokeWidth="3" /></g>
  </svg>
)
type Pick = 'chalk' | 'black'
const COLS = 8
/**
 * What the colors stand on: six jars with a tap, the pipes that run from there to the foot of the bridge (Pipes.tsx), and a front of slate.
 * Before them come the two that nobody can mix, and that one has first: a stub of that chalk, and a jar of nothing.
 */
export default function Counter({ on, found, foot, turn, find, children }: { on: Drop[]; found: Pick | null; foot: Foot | null; turn: (d: Drop) => void; find: (id: Pick) => void; children: ReactNode }) {
  return (
    <div className="counter relative z-2" style={{ '--cols': COLS } as CSSProperties}>
      <div className="plank" /><div className="gutter" />
      {foot ? <Pipes on={on} foot={foot} /> : <StillPipes on={on} />}
      <div role="group" aria-label="What goes in" className="row">
        <button type="button" aria-pressed={found === 'chalk'} aria-label="white" onClick={() => find('chalk')}><Chalk on={found === 'chalk'} /></button>
        <button type="button" aria-pressed={found === 'black'} aria-label="black" onClick={() => find('black')}><Jar of="black" on={found === 'black'} /></button>
        {BRIDGE.map((d) => <button key={d} type="button" aria-pressed={on.includes(d)} aria-label={d} onClick={() => turn(d)}><Jar of={d} on={on.includes(d)} /></button>)}
      </div>
      {children}
    </div>
  )
}
