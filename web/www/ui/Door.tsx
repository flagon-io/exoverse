'use client'

import { useEffect, useRef } from 'react'
import { type Fluid, startGoo } from './goo'
import { StillDoor } from './still'

/** The drops fly further than the door is wide: this much more is drawn all around, so that none of them ends at an edge. */
const WIDER = 1.3

/** A door that stands open: goo all around, and in the middle whatever is behind it. shut: there is no hole in it. Fills whatever it is put into. */
export default function Door({ fluid, shut = false, open = 0.38 }: { fluid: Fluid; shut?: boolean; open?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = canvas.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let goo: ReturnType<typeof startGoo> = null
    let frame = 0
    let near = false
    const from = performance.now() - Math.random() * 60_000
    const paint = (now: number) => {
      goo?.draw((now - from) / 1000, open / WIDER, shut ? 0 : open * 0.6 / WIDER)
      if (goo) c.dataset.live = ''
      if (near && !calm.matches) frame = requestAnimationFrame(paint)
    }
    // a browser only has so many of these at once: one that is out of sight costs nothing
    const seen = new IntersectionObserver(([e]) => {
      near = e!.isIntersecting
      cancelAnimationFrame(frame)
      if (near) { goo ??= startGoo(c, fluid); frame = requestAnimationFrame(paint) }
    }, { rootMargin: '10% 0%' })
    seen.observe(c)
    return () => { seen.disconnect(); cancelAnimationFrame(frame) }
  }, [fluid, open, shut])
  return <><div><StillDoor fluid={fluid} shut={shut} open={open} /></div><canvas ref={canvas} aria-hidden className="live absolute" style={{ inset: `${(1 - WIDER) * 50}%`, width: `${WIDER * 100}%`, height: `${WIDER * 100}%` }} /></>
}
