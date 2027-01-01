'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import still from '@/assets/harbor.webp'
import { nobodys } from '@/rules/base/early'

/** The harbor before anything of it is drawn: a sky, water, and a picture of the very first moment. It is in the page itself, so it is there as soon as the page is. */
export function Harbor() {
  return (
    <div className="harbor" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={still.src} width={still.width} height={still.height} alt="" fetchPriority="high" decoding="async" />
    </div>
  )
}

/** New York behind the title. It starts to move once it can, and until then, or where it never can, there is the picture. leaving: something better has come up behind it. */
export function Vista({ leaving = false }: { leaving?: boolean }) {
  const own = useRef<HTMLDivElement>(null)
  const [moving, setMoving] = useState(false)
  const [over, setOver] = useState(false)
  useEffect(() => {
    if (over) return
    let gone = false
    let stop: (() => void) | null = null
    // whoever types gets the first of the browser's time
    const start = () => void (nobodys(), import('@/game/build/sightseeing')).then((m) => { if (!gone && own.current) stop = m.startVista(own.current, () => setMoving(true)) }, () => {})
    const idle = 'requestIdleCallback' in window
    const wait = idle ? requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 200)
    return () => {
      gone = true
      if (idle) cancelIdleCallback(wait)
      else clearTimeout(wait)
      stop?.()
    }
  }, [over])
  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setOver(true), 900)
    return () => clearTimeout(t)
  }, [leaving])
  if (over) return null
  return (
    <div className={leaving ? 'vista leaving' : 'vista'}>
      <Harbor />
      <div ref={own} className={moving ? 'live on' : 'live'} aria-hidden="true" />
      <Link className="thanks" href="/credits" prefetch={false}>Statue: jerryfisher, CC BY · Map: © OpenStreetMap contributors</Link>
    </div>
  )
}
