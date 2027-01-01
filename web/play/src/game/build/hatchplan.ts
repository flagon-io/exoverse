/** The hatch on the board of the Editor, in the home one lives in: it is moved there like a piece of furniture, and kept with the story and not with the furniture. */
import { useEffect, useMemo, useState } from 'react'
import { bared, digging } from '@/rules/home/dig'
import { lockersOf, wayDown } from '@/rules/home/hatch'
import type { House } from '@/rules/home/house'
import type { Item, Rules } from '@/rules/home/layout'
import type { Point } from '@/rules/home/plan'
import type { Drawn, Placed } from '@/rules/story/story'
import { homeId } from '@/scene/homes/around'
import { opens } from '@/game/lab/hatchgate'
import { god } from '@/state/god'
import { deed, useStory } from '@/state/story'

/** What the hatch is called among the things on the board. */
export const HATCH = 'the hatch'
const two = (n: number) => Math.round(n * 100) / 100
/** One on a wall is shown on the floor in front of that wall, and stays on it until somebody moves it here: then it goes on the floor. */
const before = (d: Placed): Drawn => { const a = (d.turn * Math.PI) / 180; return { x: two(d.x - Math.sin(a) * 1.9), y: d.y, z: two(d.z + Math.cos(a) * 1.9), turn: d.turn } }
const lay = (i: Drawn) => !!deed({ do: 'hatch', home: 'house', x: two(i.x), y: two(i.y), z: two(i.z), turn: two(((i.turn % 360) + 360) % 360) })

export function useHatch(/** It is the home one lives in, on the lot this world is laid out from. */ mine: boolean, house: House, all: Item[], rules: Rules, lot: Point[] | null) {
  const s = useStory()
  const on = mine && homeId() === 'house' && opens(s)
  const put = s.hatch.house
  // where there is no room for it, it only stands for as long as somebody works on it
  const [held, hold] = useState<Item | null>(null)
  const dig = useMemo(() => {
    if (!on) return null
    const ground = lot ? { lot } : {}
    return digging(house, all, lockersOf(house, bared(all), wayDown(house, all, ground), ground).map((l) => l.item), ground)
  }, [on, house, all, lot])
  const items = useMemo(() => {
    if (!dig) return all
    const own = held ?? (put?.up ? before(put) : put ? dig.stands(put).at : god() ? dig.suggest().item : null)
    return own ? [...bared(all), { key: HATCH, kind: 'hatch', name: 'The hatch', w: 3.1, d: 3.1, h: 0.09, layer: held?.layer ?? (dig.layerOf(own)), x: own.x, y: own.y, z: own.z, turn: own.turn }] : bared(all)
  }, [dig, all, put, held])
  // what stood in its way has been moved
  useEffect(() => { if (held && dig && !dig.why(held) && lay(held)) hold(null) }, [held, dig])
  const hung = put?.up ? before(put) : null
  const own = useMemo((): Rules => (dig ? {
    ...rules,
    problem: (i, them) => (i.key === HATCH ? (hung && i.x === hung.x && i.z === hung.z && i.turn === hung.turn ? null : dig.why(i)) || null : rules.problem(i, them)),
    slide: (i, x, z) => (i.key === HATCH ? { ...i, x, z, y: dig.rest(x, z, i.layer) } : rules.slide(i, x, z)),
    land: (i, them) => (i.key === HATCH ? i : rules.land(i, them)),
  } : rules), [dig, rules, hung?.x, hung?.z, hung?.turn]) // eslint-disable-line react-hooks/exhaustive-deps -- it is made anew every time
  return {
    items, rules: own,
    /** Takes a change if it is about the hatch, and nothing else. */
    take(i: Item): boolean {
      if (i.key !== HATCH || !dig) return false
      hold(!dig.why(i) && lay(i) ? null : i)
      return true
    },
  }
}
