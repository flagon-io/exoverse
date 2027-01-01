import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AGES, ageOf, bodyIdOf, FACTIONS, FIRST, homeOf, HOMES, KIN, KNOWN, nativesOf, NOW, QUESTIONS, READINGS, REGIONS, regionOf, STARS, TIES, tiesOf } from '../lore'
import { PEOPLES } from '../people/peoples'
import { body, POCKET_SITES, SITES } from '../space/planets'

const DOC = readFileSync(new URL('../../../../../docs/lore.md', import.meta.url), 'utf8')
const all = { AGES, FACTIONS, HOMES, KIN, KNOWN, QUESTIONS, READINGS, REGIONS, STARS, TIES }
const texts = (o: unknown): string[] => (typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(texts) : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : [])

describe('the lore', () => {
  it('has something about every people, and nothing left blank', () => {
    expect(KIN.map((k) => k.id).sort()).toEqual(PEOPLES.map((p) => p.id).sort())
    for (const t of texts(all)) expect(t.trim(), t).not.toBe('')
  })
  it('gives everybody a home that is there', () => {
    for (const k of KIN) expect(homeOf(k.home), `${k.id}: ${k.home}`).toBeDefined()
    for (const h of KNOWN) expect([...SITES, ...POCKET_SITES].some((s) => s.id === h.site), h.id).toBe(true)
    // somebody lives on each of them, but for the one that was moved away and the one that has no floor
    for (const h of HOMES) if (!['tilt', 'bellow'].includes(h.id)) expect(nativesOf(h.id).length, h.id).toBeGreaterThan(0)
    for (const h of HOMES) expect(!!h.spot, h.id).toBe(h.kind !== 'gas')
    for (const s of STARS) expect(HOMES.some((h) => h.star === s.id), s.id).toBe(true)
    for (const r of REGIONS) expect(KIN.some((k) => regionOf(k.home) === r.id), r.id).toBe(true)
  })
  it('has each of the worlds in the sky, by its number', () => {
    expect(new Set(HOMES.map((h) => bodyIdOf(h.id))).size).toBe(HOMES.length)
    for (const h of HOMES) {
      const b = body(bodyIdOf(h.id) as `x${string}`)
      expect(b?.name, h.id).toBe(h.name)
      expect(b.world?.kind, h.id).toBe(h.kind)
      expect(!!b.gravity, h.id).toBe(h.kind !== 'gas')
      if (h.spot) expect(SITES.find((s) => s.on === b.id), h.id).toMatchObject({ id: h.id, name: h.spot.name, town: true })
    }
    expect(bodyIdOf('vesper')).toBe(`x${FIRST}b`)
  })
  it('has friends and grudges that are known to both, and each pair once', () => {
    const pairs = TIES.map((t) => [t.a, t.b].sort().join())
    for (const t of TIES) expect(t.a, t.why).not.toBe(t.b)
    expect(pairs.filter((p, i) => pairs.indexOf(p) !== i)).toEqual([])
    const alone = KIN.flatMap((k) => (['friends', 'grudge'] as const).filter((how) => !tiesOf(k.id).some((t) => t.how === how)).map((how) => `${k.id} has no ${how}`))
    expect(alone).toEqual([])
  })
  it('keeps to the calendar', () => {
    AGES.forEach((a, i) => { expect(a.from, a.id).toBeLessThan(a.to); if (i) expect(a.from, a.id).toBe(AGES[i - 1].to) })
    expect(AGES.at(-1)!.to).toBe(NOW)
    for (const k of KIN) {
      expect(k.year, k.id).toBeLessThanOrEqual(NOW)
      // nobody did anything before they were who they are
      expect(AGES.findIndex((a) => a.id === k.since), k.id).toBeLessThanOrEqual(AGES.indexOf(ageOf(k.year)))
      // nor is a year from the future mentioned anywhere
      for (const t of texts(k)) for (const y of t.match(/\b[34]\d{3}\b/g) ?? []) expect(+y, t).toBeLessThanOrEqual(NOW)
    }
    // the same ages as in the book
    AGES.forEach((a, i) => expect(DOC, a.name).toMatch(new RegExp(`### ${i + 1}\\. ${a.name} \\(`)))
  })
  it('has nobody and nowhere that is called “The” something', () => {
    for (const n of [...PEOPLES.flatMap((p) => [p.one, p.name]), ...HOMES.flatMap((h) => [h.name, h.spot?.name ?? '']), ...KNOWN.flatMap((h) => [h.name, h.spot.name]), ...STARS.map((s) => s.name), ...REGIONS.map((r) => r.name), ...FACTIONS.map((f) => f.name)]) expect(n).not.toMatch(/^the\b/i)
    const names = [...HOMES.map((h) => h.name), ...KNOWN.map((h) => h.name), ...STARS.map((s) => s.name), ...REGIONS.map((r) => r.name)]
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  })
  it('borrows no word from somebody else’s universe', () => {
    const theirs = /\b(azeroth|draenor|orcs?|murlocs?|tauren|horde|night el(f|ves)|naaru|titans|jedi|sith|wookiees?|ewoks?|tatooine|hutts?|droids?|the force|death star|vulcans?|klingons?|romulans?|borg|starfleet|federation|tribbles?|vogons?|magrathea|betelgeuse|zaphod|babel fish|forty-two|gallifrey\w*|daleks?|cybermen|tardis|time lords?|sonic|gazorpazorp\w*|squanch\w*|meeseeks|plumbus|portal fluid|schwifty|gek|korvax|vy.keen|sentinels?|asgard|chitauri|kree|skrulls?|hobbits?|mordor|elvish|gondor|hogwarts|muggles?|xenomorphs?|reapers|asari|krogan|turian|zerg|protoss|arrakis|sandworms?|fremen|narnia|elevensies)\b/i
    for (const t of [...texts(all), ...texts(PEOPLES), ...DOC.split('\n')]) expect(t.match(theirs)?.[0], t.slice(0, 80)).toBeUndefined()
  })
  it('has a reading for each place, by somebody, and short', () => {
    expect(new Set(READINGS.map((r) => r.id)).size).toBe(READINGS.length)
    for (const r of READINGS) {
      expect(homeOf(r.at) ?? SITES.find((s) => s.id === r.at), r.id).toBeDefined()
      expect(r.text.length, r.id).toBeLessThan(420)
    }
    for (const h of [...HOMES.filter((o) => o.spot), ...KNOWN]) expect(READINGS.some((r) => r.id === h.id && !r.clue), h.id).toBe(true)
  })
  it('knows each clue that the book promises, and tells no answers', () => {
    const promised = [...DOC.matchAll(/^\*Clues:\*(.*)$/gm)].flatMap((m) => [...m[1].matchAll(/`(\w+)`/g)].map((n) => n[1]))
    expect(promised.length).toBeGreaterThan(9)
    expect(READINGS.filter((r) => r.clue).map((r) => r.id).sort()).toEqual([...new Set(promised)].sort())
    for (const { id } of QUESTIONS) expect(READINGS.some((r) => r.clue === id), id).toBe(true)
    // whoever went for milk has a name in the book, and only there
    for (const t of texts(all)) expect(t).not.toMatch(/harrow|\bdim\b/i)
  })
  it('says nothing that gives the story away where the site can see it', () => {
    for (const t of texts({ AGES, FACTIONS, HOMES, KIN, KNOWN, REGIONS, STARS, TIES })) expect(t.match(/\b(heels?|claim ticket|slip of paper|oddium|84)\b/i)?.[0], t).toBeUndefined()
  })
  it('lets Haggelins swap, and never makes them greedy', () => {
    const say = (t: string) => /\b(money|price|sell|sold|sale|gold|coins?|greed\w*|cheat\w*|interest|loan|lease|debt|profit|secret\w*|nose)\b/i.exec(t)?.[0]
    for (const t of [...texts(KIN.find((k) => k.id === 'goblin')), ...texts(tiesOf('goblin')), ...texts(homeOf('pinch')), ...texts(FACTIONS.find((f) => f.id === 'pinch')), READINGS.find((r) => r.id === 'pinch')!.text]) expect(say(t), t).toBeUndefined()
  })
})
