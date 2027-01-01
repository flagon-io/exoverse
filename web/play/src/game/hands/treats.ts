/**
 * What comes of the things out of one's bag, out in the world: bubbles that rise, paper that flies, a stick that glows where one stood.
 * The server takes the thing away (deed: use); this only shows it. Everything is made when it is needed and thrown away after.
 */
import * as T from 'three'
import { type ArticleId, articleOf } from '@/rules/things/stock'
import { deed, story } from '@/state/story'
import { note, resume } from '@/state/game'
import { still } from '@/scene/earth/land'
import { once } from '@/engine/base/once'
import { dish, type Dish } from '@/scene/things/articles'
import type { Sound } from '@/engine/sound/sound'
import { sobered } from './tipsy'

export type Eyes = { x: number; y: number; z: number; yaw: number; pitch: number; /** How high the ground is that one stands on. */ floor: number }
/** What is around for somebody who wants to use something. */
export type Around = {
  scene: T.Object3D
  /** Whoever stands behind a counter right in front of one: they are given it, and say so. */
  keeper: () => ((what: ArticleId) => string) | null
  /** Whether a dog or a cat of one's own is close, and is happy now. */
  pet: (which: 'dog' | 'cat') => boolean
  /** Marks the closest sight on the map, and says which. */
  map: () => string | null
}

/** The bag is a page and the world isn't: they have to mean the same one. */
const own = once('treats', () => ({ wanted: null as ArticleId | null }))
/** Uses something out of the bag, back in the game. */
export function useArticle(id: ArticleId) { own.wanted = id; resume() }
/** How far one has read, for as long as the page is open. */
const pages = new Map<ArticleId, number>()
const NOISES = { tooter: 'goose', ringer: 'bell', tone: 'doorbell', quacker: 'quack' } as const
const pick = (all: readonly string[]) => all[Math.floor(Math.random() * all.length)]
const COLORS = ['#ff6fa0', '#4fb8e0', '#ffd23e', '#7cc24a', '#ff8a3d', '#b98fff'].map((v) => new T.Color(v))

export function startTreats(sound: Sound) {
  type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; lasts: number; size: number; a: number }
  type Cloud = { o: T.InstancedMesh; bits: Bit[]; paper: boolean; floor: number }
  const clouds: Cloud[] = []
  const lit: { root: T.Group; dish: Dish; pool: T.Mesh; left: number }[] = []
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const [m, q, e, v, s] = [new T.Matrix4(), new T.Quaternion(), new T.Euler(), new T.Vector3(), new T.Vector3()]
  function cloud(at: Eyes, scene: T.Object3D, paper: boolean) {
    const n = (paper ? 46 : 16) / (calm.matches ? 2 : 1)
    const o = new T.InstancedMesh(paper ? new T.PlaneGeometry(0.09, 0.13) : new T.SphereGeometry(1, 12, 8), still(paper ? new T.MeshBasicMaterial({ side: T.DoubleSide }) : new T.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0.34, depthWrite: false })), n)
    o.frustumCulled = false
    o.renderOrder = 4
    const ahead = v.set(0, 0, -1).applyEuler(e.set(at.pitch, at.yaw, 0, 'YXZ')).clone()
    const bits = Array.from({ length: n }, (_, i): Bit => {
      const wide = () => (Math.random() - 0.5) * (paper ? 5 : 1.1)
      const push = paper ? 7 + Math.random() * 5 : 1.4 + Math.random() * 1.4
      if (paper) o.setColorAt(i, COLORS[i % COLORS.length])
      return { x: at.x + ahead.x * 1.1, y: at.y - 0.35 + ahead.y, z: at.z + ahead.z * 1.1, vx: ahead.x * push + wide(), vy: ahead.y * push + (paper ? 4.5 : 0.35) + wide() * 0.5, vz: ahead.z * push + wide(), age: paper ? 0 : -i * 0.09, lasts: paper ? 3 + Math.random() * 1.2 : 4 + Math.random() * 4, size: paper ? 1 : 0.06 + Math.random() * 0.12, a: Math.random() * 6 }
    })
    scene.add(o)
    clouds.push({ o, bits, paper, floor: at.floor })
  }
  function burn(at: Eyes, scene: T.Object3D) {
    const d = dish('glowstick')
    const root = new T.Group().add(d.root)
    d.root.rotation.z = Math.PI / 2 - 0.4
    d.root.position.y = 0.08
    const pool = new T.Mesh(new T.CircleGeometry(4.4, 36).rotateX(-Math.PI / 2).translate(0, 0.05, 0), still(new T.MeshBasicMaterial({ color: '#8dfc5a', transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending })))
    root.add(pool)
    root.position.set(at.x - Math.sin(at.yaw) * 2, at.floor, at.z - Math.cos(at.yaw) * 2)
    scene.add(root)
    if (lit.length > 5) drop(lit.shift()!)
    lit.push({ root, dish: d, pool, left: 240 })
  }
  const drop = (l: (typeof lit)[number]) => { l.dish.dispose(); l.pool.geometry.dispose(); (l.pool.material as T.Material).dispose(); l.root.removeFromParent() }
  const scrap = (c: Cloud) => { c.o.geometry.dispose(); (c.o.material as T.Material).dispose(); c.o.dispose(); c.o.removeFromParent() }

  /** Does it, or says why not. Nothing is gone before it has been of some use. */
  function use(id: ArticleId, at: Eyes, a: Around) {
    const is = articleOf(id)
    if (is.kind !== 'bag' || !story().bag[id]) return
    const gone = () => 'keeps' in is || !!deed({ do: 'use', what: id })
    const say = (text: string) => note(text, 'bag')
    const last = () => say(is.after?.length ? pick(is.after) : is.name)
    if (is.use === 'noise') return sound.toy(NOISES[id as 'tooter'] ?? 'bell'), last()
    if (is.use === 'read') { const n = pages.get(id) ?? 0; pages.set(id, (n + 1) % is.after!.length); sound.toy('page'); return say(is.after![n]) }
    if (is.use === 'give') {
      const to = a.keeper()
      if (!to) return say('It is for somebody behind a counter. Stand in front of one')
      if (gone()) sound.toy('page'), say(to(id))
      return
    }
    if (is.use === 'pet') {
      const which = id === 'biscuit' ? 'dog' : 'cat'
      if (!story().pets.includes(which)) return say(`You have no ${which}. There are shops for that`)
      if (!a.pet(which)) return say(`Your ${which} is not close enough`)
      if (gone()) sound.munch(), last()
      return
    }
    if (is.use === 'map') {
      const found = a.map()
      if (!found) return say('There is nothing on it that is close to here. You fold it up again, more or less')
      if (gone()) sound.toy('page'), say(`It marks ${found}. ${pick(is.after!)}`)
      return
    }
    if (is.use === 'sober' && !sobered(false)) return say('The room stands still as it is. Keep them')
    if (!gone()) return
    if (is.use === 'sober') sobered(true), sound.pour()
    else if (is.use === 'bubbles') cloud(at, a.scene, false), sound.toy('cold')
    else if (is.use === 'confetti') cloud(at, a.scene, true), sound.thump(7)
    else if (is.use === 'glow') burn(at, a.scene), sound.click()
    else if (is.use === 'drink') sound.pour()
    else sound.munch()
    last()
  }
  return {
    tick(seconds: number, at: Eyes, a: Around) {
      if (own.wanted) { const id = own.wanted; own.wanted = null; use(id, at, a) }
      for (let i = lit.length; i--;) {
        const l = lit[i]
        l.left -= seconds
        ;(l.pool.material as T.MeshBasicMaterial).opacity = 0.3 * Math.min(1, l.left / 20)
        if (l.left < 0) drop(l), lit.splice(i, 1)
      }
      for (let i = clouds.length; i--;) {
        const c = clouds[i]
        let alive = false
        for (let n = 0; n < c.bits.length; n++) {
          const b = c.bits[n]
          b.age += seconds
          const on = b.age > 0 && b.age < b.lasts
          alive ||= b.age < b.lasts
          if (on) {
            const slow = Math.exp(-(c.paper ? 1.9 : 0.8) * seconds)
            b.vx *= slow; b.vz *= slow
            b.vy = c.paper ? Math.max(-1.7, b.vy - 9 * seconds) : b.vy + (0.55 - b.vy) * Math.min(1, seconds)
            const lies = c.paper && b.y <= c.floor + 0.04 && b.vy < 0
            if (!lies) { b.x += (b.vx + Math.sin(b.age * 3 + b.a) * 0.4) * seconds; b.z += (b.vz + Math.cos(b.age * 2.6 + b.a) * 0.4) * seconds; b.y += b.vy * seconds }
            q.setFromEuler(c.paper && !lies ? e.set(b.a + b.age * 7, b.a * 2, b.age * 5) : e.set(c.paper ? -Math.PI / 2 : 0, 0, b.a))
          }
          const size = !on ? 0 : c.paper ? Math.min(1, (b.lasts - b.age) * 3) : b.size * Math.min(1, b.age * 3) * (b.lasts - b.age < 0.08 ? 1.5 : 1)
          c.o.setMatrixAt(n, m.compose(v.set(b.x, b.y, b.z), q, s.setScalar(size)))
        }
        c.o.instanceMatrix.needsUpdate = true
        if (!alive) scrap(c), clouds.splice(i, 1)
      }
    },
    /** The world has been moved under everything, so that its numbers stay small. */
    shift(x: number, z: number) {
      for (const l of lit) { l.root.position.x -= x; l.root.position.z -= z }
      for (const c of clouds) for (const b of c.bits) { b.x -= x; b.z -= z }
    },
    dispose() { lit.forEach(drop); clouds.forEach(scrap); lit.length = clouds.length = 0 },
  }
}
