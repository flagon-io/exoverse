/**
 * The funnel in a pipe into the ring. Blue runs through it, as long as nobody puts in anything else. Something that one would rather keep turns it red, the ring goes
 * red as well, and from then on red has a tube and a tap like all the others (tubes.ts). What the story wants of it is in rules/lab/labstop.ts.
 */
import * as T from 'three'
import { FUNNEL } from '@/rules/lab/labstop'
import { past, type Story, wants } from '@/rules/story/story'
import { story } from '@/state/story'
import { bar, thing } from '@/scene/space/surface'
import { type Around, lit, pick, type Stage } from '@/game/places/towns'
import { box, paint, say } from '@/scene/kit/kit'

export const RED = '#e8384f'
const BLUE = '#46b4ff'
const [GLASS, PIPE, BLACK, WOOD] = ['#cfe3ea', '#eef0ea', '#1d2422', '#a87a55'].map(paint)
/** Whether there is red to be had: for whoever has made it. */
export const hasRed = (s: Story) => past(s, 'red')
/** Something to do that is only there while it makes sense. */
const only = (s: Stage, when: () => boolean, act: Parameters<Stage['act']>) => {
  s.act(...act)
  const it = s.acts.pop()!
  s.turns.push(() => { const [n, on] = [s.acts.indexOf(it), when()]; if (on && n < 0) s.acts.push(it); else if (!on && n >= 0) s.acts.splice(n, 1) })
}

/** first: what happens as soon as there is red. wet: whether it runs into the ring right now. */
export function startFunnel(s: Stage, { sound }: Pick<Around, 'sound'>, { first, wet }: { first: () => void; wet: () => boolean }) {
  const { x, z } = FUNNEL
  s.put(thing((q) => {
    box(q, -1.1, 0, -1.1, 2.2, 0.5, 2.2, WOOD)
    // three legs hold a glass with a wide mouth, and out of its bottom goes the pipe
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; bar(q, [Math.cos(a) * 0.95, 0.5, Math.sin(a) * 0.95], [Math.cos(a) * 0.72, 1.9, Math.sin(a) * 0.72], 0.12, BLACK) }
    q.add(new T.TorusGeometry(0.88, 0.09, 6, 24).rotateX(Math.PI / 2).translate(0, 1.55, 0), BLACK, 60)
    q.add(new T.LatheGeometry(([[0.2, 1.05], [0.24, 1.3], [0.78, 1.6], [0.86, 1.9], [0.62, 2.2], [0.4, 2.36], [0.82, 2.8], [0.74, 2.8], [0.32, 2.36], [0.54, 2.2], [0.78, 1.9]] as const).map(([u, v]) => new T.Vector2(u, v)), 22), GLASS, 40)
    q.add(new T.CylinderGeometry(0.3, 0.3, 0.7, 14).translate(0, 0.85, 0), PIPE, 40)
    q.add(new T.CylinderGeometry(0.38, 0.38, 0.22, 14).translate(0, 1.15, 0), BLACK, 60)
  }), x, z)
  const fill = (c: string) => { const o = lit((q) => { q.add(new T.CylinderGeometry(0.885, 0.85, 0.34, 22, 1, true).translate(0, 1.78, 0), paint(c), 60); q.add(new T.CylinderGeometry(0.33, 0.33, 0.05, 18).translate(0, 2.42, 0), paint(c), 60) }); o.position.set(x, 0, z); s.root.add(o); return o }
  const [blue, dark] = [fill(BLUE), fill(RED)]
  s.wall(x, z, 2.2, 2.2, 2.8)

  const due = () => ['red:blue', 'leave'].some((on) => wants(story(), on))
  only(s, () => !due(), [x, z + 1.8, 3, () => (!hasRed(story()) ? 'A funnel, in a pipe to the ring' : wet() ? 'It runs red, all the way to the ring' : 'The funnel. The red has a tap of its own by now'), () => {
    sound.tock(0.3)
    say(pick(hasRed(story()) ? ['It smells of pennies', 'You look into it. It would take something else as well. It would take anything'] : ['Whatever goes in here ends up in the ring. You keep your sleeves out of it', 'A funnel, a pipe, and black joints. It has been put together by somebody who had been to a hardware store', 'Under it says: ONE COLOR AT A TIME']))
  }])
  let was = hasRed(story())
  s.turns.push(() => {
    const is = hasRed(story())
    if (is && !was) {
      was = true
      sound.pour()
      // it takes a moment to get through the pipe
      s.later(1.2, first)
    }
    blue.visible = !is && (story().at.red?.[0] ?? 0) > 0
    dark.visible = is
  })
}
