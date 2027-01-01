'use client'
/** Where one's own ship is, in words, with what the key of it can do. */
import { useEffect, useState } from 'react'
import { playing, setHud, voyaging, resume } from '@/state/game'
import { news, turnBack } from '@/state/moored'
import { useStory } from '@/state/story'

/** What there is to say about it, once a second. */
export function useNews() {
  useStory()
  const [, again] = useState(0)
  useEffect(() => { const t = setInterval(() => again((n) => n + 1), 1000); return () => clearInterval(t) }, [])
  return news()
}
/** bare: only where it is, without any buttons. */
export function ShipNews({ bare }: { bare?: boolean }) {
  const now = useNews()
  if (!now) return null
  if (bare) return <p className="moored">Your ship: {now.say.replace(/^./, (a) => a.toLowerCase())}.</p>
  const go = (to: () => void) => () => (setHud({ over: null }), to(), resume())
  return (
    <section className="moored">
      <h2>Your ship</h2>
      <p>{now.say}.</p>
      <div className="row">
        <button onClick={go(() => (voyaging() ?? playing())?.call())}>Call it here</button>
        {now.to && <button onClick={go(turnBack)}>Send it back</button>}
      </div>
    </section>
  )
}
