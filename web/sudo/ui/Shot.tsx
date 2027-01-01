'use client'
import { useEffect, useRef, useState } from 'react'
import type { Work } from '~/lib/api'

/** A model as the game draws it, small. It is drawn once it comes into view: a hundred at once would keep the page busy. */
export function Shot({ of: w }: { of: Pick<Work, 'id' | 'kind' | 'model' | 'draw'> }) {
  const box = useRef<HTMLSpanElement>(null)
  const last = useRef(w)
  useEffect(() => { last.current = w })
  const [got, setGot] = useState<string | null>()
  const key = `${w.id} ${w.model ?? ''}`
  useEffect(() => {
    let on = true
    const eye = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      eye.disconnect()
      void import('~/lib/works').then((m) => m.pictureOf(last.current)).catch((e: unknown) => (console.error(e), null)).then((url) => on && setGot(url))
    }, { rootMargin: '200px' })
    eye.observe(box.current!)
    return () => { on = false; eye.disconnect() }
  }, [key])
  return <span ref={box} className="shot" data-waits={got === undefined || undefined}>{got && <img src={got} alt="" />}</span>
}
