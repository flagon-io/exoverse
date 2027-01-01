'use client'

import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'

export type Sheet = { id: string; name: string; sheet: ReactNode; /** Whatever looks over its upper edge. */ over?: ReactNode }

/**
 * A drawer full of files, one standing behind the other. Whoever wants one flicks to it: those before it tip over, sink in, and come up again at the
 * very back, so that all of the tabs stick out at any time. All of them are as high as the highest, so nothing below ever moves. The looks of it are in
 * globals.css.
 */
const behind = (off: number) => `translateY(calc(${-off} * var(--lift))) scaleX(${1 - off * 0.012})`
const SUNK = 'translateY(105%) rotateX(-24deg)'
export default function Drawer({ label, all }: { label: ReactNode; all: Sheet[] }) {
  const n = all.length
  /** Which one is open, and how many files went by to get there: forward, or back if it is less than nothing. */
  const [{ at, by }, setAt] = useState({ at: 0, by: 0 })
  const step = (by: number) => setAt(({ at }) => ({ at: (at + by + n) % n, by }))
  const go = (to: number) => setAt((now) => (to === now.at ? now : { at: to, by: to - now.at }))
  const row = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    if (!by || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const from = (at - by + n) % n
    for (const [i, li] of [...row.current!.children].entries()) {
      const [was, is] = [(i - from + n) % n, (i - at + n) % n]
      const [went, came] = [by > 0 && was < by, by < 0 && is < -by]
      if (!went && !came) continue
      // the first one goes at once, and the others right after it, like pages under a thumb. Out of sight it changes from the front to the back
      li.animate(went ? [
        { transform: behind(was), zIndex: 20 - was, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' }, { transform: SUNK, zIndex: 20 - was, offset: 0.55 },
        { transform: 'translateY(60px)', zIndex: n - is, offset: 0.5501, easing: 'cubic-bezier(0.2, 0.9, 0.4, 1)' }, { transform: behind(is), zIndex: n - is },
      ] : [
        { transform: behind(was), zIndex: n - was, easing: 'ease-in' }, { transform: 'translateY(60px)', zIndex: n - was, offset: 0.25 },
        { transform: SUNK, zIndex: 20 - is, offset: 0.2501, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }, { transform: behind(is), zIndex: 20 - is },
      ], { duration: 560, delay: (went ? was : -by - 1 - is) * 90, fill: 'backwards' })
    }
  }, [at, by, n])
  /** A link to one of them opens the drawer at it. */
  useEffect(() => {
    const look = () => { const i = all.findIndex((f) => `#${f.id}` === location.hash); if (i >= 0) setAt({ at: i, by: 0 }) }
    look()
    addEventListener('hashchange', look)
    return () => removeEventListener('hashchange', look)
  }, [all])
  const held = useRef<[number, number] | null>(null)
  return (
    <div className="drawer" onKeyDown={(e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); step(by) } }}>
      <ol ref={row} onTouchStart={(e) => { const t = e.touches[0]!; held.current = [t.clientX, t.clientY] }} onTouchEnd={(e) => {
        const [t, was] = [e.changedTouches[0]!, held.current]
        held.current = null
        if (!was) return
        const [x, y] = [t.clientX - was[0], t.clientY - was[1]]
        if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5) step(x < 0 ? 1 : -1)
      }}>
        {all.map((f, i) => (
          <li key={f.id} data-open={i === at || undefined} style={{ '--i': i, '--off': (i - at + n) % n, transform: behind((i - at + n) % n), zIndex: n - ((i - at + n) % n) } as CSSProperties}>
            {f.over}
            <button type="button" className="tab loud" aria-expanded={i === at} aria-controls={`file-${f.id}`} onClick={() => go(i)}><span className="max-sm:hidden">{i + 1}.&nbsp;</span>{f.name}</button>
            <div id={`file-${f.id}`} className="sheet" inert={i !== at}>{f.sheet}</div>
          </li>
        ))}
      </ol>
      <div className="face">
        <button type="button" aria-label="The file before it" onClick={() => step(-1)}><svg viewBox="0 0 24 24" aria-hidden><path d="M15 4 7 12l8 8" /></svg></button>
        <p className="plate loud">{label}</p>
        <button type="button" aria-label="The next file" onClick={() => step(1)}><svg viewBox="0 0 24 24" aria-hidden><path d="m9 4 8 8-8 8" /></svg></button>
      </div>
    </div>
  )
}
