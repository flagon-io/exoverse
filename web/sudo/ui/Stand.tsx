'use client'
/** One of our models on a piece of grass, as the game draws it: one turns it, goes closer, or looks down on it. */
import { useEffect, useRef, useState } from 'react'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Mesh } from '@/engine/paint/solid'
import { startStage } from '~/lib/works'
import { Trouble } from './parts'

type Shown = { put: (m: Mesh) => void; fit: (above?: boolean) => void; zoom: (by: number) => void }

/** shape: what to draw. It is asked again whenever this is another one. */
export default function Stand({ shape }: { shape: () => Promise<Mesh> }) {
  const box = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState<Shown | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  /** The graphics card forgot everything once, and it began again. */
  const [round, setRound] = useState(0)
  useEffect(() => {
    const at = box.current!
    const s = startStage(() => setRound((n) => n + 1))
    if (!s) { setError('This browser can’t draw in 3D'); return }
    at.append(s.canvas)
    const hands = new OrbitControls(s.camera, s.canvas)
    hands.maxPolarAngle = Math.PI * 0.49
    // the wheel belongs to the page until one has taken hold of it
    hands.enableZoom = false
    hands.addEventListener('start', () => { hands.enableZoom = true })
    let [due, full, last] = [0, false, 0]
    const draw = () => { due ||= requestAnimationFrame(() => { due = 0; if (full && !s.paint()) draw() }) }
    hands.addEventListener('change', draw)
    const fit = (above = false) => { s.camera.position.copy(s.eye(above)); hands.target.copy(s.middle); hands.update(); draw() }
    const sized = new ResizeObserver(() => { if (at.clientWidth && at.clientHeight) { s.size(at.clientWidth, at.clientHeight, Math.min(2, devicePixelRatio)); draw() } })
    sized.observe(at)
    setStage({
      put(m) {
        s.put(m)
        Object.assign(hands, { minDistance: s.far() * 0.05, maxDistance: s.far() * 3 })
        hands.target.copy(s.middle)
        full = true
        // while somebody pulls at how high it is, it stays where it was looked at from
        if (Math.abs(s.far() / (last || 1) - 1) > 0.02) fit()
        last = s.far()
        hands.update(), draw(), setReady(true)
      },
      fit,
      zoom(by) { s.camera.position.sub(hands.target).multiplyScalar(by).clampLength(hands.minDistance, hands.maxDistance).add(hands.target); hands.update(); draw() },
    })
    return () => { cancelAnimationFrame(due), sized.disconnect(), hands.dispose(), s.stop(), s.canvas.remove(), setStage(null), setReady(false) }
  }, [round])
  useEffect(() => {
    if (!stage) return
    let on = true
    shape().then((m) => { if (on) stage.put(m), setError('') }, (e: Error) => { if (on) setError(e.message) })
    return () => { on = false }
  }, [stage, shape])
  return (
    <figure className="board">
      <Trouble say={error} />
      <div ref={box} className="viewer" data-ready={ready || undefined} aria-busy={!ready} />
      <figcaption>
        <span className="row" role="group" aria-label="How one looks at it">
          <button type="button" disabled={!ready} onClick={() => stage?.fit(true)}>From above</button>
          <button type="button" disabled={!ready} onClick={() => stage?.fit()}>All of it</button>
          <button type="button" disabled={!ready} aria-label="Zoom in" onClick={() => stage?.zoom(0.75)}>+</button>
          <button type="button" disabled={!ready} aria-label="Zoom out" onClick={() => stage?.zoom(1.33)}>−</button>
        </span>
      </figcaption>
    </figure>
  )
}
