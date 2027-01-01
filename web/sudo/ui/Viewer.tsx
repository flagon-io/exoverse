'use client'
/** A model from all sides, as it was brought: its own colors, and no game around it. */
import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Trouble } from './parts'

export default function Viewer({ id }: { id: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const at = box.current!
    let pen: T.WebGLRenderer
    try { pen = new T.WebGLRenderer({ antialias: true, alpha: true }) } catch { setError('This browser can’t draw in 3D'); return }
    pen.setPixelRatio(Math.min(2, devicePixelRatio))
    at.append(pen.domElement)
    const scene = new T.Scene(), eye = new T.PerspectiveCamera(35, 1, 0.5, 4000)
    const sun = new T.DirectionalLight('#fff6e0', 2.4)
    sun.position.set(0.6, 1, 0.8)
    scene.add(new T.HemisphereLight('#dfe6ff', '#8b83a8', 2), sun)
    const hands = new OrbitControls(eye, pen.domElement)
    // the wheel belongs to the page until one has taken hold of the model
    hands.enableZoom = false
    hands.addEventListener('start', () => { hands.enableZoom = true })
    hands.maxPolarAngle = Math.PI / 2
    let due = 0
    const draw = () => { due ||= requestAnimationFrame(() => { due = 0; pen.render(scene, eye) }) }
    hands.addEventListener('change', draw)
    const fit = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = at
      if (!w || !h) return
      pen.setSize(w, h)
      eye.aspect = w / h
      eye.updateProjectionMatrix()
      draw()
    })
    fit.observe(at)
    let gone = false
    const drop = (of: T.Object3D) => of.traverse((o) => {
      if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return
      o.geometry.dispose()
      for (const m of [o.material].flat()) m.dispose()
    })
    new GLTFLoader().loadAsync(`/api/models/${id}/file`).then(({ scene: model }) => {
      if (gone) return drop(model)
      model.traverse((o) => {
        if (!(o instanceof T.Mesh || o instanceof T.LineSegments)) return
        // how large it is comes from its corners, and not from what the file says
        o.geometry.computeBoundingBox(), o.geometry.computeBoundingSphere()
        if (!(o instanceof T.Mesh)) return
        // flat colors, seen from both sides: a face that is the wrong way around should show here
        const was = o.material as T.MeshStandardMaterial
        o.material = new T.MeshLambertMaterial({ color: was.color, map: was.map, vertexColors: was.vertexColors, flatShading: true, side: T.DoubleSide })
        was.dispose()
      })
      const size = new T.Box3().setFromObject(model), mid = size.getCenter(new T.Vector3()), long = size.getSize(new T.Vector3()).length()
      const far = long / 2 / Math.sin((eye.fov / 2) * (Math.PI / 180))
      eye.position.set(mid.x + far * 0.55, mid.y + far * 0.35, mid.z + far * 0.75)
      hands.target.copy(mid)
      hands.minDistance = long * 0.1, hands.maxDistance = far * 3
      const ground = new T.GridHelper(Math.ceil(long / 10) * 20, Math.ceil(long / 10) * 2, '#8d96f0', '#8d96f0')
      ground.position.set(mid.x, size.min.y - 0.05, mid.z)
      ground.material.transparent = true, ground.material.opacity = 0.35
      scene.add(model, ground)
      hands.update()
      setReady(true), draw()
    }).catch(() => { if (!gone) setError('The model didn’t load. Load this page anew') })
    return () => {
      gone = true
      cancelAnimationFrame(due), fit.disconnect(), hands.dispose(), drop(scene), pen.dispose(), pen.domElement.remove()
    }
  }, [id])
  return (
    <>
      <Trouble say={error} />
      {!error && <div ref={box} className="viewer" data-ready={ready || undefined} />}
      {!error && <p className="tip">Drag it to look around it. A square on the ground is 10 feet.</p>}
    </>
  )
}
