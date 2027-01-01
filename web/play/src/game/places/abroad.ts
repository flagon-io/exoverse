/** Where they come from, the plain way: a landmark, a few who live there, and something to read. A world that got a town of its own has its own file next to this one, and its name in towns.ts. */
import { called } from '@/rules/space/systems'
import { homeOf, nativesOf, tiesOf } from '@/rules/lore'
import { smallTalk } from '@/rules/lore/talk'
import { peopleOf } from '@/rules/people/peoples'
import { dice } from '@/rules/base/rough'
import { stranger } from '@/scene/people/aliens'
import { Solid } from '@/engine/paint/solid'
import type { Around, Stage } from './towns'
import { letter, Pile, type Draw } from '@/scene/kit/kit'
import { Mark, MARKS } from '@/scene/kit/marks'
import { TELLING } from './tellers'

/** How far off the landmark stands. */
const AT = -104
export const abroad = (id: string) => (s: Stage, around: Around) => {
  const home = homeOf(id)!
  const roll = dice([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 11) % 99_991)
  const ground = 'ground' in home ? home.ground : '#cfc6b4'
  const lit = new Solid()
  let made: Mark | null = null
  const draw: Draw = (q) => { made = new Mark(q, lit, ground); MARKS[id](made) }
  const high = s.high(0, AT)
  new Pile().put(draw, 0, high, AT).build(s.root, { far: [700, 4000] })
  const shining = lit.arrays()
  if (shining.points.length) new Pile().put({ q: shining, fine: new Float32Array(0) }, 0, high, AT).build(s.root, { lit: true })
  const { blocks, signs } = made as unknown as Mark
  for (const b of blocks) s.walls.push({ x: b.x, z: b.z + AT, w: b.w, d: b.d, high: high + b.high, turn: 0 })
  if (signs.length) letter(s.root, signs.map((o) => ({ ...o, at: [o.at[0], o.at[1] + high, o.at[2] + AT] })))
  // those who live there, and now and then somebody who came to see them
  const natives = nativesOf(id)
  const friend = natives.flatMap((k) => tiesOf(k.id)).filter((t) => t.how === 'friends' && !natives.some((k) => k.id === t.with)).map((t) => t.with)
  const cast = natives.length ? [...Array.from({ length: 6 }, (_, i) => ({ who: natives[i % natives.length].id, kind: ['adult', 'elder', undefined, 'child', undefined, undefined][i] })), ...(friend.length ? [{ who: friend[Math.floor(roll() * friend.length)], kind: undefined }] : [])] : [{ who: 'hulk' as const, kind: 'elder' }]
  cast.forEach(({ who, kind }, i) => {
    const alien = stranger(Math.floor(roll() * 90_000), { species: who, kind })
    const side = i % 2 ? 1 : -1
    const [x, z] = [side * (11 + roll() * 26), -12 - i * 9 - roll() * 5]
    alien.root.position.set(x, s.high(x, z), z)
    alien.root.rotation.y = side * 1.2
    s.root.add(alien.root)
    const job = peopleOf(who)!.kinds.find((k) => k.id === alien.kind)!.name
    s.folk.push({ alien, who, name: `${called(roll)}, ${job.charAt(0).toLowerCase()}${job.slice(1)}`, lines: smallTalk(who, id, Math.floor(roll() * 1000)), x, z, home: [x, z], roam: 5 + roll() * 5, to: [x, z], wait: roll() * 6, said: -1, talk: 0, pace: 0 })
  })
  TELLING[id]?.(s, around)
}
