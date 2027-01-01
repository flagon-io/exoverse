/** What comes of finding something that a season has left lying around. The server has the same in internal/story/seasons.go. */
import { dayOf } from '../story/money'
import { BOUTIQUE, wear } from '../things/boutiques'
import type { Story } from '../story/story'
import { A_DAY, FOUND_AT, PAYS, SEASONS, seasonSomewhere } from './calendar'

/** What has been found of that season so far, and where today. */
export const foundOf = (s: Story, of: string, now: number) => {
  const same = s.season.of === of
  return { all: same ? s.season.all : 0, spots: same && s.season.day === dayOf(now) ? s.season.spots : [] }
}
/** now: in seconds. */
export function find(s: Story, id: string, spot: string, now: number): Story | null {
  const of = seasonSomewhere(id, now)
  if (!of || !s.begun || !FOUND_AT.test(spot)) return null
  const { all, spots } = foundOf(s, of, now)
  if (spots.includes(spot) || spots.length >= A_DAY) return null
  let next: Story = { ...s, cash: s.cash + PAYS, season: { of, all: all + 1, day: dayOf(now), spots: [...spots, spot] }, tally: { ...s.tally, finds: (s.tally.finds ?? 0) + 1 } }
  const gift = SEASONS.find((o) => o.id === id)!.gifts.find(([many]) => many === all + 1)?.[1]
  if (gift && BOUTIQUE[gift] && !next.bought.includes(gift)) next = wear({ ...next, bought: [...next.bought, gift] }, gift, true) ?? next
  return next
}
/** What comes next, and how many of them it still takes. */
export const giftAfter = (id: string, all: number) => { const g = SEASONS.find((o) => o.id === id)?.gifts.find(([many]) => many > all); return g && { left: g[0] - all, what: g[1] } }
