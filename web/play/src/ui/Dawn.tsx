'use client'
import { type CSSProperties, useEffect, useState } from 'react'
import { daylight } from '@/scene/light/daylight'
import { HomeLoading } from './HomeLoading'
import { Postcard, usePostcard } from './Postcard'
import { waiting } from '@/state/waiting'

export type Coming = { share: number; say: string }

/** What is there while one's own street is made ready: a picture of it from the last time, or else the sky over it, so that the houses come up out of that. leaving: they stand. */
export function Dawn({ coming, leaving }: { coming: { current: Coming }; leaving: boolean }) {
  const [now, setNow] = useState({ share: 0, line: '' })
  const [over, setOver] = useState(leaving) // whoever comes back from Explore has had it
  const card = usePostcard()
  const [sky] = useState(() => { const { mid, low } = daylight().hue; return { '--mid': `#${mid.getHexString()}`, '--low': `#${low.getHexString()}` } as CSSProperties })
  useEffect(() => {
    if (leaving || over) return
    const line = waiting()
    const look = () => { const { share, say } = coming.current; setNow((was) => { const next = { share: Math.max(was.share, share), line: line(say, performance.now()) }; return next.share === was.share && next.line === was.line ? was : next }) }
    look()
    const t = setInterval(look, 250)
    return () => clearInterval(t)
  }, [coming, leaving, over])
  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setOver(true), 900)
    return () => clearTimeout(t)
  }, [leaving])
  if (over) return null
  return (
    <div className={leaving ? 'dawn leaving' : 'dawn'} style={sky}>
      {card ? <Postcard of={card} /> : <HomeLoading share={leaving ? 1 : now.share} line={now.line} />}
    </div>
  )
}
