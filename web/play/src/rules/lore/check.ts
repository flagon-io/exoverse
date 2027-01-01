/** What can be wrong with the lore, said so that whoever wrote it can put it right, and where there is room for more. */
import { POCKET_SITES, SITES } from '../space/planets'
import { type Entry, isRef, type Ref } from './format'
import { byHand } from './links'
import { known, tiesFor } from './whole'

export const NOW_SB = 300_012
/** Words that nothing open may have in it, and why. The answers themselves are in docs/lore.md. */
const SPOILERS: [RegExp, string][] = [
  [/\b(socks?|heels?)\b/i, 'it belongs to the end of the main story'],
  [/\b(claim ticket|half (of )?a ticket|not picked up)\b/i, 'what the ticket is for stays in the game'],
  [/\b(exo|allhours)\b/i, 'nobody may read here where that is, or that somebody got there'],
  [/\bharrow\b/i, 'the name of the relief is an answer'],
  [/\b84\b|\beighty-four\b/i, 'the number is one of the questions, and its meaning an answer'],
  [/pells? [^.]{0,40}\b(are|were|is|was) (still )?(walking|in the middle)|distance (that )?nobody walked/i, 'that is an answer from docs/lore.md'],
  [/\b(quests?|episodes?|the player|spoilers?)\b/i, 'these are pages about a world, and not about a game'],
]
/** Other people's universes. */
const THEIRS = /\b(azeroth|runeterra|demacia|noxus|piltover|zaun|ionia|draenor|orcs?|murlocs?|tauren|night el(f|ves)|naaru|jedi|sith|wookiees?|ewoks?|tatooine|hutts?|droids?|death star|vulcans?|klingons?|romulans?|borg|starfleet|tribbles?|vogons?|magrathea|betelgeuse|zaphod|babel fish|gallifrey\w*|daleks?|cybermen|tardis|time lords?|gazorpazorp\w*|squanch\w*|meeseeks|plumbus|portal fluid|schwifty|gek|korvax|vy.keen|asgard|chitauri|kree|skrulls?|hobbits?|mordor|gondor|hogwarts|muggles?|xenomorphs?|asari|krogan|turian|zerg|protoss|arrakis|sandworms?|fremen|narnia|cosmere|discworld|ankh|octarine)\b/i

const said = (e: Entry) => [e.name, e.line, e.text, ...Object.values(e.is), ...e.ties.map((t) => t.why), ...e.claims.map((t) => t.why)]
const year = (y: number) => (y < 0 ? `${-y} before the war ended` : `${y} after it`)

/** written: what came out of the files. all: that, and what the code knows. Empty where nothing is wrong. */
export function wrongIn(written: Entry[], all: Entry[]): string[] {
  const wrong: string[] = []
  const by = new Map(all.map((e) => [e.ref, e]))
  const code = new Set(known().map((e) => e.ref))
  const ages = all.filter((e) => e.kind === 'age').sort((a, b) => a.from! - b.from!)
  const ageAt = (y: number) => ages.find((a) => y >= a.from! && y < a.to!) ?? ages.at(-1)
  const since = new Map(all.filter((e) => e.kind === 'people').map((e) => [e.id, e.is.since]))
  const sites = new Set([...SITES, ...POCKET_SITES].map((s) => s.id))
  ages.forEach((a, i) => { if (i && ages[i - 1].to !== a.from) wrong.push(`age/${a.id}: it begins in ${a.from}, and the one before it ends in ${ages[i - 1].to}. They have to touch`) })

  const names = new Map<string, Ref>()
  for (const e of all) for (const n of [e.name, ...e.also]) {
    if (!n || e.kind === 'note') continue
    const had = names.get(n.toLowerCase())
    if (had && had !== e.ref) wrong.push(`${e.ref}: “${n}” is taken. ${had} is already called that`)
    names.set(n.toLowerCase(), e.ref)
    if (/^the\b/i.test(n) && !['age', 'event', 'thing', 'question', 'tale'].includes(e.kind)) wrong.push(`${e.ref}: “${n}” begins with “The”. Too much out there does already. Give it a name`)
  }
  const facts = new Map<string, [string, Ref]>()
  for (const e of written.filter((o) => o.state !== 'draft')) {
    const at = `content/lore/${e.ref}.md`
    const say = (t: string) => void wrong.push(`${at}: ${t}`)
    if (e.kind === 'people' && !code.has(e.ref) && !e.is.gone && !e.is.unmet) say('there is no such people in the game. A new one needs a body before it gets a page: see “Add a people” in docs/lore.md')
    if (e.kind === 'place' && !code.has(e.ref) && (!e.name || !e.line)) say('it is no world that the game knows, so it needs a “name” and a “line” of its own')
    // links
    const links = [...e.ties, ...e.claims].map((t) => t.to as string).concat(e.found, byHand([e.line, e.text, ...e.ties.map((t) => t.why), ...e.claims.map((t) => t.why)].join('\n')).map((l) => l.split('|')[0]))
    for (const l of new Set(links)) {
      const to = isRef(l) ? by.get(l) : undefined
      if (!to) { say(`it names ${l}, and there is no such thing`); continue }
      if (to.state === 'draft') say(`it names ${l}, which is only a draft`)
      else if (e.shown === 'open' && to.shown !== 'open' && !e.found.includes(to.ref)) say(`it is open to everybody and names ${l}, which is not`)
    }
    for (const [what, n] of Object.entries(Object.groupBy(e.ties, (t) => t.to))) if (n!.length > 1) say(`it is tied to ${what} twice. Say both in one line`)
    for (const t of e.ties) if (t.to === e.ref) say('it is tied to itself')
    for (const [k, r] of [['of', 'people'], ['home', 'place'], ['at', 'place'], ['question', 'question']] as const) {
      const v = e.is[k]
      if (v && !by.has(`${r}/${v}`)) say(`“${k}: ${v}”, and there is no ${r}/${v}`)
    }
    // when
    const [from, to] = [e.from, e.to ?? e.from]
    if (from !== undefined && to! < from) say(`it ends in ${to}, before it began in ${from}`)
    for (const y of [from, to, e.is.born, e.is.died].filter((v) => v !== undefined).map(Number)) if (y > NOW_SB) say(`${y} has not happened yet. It is ${NOW_SB}`)
    if (e.is.age) {
      const a = by.get(`age/${e.is.age}`)
      if (!a) say(`“age: ${e.is.age}”, and there is no such age. There are ${ages.map((o) => o.id).join(', ')}`)
      else if (from !== undefined && ageAt(from) !== a) say(`it says that it was in ${a.name}, but ${year(from)} is in ${ageAt(from)?.name}`)
    }
    for (const y of e.text.matchAll(/\b(\d{1,3}(?:,\d{3})|\d{1,6}) S\.B\./g)) if (+y[1].replace(',', '') > NOW_SB) say(`the text says ${y[0]}, which has not happened yet`)
    if (e.kind === 'who') {
      const [b, d] = [e.is.born, e.is.died].map((v) => (v === undefined ? undefined : +v))
      if (b !== undefined && d !== undefined && d < b) say(`they died in ${d}, before they were born`)
      // a people acts from the age on in which it became what it is
      const s = since.get(e.is.of) && by.get(`age/${since.get(e.is.of)}`)
      if (s && b !== undefined && b < s.from!) say(`born in ${b}, but there were no ${by.get(`people/${e.is.of}`)!.name} before ${s.from}`)
    }
    if ((e.kind === 'event' || e.kind === 'tale') && from !== undefined) for (const t of e.ties) {
      const o = by.get(t.to)
      if (!o || /^(Later|Afterwards|Long before)\b/.test(t.why)) continue
      const [b, d] = [o.is.born, o.is.died].map((v) => (v === undefined ? undefined : +v))
      if (o.kind === 'who' && b !== undefined && to! < b) say(`it was over in ${to}, and ${o.name} was born in ${b}. If that is meant, let the reason begin with “Later”`)
      if (o.kind === 'who' && d !== undefined && from > d) say(`it was in ${from}, and ${o.name} had died in ${d}. If that is meant, let the reason begin with “Long before”`)
      const s = o.kind === 'people' && by.get(`age/${o.is.since}`)
      if (s && to! < s.from!) say(`${o.name} had a part in it in ${from}, and there were none of them before ${s.from}`)
    }
    // what others say
    if (e.state === 'canon') for (const [k, v] of Object.entries(e.facts)) {
      const had = facts.get(k)
      if (had && had[0] !== v) say(`it says ${k} is ${v}, and ${had[1]} says ${had[0]}. One of them is wrong, or is a rumor and should say so`)
      if (!had) facts.set(k, [v, e.ref])
      if (!said(e).join('\n').toLowerCase().includes(v.toLowerCase())) say(`it states as a fact that ${k} is ${v}, and its text never says “${v}”`)
    }
    // words
    for (const t of said(e)) {
      if (e.shown === 'open') for (const [r, why] of SPOILERS) { const m = r.exec(t); if (m) say(`it is open to everybody and says “${m[0]}”: ${why}`) }
      const m = THEIRS.exec(t)
      if (m) say(`“${m[0]}” belongs to somebody else’s universe`)
    }
    // finding it
    if (!['note', 'age', 'side', 'place', 'people'].includes(e.kind) && !e.found.length) say('nobody can find it in the game. Say with “found” where one has to go, whom to talk to or what to read: any of them is enough')
    for (const f of e.found) { const o = by.get(f); if (o && !['place', 'people', 'note'].includes(o.kind)) say(`one finds something by going to a place, meeting a people or reading a note, and ${f} is none of those`); else if (o?.kind === 'place' && !sites.has(o.is.site ?? o.id)) say(`it is found at ${f}, where nobody can go`) }
    if (e.kind === 'note' && !sites.has(by.get(`place/${e.is.at}`)?.is.site ?? e.is.at)) say(`it hangs at ${e.is.at}, where nobody can go`)
    if (e.kind === 'note' && e.text.length > 420) say(`a note has at most 420 letters, and this has ${e.text.length}`)
    if (e.kind === 'question' && e.claims.length < 2) say('a question needs at least two who say different things')
    if (e.kind === 'tale') { const n = e.text.split(/\s+/).length; if (n < 600 || n > 1500) say(`a story has 600 to 1,500 words, and this has ${n}`) }
  }
  for (const [n, e] of Object.entries(Object.groupBy(written, (o) => o.ref))) if (e!.length > 1) wrong.push(`${n}: there are two files of it`)
  return wrong
}
/** Where there is room: none of it is wrong. */
export function gapsIn(all: Entry[]): { name: string; are: string[] }[] {
  const real = all.filter((e) => e.state !== 'draft')
  const of = (k: Entry['kind']) => real.filter((e) => e.kind === k)
  const tied = (e: Entry) => tiesFor(e.ref, real)
  const isIn = (e: Entry, kind: Entry['kind']) => tied(e).some((t) => t.to.startsWith(`${kind}/`))
  const names = (es: Entry[]) => es.map((e) => e.name)
  return [
    { name: 'Peoples in no story', are: names(of('people').filter((e) => !isIn(e, 'tale') && !of('tale').some((t) => [e.name, ...e.also].some((n) => t.text.includes(n)) || (t.is.by ?? '').includes(e.name)))) },
    { name: 'Peoples of whom one knows nobody by name', are: names(of('people').filter((e) => !of('who').some((w) => w.is.of === e.id))) },
    { name: 'Places nobody comes from', are: names(of('place').filter((e) => !isIn(e, 'people') && !of('who').some((w) => w.is.home === e.id))) },
    { name: 'Places with no more than their line', are: names(of('place').filter((e) => !e.text)) },
    { name: 'Characters with no rival and no debt', are: names(of('who').filter((e) => !tied(e).some((t) => t.how === 'grudge' || t.how === 'debt'))) },
    { name: 'Ages with fewer than three events', are: names(of('age').filter((a) => of('event').filter((e) => e.is.age === a.id).length < 3)) },
    { name: 'Ages without a story', are: names(of('age').filter((a) => !of('tale').some((e) => e.is.age === a.id))) },
    { name: 'Questions with fewer than three clues', are: names(of('question').filter((q) => of('note').filter((n) => n.is.question === q.id).length < 3)) },
    { name: 'Sides nobody by name belongs to', are: names(of('side').filter((e) => !isIn(e, 'who'))) },
    { name: 'Still a draft', are: all.filter((e) => e.state === 'draft').map((e) => e.ref) },
  ]
}
