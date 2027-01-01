/** What was held for somebody, and the paper for it. The paper has a back, and one day one thinks of looking at it: see rules/story/evening.ts. */
import { useState } from 'react'
import { FORM, kept, OVERLEAF, TUNE } from '@/rules/story/evening'
import { deed, useStory } from '@/state/story'

/** How far up a note stands, by how high it is, on five lines that are 7 apart. */
const STEPS = [196, 220, 246.9, 261.6, 293.7, 329.6, 349.2, 392, 440]
export const useKept = () => kept(useStory())
export function Kept() {
  const all = useKept()
  const [over, turn] = useState(false)
  return all.map((k) => (
    <li key={k.id} className={over && k.id === 'slip' ? 'kept over' : 'kept'}>
      <svg viewBox="0 0 58 58" aria-hidden>
        {k.id === 'slip'
          ? <><path fill="#fbf3dd" d="M8 10H50V48H8Z" /><path fill="none" stroke="#c9b48e" d="M22 10V48M36 10V48M8 23H50M8 36H50" /><path fill="none" stroke="#b8402f" strokeWidth={3} d="M14 33 44 23" /><path fill="none" stroke="#23202b" strokeWidth={2.5} strokeLinejoin="round" d="M8 10H50V48H8Z" /></>
          : <><path fill="#ff8a3d" stroke="#23202b" strokeWidth={2.5} strokeLinejoin="round" d="M22 8H36V28C37 34 50 34 50 41C50 48 40 49 34 47C31 50 26 50 24 47C20 49 15 46 17 42C13 40 14 34 18 33C21 31 22 30 22 26Z" /><path fill="#d5402f" d="M23.2 9.2H34.8V15H23.2Z" /><path fill="none" stroke="#f1e4c8" strokeWidth={3} d="M23.4 19H34.8M23.4 25H34.8" /></>}
      </svg>
      <div>
        <b>{k.name}</b>
        {over && k.id === 'slip' ? (
          <blockquote>
            <svg viewBox="0 0 200 58" role="img" aria-label="A line of music, nine notes long">
              <path d={[12, 19, 26, 33, 40].map((y) => `M2 ${y}H198`).join('')} />
              {TUNE.map((hz, i) => { const [x, y] = [18 + i * 20, 47 - STEPS.indexOf(hz) * 3.5]; return <g key={i}><ellipse cx={x} cy={y} rx={4.6} ry={3.4} transform={`rotate(-18 ${x} ${y})`} /><path d={y > 26 ? `M${x + 4.2} ${y}V${y - 20}` : `M${x - 4.2} ${y}V${y + 20}`} /></g> })}
            </svg>
            {OVERLEAF.map((l) => <p key={l}>{l}</p>)}
            <small>{FORM}</small>
          </blockquote>
        ) : <p>{k.say}</p>}
        {k.turn && <button onClick={() => { turn(!over); if (!over) deed({ do: 'home', what: 'back' }) }}>{over ? 'Turn it back' : 'Turn it over'}</button>}
      </div>
    </li>
  ))
}
