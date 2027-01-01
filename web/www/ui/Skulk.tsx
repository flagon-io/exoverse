'use client'

import { type CSSProperties, type ReactNode, useEffect, useState, useSyncExternalStore } from 'react'

/** Which of them somebody has seen, kept in their browser. There are as many as this, and each hides behind another edge of the page. Whoever has seen all of them knows better than the Registry. */
export const SKULKS = 5
const KEPT = 'skulks'
const NONE: number[] = []
let seen: number[] | undefined
const ears = new Set<() => void>()
function kept() {
  if (seen) return seen
  try { const all: unknown = JSON.parse(localStorage.getItem(KEPT) ?? '[]'); seen = Array.isArray(all) ? [...new Set(all.filter((n): n is number => Number.isInteger(n) && n > 0 && n <= SKULKS))] : [] } catch { seen = [] }
  return seen
}
function spot(n: number) {
  seen = [...kept(), n]
  try { localStorage.setItem(KEPT, JSON.stringify(seen)) } catch { /* then only for this visit */ }
  for (const f of ears) f()
  return seen.length
}
const use = () => useSyncExternalStore((f) => { ears.add(f); return () => ears.delete(f) }, kept, () => NONE)
/** What is only there once all of them have been seen, and what is only there before that. */
export const Found = ({ children }: { children: ReactNode }) => (use().length >= SKULKS ? children : null)
export const Unless = ({ children }: { children: ReactNode }) => (use().length >= SKULKS ? null : children)
const SAYS = ['You didn’t see anything.', 'I’m a plant.', 'There’s nobody here. Ask anybody.', 'You again.', 'This is a very small page.']

/** A Skulk that looks over an edge. It stands on the bottom of whatever it is put into, and ducks as soon as it is noticed. */
export default function Skulk({ n, className = '', style }: { n: number; className?: string; style?: CSSProperties }) {
  const all = use()
  const [up, setUp] = useState(false)
  const caught = all.includes(n)
  // it comes up when it believes that nobody is looking, and goes down again after a while
  useEffect(() => {
    if (caught) return
    const t = setTimeout(() => setUp(!up), up ? 5200 : 1600 + n * 700)
    return () => clearTimeout(t)
  }, [up, caught, n])
  const [says, setSays] = useState('')
  useEffect(() => { if (!says) return; const t = setTimeout(() => setSays(''), 3200); return () => clearTimeout(t) }, [says])
  return (
    <span className={`pointer-events-none absolute block ${className}`} style={style}>
      <span className="block overflow-hidden">
        <button type="button" tabIndex={-1} aria-hidden disabled={caught || !up} onClick={() => { setSays(SAYS[spot(n) - 1] ?? ''); setUp(false) }}
          className={`pointer-events-auto block w-full transition-transform duration-500 ease-snap motion-reduce:transition-none ${up && !caught ? 'translate-y-[12%]' : 'translate-y-[102%] duration-150'}`}>
          <img src="/film/kin-skulk-peek.webp" alt="" width={900} height={560} className="block w-full" />
        </button>
      </span>
      {says && <span role="status" className="enter absolute bottom-full left-1/2 mb-1 block w-max max-w-[240px] -translate-x-1/2 border-3 border-ink bg-pale px-3 py-1.5 font-hand text-[17px] leading-tight font-semibold text-ink">{says}</span>}
    </span>
  )
}
/** How many have been seen. It only shows once somebody has seen one. */
export function Tally() {
  const n = use().length
  if (!n) return null
  const box = 'loud fixed right-4 bottom-4 z-40 border-3 border-ink bg-gold px-4 py-2 text-[20px] text-ink shadow-block'
  if (n < SKULKS) return <p role="status" className={box}>Skulks nobody has seen: {n} of {SKULKS}</p>
  return <p role="status" className={box}><a href="#skulk" className="hover:underline">All five. They have changed their file</a></p>
}
