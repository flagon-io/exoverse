/**
 * Gets a scene ready while something else is on the screen: its shaders are written on the side, and what it is made of goes to the graphics card
 * a little at a time. Its first picture then takes no longer than any other. Work that takes long is a generator here, and stops at each yield.
 */
import * as T from 'three'
import { paintsOf, programsOf } from './programs'

/** A layer that nothing else is on. */
const LAYER = 30
/** How many corners go over to the card at once. */
const MUCH = 20_000
/** Nobody waits longer than this for a shader, in milliseconds. */
const PATIENCE = 40_000
export type Steps<R = void> = Generator<void, R, void>
type Drawn = T.Object3D & { geometry?: T.BufferGeometry; material?: T.Material | T.Material[] }
const drawn = (o: T.Object3D): o is Drawn => o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points || o instanceof T.Sprite

/** Goes on with it for as many milliseconds as there are, and at least one step. Says whether that was all of it. */
export function goOn(steps: Steps<unknown>, ms: number): boolean {
  const from = performance.now()
  do if (steps.next().done) return true
  while (performance.now() - from < ms)
  return false
}
/** All that is left of it, now. */
export function rush<R>(steps: Steps<R>): R {
  for (;;) { const s = steps.next(); if (s.done) return s.value }
}

type What = { of?: T.Object3D; borrow?: () => () => void }
/** Draws onto something nobody sees, and as the pen has it: shaders depend on what they are drawn onto. */
function besides(renderer: T.WebGLRenderer, borrow?: () => () => void) {
  const target = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, stencilBuffer: true })
  return {
    aside(f: () => void) {
      const back = borrow?.()
      const [was, cube, mip] = [renderer.getRenderTarget(), renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel()]
      renderer.setRenderTarget(target)
      try { f() } finally { renderer.setRenderTarget(was, cube, mip); back?.() }
    },
    dispose: () => target.dispose(),
  }
}
/** Asks for the shaders of all there is in `of`, also of what isn't to be seen yet, and doesn't wait for them. The graphics card makes several at once. */
export function* ask(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, { of = scene, borrow }: What = {}): Steps {
  const { aside, dispose } = besides(renderer, borrow)
  try {
    const all: Drawn[] = []
    aside(() => of.traverse((o) => { if (drawn(o)) all.push(o) }))
    const seen = new Set<string>()
    for (const o of all) {
      const paints = [o.material ?? []].flat().flatMap((m) => paintsOf(o.geometry, m))
      const key = paints.map((m) => m.uuid).join() + (o.geometry?.getAttribute('color')?.itemSize ?? '') + (o instanceof T.InstancedMesh ? !!o.instanceColor + 'i' : '')
      if (seen.has(key)) continue
      seen.add(key)
      // on its own, or whatever hangs from it would be asked for again each time
      const alone = Object.assign(Object.create(o) as Drawn, { children: [], material: paints.length === 1 ? paints[0] : paints, traverseVisible: () => {} })
      alone.traverse = (f) => f(alone)
      aside(() => renderer.compile(alone, camera, scene))
      yield
    }
  } finally { dispose() }
}
/**
 * of: what to get ready, for wherever it will stand in `scene`, whose light it is in. borrow: puts things there that belong somewhere else, for one
 * step each time, and hands back what puts them back.
 */
export function* warm(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, { of = scene, borrow }: What = {}): Steps {
  const { aside, dispose } = besides(renderer, borrow)
  const eye = camera.clone() as T.Camera
  try {
    yield* ask(renderer, scene, eye, { of, borrow })
    const from = performance.now()
    while (performance.now() - from < PATIENCE && programsOf(renderer).waiting()) yield
    const all: Drawn[] = []
    aside(() => of.traverse((o) => { if (drawn(o)) all.push(o) }))
    // ---------- shapes and pictures ----------
    for (let i = 0; i < all.length;) {
      const some: Drawn[] = []
      for (let n = 0; i < all.length && some.length < 6 && (!some.length || n + (all[i].geometry?.getAttribute('position')?.count ?? 0) < MUCH); i++) { some.push(all[i]); n += all[i].geometry?.getAttribute('position')?.count ?? 0 }
      aside(() => {
        const undo: (() => void)[] = []
        const show = (o: T.Object3D) => { if (!o.visible) { o.visible = true; undo.push(() => (o.visible = false)) } }
        scene.traverse((o) => { if (o instanceof T.Light) { const m = o.layers.mask; o.layers.enable(LAYER); undo.push(() => (o.layers.mask = m)) } })
        for (const o of some) {
          const { mask } = o.layers
          const { frustumCulled } = o
          o.layers.enable(LAYER); o.frustumCulled = false
          undo.push(() => { o.layers.mask = mask; o.frustumCulled = frustumCulled })
          show(o); o.traverseAncestors(show)
        }
        eye.layers.set(LAYER)
        // the shadows are drawn again by whoever draws the scene
        const { needsUpdate } = renderer.shadowMap
        renderer.shadowMap.needsUpdate = true
        // whatever happens, nothing that was only shown for this stays to be seen
        try { programsOf(renderer).draw(() => renderer.render(scene, eye)) } finally {
          renderer.shadowMap.needsUpdate = needsUpdate
          for (const f of undo.reverse()) f()
          eye.layers.set(0)
        }
      })
      yield
    }
  } finally { dispose() }
}
