'use client'
/** The drawing board of the Editor with a home on it: one turns it, goes closer, looks down on it, or lifts the roof off. Nothing can be changed here. */
import { useEffect, useRef, useState } from 'react'
import { type Drafting, startDrafting } from '@/game/build/drafting'
import { type Floor, FLOORS, NAMES } from '@/rules/home/plan'
import { homeOn } from '~/lib/homes'
import { Trouble } from './parts'

export default function Board({ home }: { home: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [board, setBoard] = useState<Drafting | null>(null)
  const [floors, setFloors] = useState<Floor[]>([])
  const [floor, setFloor] = useState<Floor | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  /** The graphics card forgot everything once, and it began again. */
  const [round, setRound] = useState(0)
  useEffect(() => {
    const at = box.current!
    const b = startDrafting(() => setRound((n) => Math.min(n + 1, 1)))
    if (!b) { setError('This browser can’t draw in 3D'); return }
    // the wheel belongs to the page until one has taken hold of the house
    const { controls } = b.bench
    controls.enableZoom = false
    const held = () => { controls.enableZoom = true }
    controls.addEventListener('start', held)
    const out = b.into(at)
    let gone = false
    void (async () => {
      const { plan, done } = await homeOn(home)
      if (gone) return
      await b.open(plan)
      done()
      if (gone) return
      setFloors(FLOORS.filter((f) => plan.house.zones[f]?.length)), setFloor(null), setBoard(b), setReady(true)
    })().catch((e: Error) => { if (!gone) setError(e.message) })
    return () => {
      gone = true
      controls.removeEventListener('start', held)
      out(), b.stop()
      setBoard(null), setReady(false)
    }
  }, [home, round])
  const show = (f: Floor | null) => { setFloor(f); board?.show({ floor: f }) }
  if (error) return <Trouble say={error} />
  return (
    <figure className="board">
      <div ref={box} className="viewer" data-ready={ready || undefined} aria-busy={!ready} />
      <figcaption>
        <span className="row" role="group" aria-label="What is shown">
          <button aria-pressed={!floor} disabled={!board} onClick={() => show(null)}>Outside</button>
          {floors.toReversed().map((f) => <button key={f} aria-pressed={floor === f} disabled={!board} onClick={() => show(f)}>{NAMES[f]}</button>)}
        </span>
        <span className="row" role="group" aria-label="How one looks at it">
          <button disabled={!board} onClick={() => board?.fit(undefined, true)}>From above</button>
          <button disabled={!board} onClick={() => board?.fit()}>All of it</button>
          <button disabled={!board} aria-label="Zoom in" onClick={() => board?.zoom(0.75)}>+</button>
          <button disabled={!board} aria-label="Zoom out" onClick={() => board?.zoom(1.33)}>−</button>
        </span>
      </figcaption>
    </figure>
  )
}
