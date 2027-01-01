/** What the portal gun shoots: a drop that flies to where one aims, splats, and is a door there for a minute, or until one closes it again. Where it stands is worked out in rules/things/doorway.ts. */
import * as T from 'three'
import { type Doorway, doorway, entered } from '@/rules/things/doorway'
import { BOUTIQUE, type Slot } from '@/rules/things/boutiques'
import { ownGreen } from '@/rules/story/owngreen'
import type { V3 } from '@/rules/space/planets'
import { wants } from '@/rules/story/story'
import { type Dial, dial, type Pour, pourNow } from './dial'
import { buildDoor, type Door } from '@/scene/things/door'
import { stage, type Staged } from './firstgreen'
import { still } from '@/scene/earth/land'
import { passing, play as film, timeOf, unseen } from './moments'
import { play } from '@/engine/sound/noises'
import type { startSound } from '@/engine/sound/sound'
import { story } from '@/state/story'
import { dropOf, scrapped } from '@/scene/things/wares'

const STAYS = 60 // seconds
const PACE = 95 // feet a second
const LARGE = 0.86 // of the door as it is drawn, or it would not fit under a ceiling
type Open = { at: Doorway; o: Door; frame: T.Group; age: number; dial: Dial; color: string }
/** What of Trim's is on, of each kind one. */
export const trim = (slot: Slot) => story().on.find((id) => BOUTIQUE[id].slot === slot) ?? null
/** What a door sounds like, on top of what it sounds like anyway. */
export const sing = () => { const song = trim('sound'); if (song) play(song as 'doorbell' | 'choir' | 'quack') }
type Place = Parameters<typeof doorway>[4]

export function startOpener(sound: ReturnType<typeof startSound>, /** How far the picture lifts what is at a spot. */ lift: (x: number, z: number) => number = () => 0, /** What is in it: one's own, but for a film. */ pours: () => Pour | null = pourNow) {
  const [ball, bit] = [new T.IcosahedronGeometry(0.34, 2), new T.IcosahedronGeometry(0.17, 0)]
  let glob: { o: T.Group; from: T.Vector3; to: T.Vector3; gone: number; at: Doorway; dial: Dial; color: string; scene: T.Object3D; skin: T.Material[] } | null = null
  let door: Open | null = null
  const star = new T.ShapeGeometry(new T.Shape(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; const r = i % 2 ? 1.1 : 2.3 + (i % 5) * 0.3; return new T.Vector2(Math.cos(a) * r, Math.sin(a) * r * 1.3) })))
  let stain: { o: T.Mesh; age: number } | null = null
  let closing: Open[] = []
  /** The first green one of one's own, while that plays. */
  let first: { s: Staged; at: Doorway; dial: Dial; color: string } | null = null
  function settle() {
    if (!first) return
    first.s.show(1e3, 1)
    first.s.clear()
    door = { at: first.at, o: first.s.o, frame: first.s.frame, age: 1, dial: first.dial, color: first.color }
    first = null
  }
  let drops: { o: T.Object3D; v: T.Vector3; age: number; y: number; floor: number; /** Something that came along, and stays a while. */ is?: 'socks' | 'fish' }[] = []
  let was: V3 | null = null
  const paint = (c: string) => still(new T.MeshBasicMaterial({ color: c }))
  const scrap = (o: T.Object3D) => { o.removeFromParent(); o.traverse((c) => { if (c instanceof T.Mesh) (c.material as T.Material).dispose() }) }
  function shut() {
    if (!door) return
    door.o.open(false)
    closing.push(door)
    door = null
  }
  function splat(g: NonNullable<typeof glob>) {
    const [n, m] = [Math.sin(g.at.turn), Math.cos(g.at.turn)]
    // it hits flat, like paint, and the door opens out of that
    const flat = new T.Mesh(star, paint(g.color))
    flat.position.copy(g.to).add(new T.Vector3(n * 0.12, 0, m * 0.12))
    flat.rotation.y = g.at.turn
    flat.position.y += lift(g.to.x, g.to.z)
    g.scene.add(flat)
    stain = { o: flat, age: 0 }
    for (let i = 0; i < 16; i++) {
      const o = new T.Mesh(bit, paint(i % 4 ? g.color : '#ffffff'))
      const a = (i / 16) * Math.PI * 2
      o.position.copy(g.to)
      g.scene.add(o)
      // out to all sides along the door, and a little towards whoever shot it
      const out = 7 + (i % 5) * 2.4
      drops.push({ o, v: new T.Vector3(Math.cos(a) * out * m + n * 5, Math.sin(a) * out + 4, -Math.cos(a) * out * n + m * 5), age: 0, y: g.to.y, floor: g.at.y })
    }
    const is = trim('drops') as 'socks' | 'fish' | null
    for (let i = 0; is && i < 7; i++) {
      const o = dropOf(is, i)
      const a = ((i + 0.5) / 7) * Math.PI
      o.position.copy(g.to)
      o.rotation.set(i, i * 2.1, i * 0.7)
      g.scene.add(o)
      drops.push({ o, is, v: new T.Vector3(Math.cos(a) * 5 * m + n * (5 + (i % 3) * 2), 5 + (i % 4) * 2.2, -Math.cos(a) * 5 * n + m * (5 + (i % 3) * 2)), age: -i * 0.09, y: g.to.y, floor: g.at.y })
    }
  }
  /** One moment of a sock, which stays where it fell, or of a fish, which has somewhere to be. */
  function fallen(p: (typeof drops)[number], seconds: number) {
    p.o.visible = p.age > 0
    if (p.age < 0) return true
    p.v.y -= 30 * seconds
    p.o.position.addScaledVector(p.v, seconds)
    p.y += p.v.y * seconds
    const low = p.floor + 0.24
    if (p.y > low) { p.o.rotation.x += seconds * 5; p.o.rotation.z += seconds * 3 }
    else {
      p.y = low
      const hops = p.is === 'fish' && p.age < 7
      const way = Math.atan2(p.v.x, p.v.z) + (Math.random() - 0.5) * 1.4
      if (hops) p.v.set(Math.sin(way) * 3.4, 6 + Math.random() * 3, Math.cos(way) * 3.4)
      else p.v.set(0, 0, 0)
      // flat on its side
      p.o.rotation.set(0, hops ? way + Math.PI : p.o.rotation.y, p.is === 'fish' ? 1.4 : 1.5)
    }
    p.o.position.y = p.y + lift(p.o.position.x, p.o.position.z)
    p.o.scale.setScalar(Math.max(0.001, Math.min(1, p.age * 6, (9 - p.age) / 0.6)))
    return p.age < 9 || (scrapped(p.o), false)
  }
  return {
    /** Lets one go. tip: where the end of the gun is, as it is drawn. Says whether there was anything in it. */
    shoot(scene: T.Object3D, { from, feet, yaw, pitch, tip }: { from: V3; feet: number; yaw: number; pitch: number; tip: T.Vector3 }, place: Place): boolean {
      const pour = pours()
      if (!pour) return sound.blast('safe'), false
      if (glob || first) return true
      const at = doorway(from, feet, yaw, pitch, place)
      const aims = dial()
      const begun = pour.fluid === 'green' && unseen('own-green') && wants(story(), 'opened') && film(ownGreen(at, {
        bursts: () => sound.goo('splat'),
        gathers: () => sound.warp('charge'),
        opens: () => (sound.warp('drop'), sing()),
        settles: settle,
      }))
      if (begun) {
        shut()
        const from = tip.clone()
        from.y -= lift(tip.x, tip.z)
        first = { s: stage({ scene, at, color: pour.color, edge: trim('edge'), from, lift, large: LARGE }), at, dial: aims, color: pour.color }
        first.s.show(0, 0)
        scene.add(first.s.frame)
        sound.goo('shot')
        return true
      }
      const skin = [paint(pour.color), paint('#ffffff')]
      const o = new T.Group().add(new T.Mesh(ball, skin[0]), new T.Mesh(ball, skin[1]))
      o.children[1].scale.setScalar(0.5)
      o.children[1].position.set(0.12, 0.16, 0.12)
      // a tail that thins out, behind it
      const way = new T.Vector3(at.x, at.y + 3.6, at.z).sub(tip).normalize()
      for (let i = 1; i < 5; i++) { const d = new T.Mesh(ball, skin[i % 3 ? 0 : 1]); d.position.copy(way).multiplyScalar(-i * 0.42); d.scale.setScalar(0.8 - i * 0.15); o.add(d) }
      const start = tip.clone()
      start.y -= lift(from[0], from[2])
      o.position.copy(tip)
      o.scale.setScalar(0.07)
      scene.add(o)
      glob = { o, from: start, to: new T.Vector3(at.x, at.y + 3.6, at.z), gone: 0, at, dial: dial(), color: pour.color, scene, skin }
      sound.goo('shot')
      return true
    },
    /** One moment. who: the feet of whoever could walk into it, or nobody. Gives the door somebody has just gone into. */
    tick(seconds: number, who: V3 | null): { dial: Dial; color: string } | null {
      if (first) {
        const t = timeOf('own-green')
        if (t === null) settle()
        else first.s.show(t, passing('own-green', seconds))
      }
      if (glob) {
        const g = glob
        const far = g.from.distanceTo(g.to)
        g.gone += PACE * seconds
        const k = Math.min(1, g.gone / Math.max(0.1, far))
        g.o.position.lerpVectors(g.from, g.to, k)
        // it is heavy, and it wobbles
        g.o.position.y += Math.sin(k * Math.PI) * far * 0.03 + lift(g.o.position.x, g.o.position.z)
        const w = Math.sin(g.gone * 0.9) * 0.22
        // it swells on the way: right in front of one's eyes it would be all there is to see
        g.o.scale.set(1 + w, 1 - w, 1 + w).multiplyScalar(Math.min(1, 0.07 + g.gone / 11))
        if (k >= 1) {
          scrap(g.o)
          shut()
          const o = buildDoor(g.color, trim('edge'))
          const frame = new T.Group().add(o.root)
          frame.scale.setScalar(LARGE)
          frame.rotation.y = g.at.turn
          g.scene.add(frame)
          door = { at: g.at, o, frame, age: 0, dial: g.dial, color: g.color }
          splat(g)
          sound.goo('splat')
          sing()
          glob = null
        }
      }
      if (stain) {
        const k = (stain.age += seconds) / 0.3
        stain.o.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, k) * Math.PI)))
        if (k >= 1) scrap(stain.o), (stain = null)
      }
      for (const d of door ? [door, ...closing] : closing) {
        d.age += seconds
        d.o.tick(seconds)
        d.frame.position.set(d.at.x, d.at.y + lift(d.at.x, d.at.z), d.at.z)
      }
      closing = closing.filter((d) => !d.o.gone() || (d.o.dispose(), d.frame.removeFromParent(), false))
      drops = drops.filter((p) => {
        p.age += seconds
        if (p.is) return fallen(p, seconds)
        p.v.y -= 30 * seconds
        p.o.position.addScaledVector(p.v, seconds)
        p.y += p.v.y * seconds
        // what falls onto the ground lies there as a flat drop until it is gone
        if (p.y < p.floor + 0.06) { p.y = p.floor + 0.06; p.v.set(0, 0, 0); p.o.scale.y = 0.25 }
        p.o.position.y = p.y + lift(p.o.position.x, p.o.position.z)
        const k = Math.min(1, (1.5 - p.age) / 0.4)
        p.o.scale.x = p.o.scale.z = Math.max(0.001, k)
        return p.age < 1.5 || (scrap(p.o), false)
      })
      const before = was
      was = who
      if (!door) return null
      if (door.age > STAYS) return shut(), null
      if (!who || !before || door.age < 0.35 || !entered(door.at, before, who)) return null
      const { dial: d, color } = door
      // one that asks where to stays: whoever closes the map again still has it, right behind them
      if (d.to !== 'ask') shut()
      else door.age = 1
      return { dial: d, color }
    },
    /** Closes the one there is, or stops the one on its way. Says whether there was any. */
    cancel(): boolean {
      if (!door && !glob) return false
      if (glob) scrap(glob.o), (glob = null)
      if (door) sound.goo('pop')
      shut()
      return true
    },
    /** The middle of the world has moved. */
    shift([x, z]: readonly [number, number]) {
      for (const d of door ? [door, ...closing] : closing) { d.at.x -= x; d.at.z -= z }
      for (const p of drops) { p.o.position.x -= x; p.o.position.z -= z }
      if (stain) { stain.o.position.x -= x; stain.o.position.z -= z }
      if (first) { first.at.x -= x; first.at.z -= z; first.s.shift(x, z) }
      if (glob) { glob.at.x -= x; glob.at.z -= z; for (const v of [glob.from, glob.to]) { v.x -= x; v.z -= z } }
      was = null
    },
    /** For whoever looks after it while this is being built. */
    state: () => ({ door: door && { ...door.at, age: door.age, to: door.dial.name, color: door.color }, flying: !!glob }),
    /** Whoever leaves a place leaves its doors there. */
    clear() {
      settle()
      if (glob) scrap(glob.o)
      if (stain) scrap(stain.o)
      stain = null
      for (const d of door ? [door, ...closing] : closing) { d.o.dispose(); d.frame.removeFromParent() }
      for (const p of drops) (p.is ? scrapped : scrap)(p.o)
      ;[glob, door, closing, drops, was] = [null, null, [], [], null]
    },
    dispose() { this.clear(); ball.dispose(); bit.dispose(); star.dispose() },
  }
}
