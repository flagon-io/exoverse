'use client'

import { type RefObject, useEffect, useState } from 'react'

/** Goes from one thing to the next by itself, while it is on the screen and nobody has a hand on it. Whoever picks something has taken over, until they say otherwise. */
export function useTurns(root: RefObject<HTMLElement | null>, many: number, each: number, share = 0.4) {
  const [at, setAt] = useState(0)
  /** by: whether anybody lets it run. held: a pointer or the keyboard is on it. seen: it is on the screen. */
  const [by, setBy] = useState(true)
  const [held, setHeld] = useState(false)
  const [seen, setSeen] = useState(false)
  const runs = by && !held && seen
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) queueMicrotask(() => setBy(false))
    const o = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { threshold: share })
    o.observe(root.current!)
    return () => o.disconnect()
  }, [root, share])
  useEffect(() => {
    if (!runs) return
    const t = setTimeout(() => setAt((at + 1) % many), each)
    return () => clearTimeout(t)
  }, [runs, at, many, each])
  return { at, by, runs, setBy, setHeld, goTo: (i: number) => { setBy(false); setAt((i + many) % many) } }
}
