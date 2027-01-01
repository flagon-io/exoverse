/**
 * Every universe as it looks from outside, and what they all float in. Each is a thing of its own (universes/*.ts), one long from its middle, and stands
 * where it is: a similar picture of the real one, small enough to be drawn. It is built when somebody first gets far enough to see it.
 */
import * as T from 'three'
import { EDGE } from '@/rules/space/beyond'
import { UNIVERSES } from '@/rules/universes/culdesac'
import type { BodyId, V3 } from '@/rules/space/planets'
import { buildCandy } from '@/universes/sugarfall/outside'
import { buildDraft } from '@/universes/draft/outside'
import { buildExo } from '@/universes/exo/outside'
import { type Shared, shared, type Universal } from '@/universes/outside/kit'
import { buildOurs } from '@/universes/outside/ours'
import { buildPlaza } from '@/universes/plaza/outside'
import { buildVoid } from '@/universes/outside/void'
import { buildWorks } from '@/universes/outside/works'

/** What is drawn for as much as our own universe is wide from its middle to its edge. The furthest corner of the cul-de-sac is still short of where the eyes stop. */
export const UNIT = 6500
const MAKE: Partial<Record<BodyId, (u: Shared) => Universal>> = { earth: buildOurs, plaza: buildPlaza, candy: buildCandy, draft: buildDraft, exo: buildExo, offkey: buildWorks('offkey'), checkout: buildWorks('checkout'), onfoot: buildWorks('onfoot'), yours: buildWorks('yours') }
/** How each of them is turned from the way that it would look at us, in radians. */
const TURNS: Partial<Record<BodyId, V3>> = { plaza: [-0.42, 0.75, 0.2], candy: [0.12, 0.35, 0.1], draft: [0.05, -0.5, 0], exo: [0, 0, 0.2], offkey: [0.12, -0.36, -0.16], checkout: [0.16, -0.3, 0.06], onfoot: [0.1, -0.28, 0], yours: [0.14, -0.4, 0.08] }
const ss = T.MathUtils.smoothstep

/** How far over the middle of one its name goes, as an angle, from so many kilometers off: over the top of it, but still in the picture. */
export const brim = (id: BodyId, far: number) => { const { wide } = UNIVERSES.find((u) => u.id === id)!; return Math.min(0.36, Math.asin(Math.min(1, wide / far))) * ss(far / wide, 0.5, 1.1) }

/** but: those that are left out, for a picture that shouldn't give one away. */
export function buildUniverses(but: BodyId[] = []) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const root = new T.Group()
  const sun = new T.Vector3()
  const all = UNIVERSES.filter((b) => !but.includes(b.id)).map((b) => {
    const [u, at] = [shared(), new T.Vector3(...b.middle.map((v) => v / EDGE) as V3)]
    const turn = new T.Quaternion()
    if (at.lengthSq()) turn.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), at, new T.Vector3(0, 1, 0))).multiply(new T.Quaternion().setFromEuler(new T.Euler(...(TURNS[b.id] ?? [0, 0, 0]))))
    // each is lit from where it looks best
    if (b.id === 'earth') u.hot.value.set('#8a6bff')
    u.sun.value.copy(sun.set(-0.5, 0.62, 0.6).normalize().applyQuaternion(turn))
    return { ...b, at, big: b.wide / EDGE, turn, back: turn.clone().invert(), u, made: null as Universal | null }
  })
  let sea: ReturnType<typeof buildVoid> | null = null
  let time = 0
  const make = (b: (typeof all)[number]) => {
    b.made = MAKE[b.id]?.(b.u) ?? null
    if (!b.made) return
    b.made.root.quaternion.copy(b.turn)
    b.made.root.visible = false
    root.add(b.made.root)
  }
  const makeSea = () => root.add((sea = buildVoid(all.map(({ at, big }) => ({ at, wide: big })), 55_000)).root)
  const [from, rel, eye] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  return {
    root,
    /** Builds all of it now, for whoever can't wait. */
    ready() { if (!sea) makeSea(); for (const b of all) if (!b.made) make(b) },
    /** at: where one is, in kilometers. tall: pixels from the top of the screen to its foot, at a lens of a right angle. hush: how much of all that is out of sight, for whoever is in one of our galaxies. Says how far one is out of everything there is: 0 in a universe, and 1 between them. */
    set(at: V3, eyes: T.Vector3, seconds: number, tall = 900, hush = 0) {
      root.visible = Math.hypot(...at) > EDGE * 0.003
      if (!root.visible) return 0
      time += calm.matches ? 0 : seconds
      from.set(at[0] / EDGE, at[1] / EDGE, at[2] / EDGE)
      const outs = all.map((b) => from.distanceTo(b.at) / b.big)
      const outside = ss(Math.min(...outs), 0.55, 1.15) * (1 - hush)
      // one of them at a time, or the picture would stand still for a moment
      const next = all.find((b) => !b.made && MAKE[b.id])
      if (!sea) makeSea()
      else if (next) make(next)
      sea?.set(eyes, from, UNIT, outside, time, tall)
      all.forEach((b, i) => {
        const made = b.made
        if (!made) return
        const [out, home] = [outs[i], b.id === 'earth']
        const within = Math.min(...outs.filter((_, j) => j !== i))
        // ours comes together around whoever leaves it. The others can't be seen from inside of one
        const seen = (home ? ss(out, 0.02, 0.14) : 1) * ss(within, 0.6, 1.1) * (1 - hush)
        // it opens before one gets there, and closes behind whoever leaves
        const cut = home ? 0.05 + 0.3 * (1 - ss(out, 0.1, 0.5)) : 0.05 + 0.45 * (1 - ss(out, 0.6, 1.25)) + 1.6 * (1 - ss(out, 0.05, 0.6))
        made.root.visible = seen > 0.004 && cut < out + 1
        if (!made.root.visible) return
        const { u } = b
        rel.copy(b.at).sub(from).multiplyScalar(UNIT)
        made.root.position.copy(eyes).add(rel)
        made.root.scale.setScalar(UNIT * b.big)
        ;[u.time.value, u.out_.value, u.unit.value, u.cut.value, u.veil.value, u.tall.value] = [time, out, UNIT * b.big, cut, 1 - seen, tall]
        made.tick({ time, out, eye: eye.copy(rel).negate().normalize().applyQuaternion(b.back) })
      })
      return outside
    },
    dispose() { sea?.dispose(); for (const b of all) b.made?.dispose() },
  }
}
