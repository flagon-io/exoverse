'use client'
import { useEffect, useRef } from 'react'
import { sight } from '@/game/hands/blaster'

/** The middle of the screen: a dot, and with the blaster in hand a cross that says how steady it is, how hot, and whether it hit. */
export function Sight() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frame = 0
    const draw = () => {
      frame = requestAnimationFrame(draw)
      const o = root.current
      if (!o) return
      o.classList.toggle('armed', sight.armed)
      if (!sight.armed) return
      const since = performance.now() - sight.struck
      o.classList.toggle('on', sight.on)
      o.classList.toggle('shut', sight.shut)
      o.classList.toggle('struck', since < 180)
      o.classList.toggle('weak', since < 180 && sight.weak)
      o.style.setProperty('--gap', `${(4 + (sight.wide * innerHeight) / (1.15 - 0.4 * sight.aimed)).toFixed(1)}px`)
      o.style.setProperty('--heat', sight.heat.toFixed(3))
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [])
  return <div ref={root} className="aim"><i /><i /><i /><i /><s /><b /></div>
}
