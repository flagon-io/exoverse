/** A house that is drawn as far as one's own is there: the lot, the walls, the roof, and in the end the light goes on. It is in the page itself, before any script, and stays the same picture until the street behind it stands. */
import type { CSSProperties } from 'react'

/** From where to where each line is drawn, as a share of all of it, and what it fills. */
const PARTS: { d: string; fill?: string; at: [number, number] }[] = [
  { d: 'M8 196 L64 178 H262 L312 196 L300 208 H22 Z', fill: 'var(--lawn)', at: [0, 0.16] },
  { d: 'M74 190 V104 H206 V190 Z', fill: '#fff3d6', at: [0.12, 0.38] },
  { d: 'M206 190 V122 H270 V190 Z', fill: '#f3dcae', at: [0.28, 0.5] },
  { d: 'M174 92 V32 H193 V92 Z', fill: '#c9542f', at: [0.44, 0.56] },
  { d: 'M60 108 L140 44 L220 108 Z', fill: '#e2623c', at: [0.48, 0.68] },
  { d: 'M196 126 L212 102 H266 L284 126 Z', fill: '#c9542f', at: [0.58, 0.74] },
  { d: 'M126 190 V142 H154 V190 Z', fill: '#2f8f8c', at: [0.68, 0.8] },
  { d: 'M216 190 V142 H260 V190 Z M216 158 H260 M216 174 H260', fill: '#fffdf4', at: [0.74, 0.88] },
  { d: 'M88 122 H114 V148 H88 Z M101 122 V148 M88 135 H114', fill: 'var(--lamp)', at: [0.82, 0.93] },
  { d: 'M166 122 H192 V148 H166 Z M179 122 V148 M166 135 H192', fill: 'var(--lamp)', at: [0.87, 0.97] },
]

export function HomeLoading({ share = 0, line = '' }: { share?: number; line?: string }) {
  return (
    <div className="rising">
      <svg viewBox="0 0 320 216" aria-hidden="true">
        {PARTS.map(({ d, fill, at: [from, to] }) => {
          const drawn = Math.min(1, Math.max(0, (share - from) / (to - from)))
          return <path key={d} d={d} pathLength={1} style={{ '--left': 1 - drawn, fill, fillOpacity: drawn === 1 ? 1 : 0 } as CSSProperties} />
        })}
        {/* where it is going to be, from the start */}
        <path className="plan" d="M74 190 V104 M60 108 L140 44 L220 108 M196 126 L212 102 H266 L284 126 M270 122 V190 M22 190 H300" />
      </svg>
      <div role="status">
        <b>Loading your house</b>
        <span>{line}</span>
      </div>
      <i role="progressbar" aria-label="Loading your house" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}><i style={{ scale: `${share} 1` }} /></i>
    </div>
  )
}
