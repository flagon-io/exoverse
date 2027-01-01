/** One of the rides on a turntable, drawn like everything else. */
import { useEffect, useRef } from 'react'
import * as T from 'three'
import { type Ride, rideOf } from '@/rules/things/vehicles'
import { playing } from '@/state/game'
import { useTheme } from '@/engine/base/hooks'
import { still, onStage } from '@/scene/earth/land'
import { startPen } from '@/engine/render/pen'

/** The same thing with paint of its own that knows no land: on a turntable nothing goes up and down with the hills around the game that waits. */
function lifted(root: T.Object3D, known: Map<T.Material, T.Material>) {
  const own = (m: T.Material) => known.get(m) ?? (known.set(m, still(m.clone())), known.get(m)!)
  const made: T.BufferGeometry[] = []
  root.traverse((o) => {
    if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material)
    // its lamps say with their color that they are lamps (neon in solid.ts), and nobody is here to read that
    const c = o.geometry.getAttribute('color')
    if (!(o instanceof T.Mesh) || !c) return
    const plain = Float32Array.from({ length: c.count * 3 }, (_, i) => { const v = c.getComponent(Math.floor(i / 3), i % 3); return Math.min(1, i % 3 || v < 7 ? v : v - 8) })
    made.push((o.geometry = o.geometry.clone().setAttribute('color', new T.BufferAttribute(plain, 3))))
  })
  return made
}

export function Showroom({ kind }: { kind: Ride }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const theme = useTheme()
  const shown = useRef(kind)
  useEffect(() => void (shown.current = kind), [kind])
  useEffect(() => {
    const el = canvas.current!
    let renderer: T.WebGLRenderer
    try {
      renderer = new T.WebGLRenderer({ canvas: el, antialias: false })
    } catch {
      return // the list says what there is to know
    }
    renderer.shadowMap.enabled = true
    const pen = startPen(renderer, { whole: true })
    const scene = new T.Scene()
    scene.background = new T.Color(theme === 'dark' ? '#3a3f86' : '#c9d2ff')
    const known = new Map<T.Material, T.Material>()
    const sun = new T.DirectionalLight('#ffffff', Math.PI * 0.6)
    const table = new T.Mesh(new T.CylinderGeometry(12.5, 12.5, 0.5, 64).translate(0, -0.25, 0), still(new T.MeshLambertMaterial({ color: theme === 'dark' ? '#575eb0' : '#eef0ff' })))
    table.receiveShadow = true
    const stage = new T.Group().add(table)
    sun.position.set(-14, 26, 18)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.normalBias = 0.05 // or it shades itself in stripes
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 })
    scene.add(new T.HemisphereLight('#ffffff', '#ffffff', Math.PI * 0.25), new T.AmbientLight('#ffffff', Math.PI * 0.35), sun, sun.target, stage)
    const camera = new T.PerspectiveCamera(32, 1, 1, 200)
    let on: { kind: Ride; root: T.Object3D; made: T.BufferGeometry[]; long: number } | null = null
    let since = 0
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    let id = requestAnimationFrame(function draw(now) {
      id = requestAnimationFrame(draw)
      const game = playing()
      const [w, h] = [el.clientWidth, el.clientHeight]
      if (!game || !w || !h) return
      if (on?.kind !== shown.current) {
        on?.root.removeFromParent()
        on?.made.forEach((g) => g.dispose())
        const [cw, d, ch] = rideOf(shown.current).size
        const { root } = game.hood.rig({ key: `own ${shown.current}`, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, steer: 0, pitch: 0, roll: 0, w: cw, d, h: ch, air: 0, kind: shown.current } as unknown as Parameters<typeof game.hood.rig>[0])
        root.removeFromParent()
        on = { kind: shown.current, root, made: lifted(root, known), long: Math.max(d, ch * 1.7) }
        stage.add(root)
        since = now
      }
      const size = renderer.getSize(new T.Vector2())
      if (size.x !== w || size.y !== h) {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      // it drops onto the table, and settles like jelly
      const t = (now - since) / 1000
      const wobble = calm ? 0 : Math.exp(-5 * t) * Math.cos(t * 16) * 0.28
      on.root.scale.set(1 + wobble * 0.5, 1 - wobble, 1 + wobble * 0.5)
      stage.rotation.y = calm ? 2.5 : 2.5 + t * 0.45
      // closer to something small, though it still looks small
      const away = (16 + on.long * 1.2) / Math.min(1, camera.aspect * 0.9)
      camera.position.set(0, away * 0.3, away)
      camera.lookAt(0, 2.6, 0)
      onStage(() => pen.draw(scene, camera, 0, 70))
    })
    return () => {
      cancelAnimationFrame(id)
      pen.dispose()
      on?.made.forEach((g) => g.dispose())
      renderer.dispose()
      table.geometry.dispose()
      table.material.dispose()
      for (const m of known.values()) m.dispose()
    }
  }, [theme])
  return <canvas ref={canvas} aria-hidden />
}
