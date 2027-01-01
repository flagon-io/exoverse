/** What is wrong with an issue, in words, so that nobody has to turn to its last page to find out. */
import type { Leaf } from './format'
import { LETTERS } from './letters'

export function check(leaves: Leaf[]): string[] {
  const wrong: string[] = []
  leaves.forEach((l, i) => {
    const say = (what: string) => wrong.push(`Page ${i}: ${what}`)
    const cut = (text: string) => { for (const c of text.toUpperCase()) if (c !== ' ' && !LETTERS[c]) say(`nobody has cut a letter "${c}" for "${text}"`) }
    if (l.cover && i) say('a cover comes first')
    l.cover?.title.forEach(cut)
    for (const [on, layout] of [['a large screen', l.wide], ['a phone', l.tall]] as const) {
      for (const p of l.panels) {
        const c = layout[p.on]
        if (!c) say(`"${p.on}" has no place on ${on}`)
        else if (c.length % 2 || c.length < 6) say(`"${p.on}" has half a corner on ${on}`)
      }
      for (const name of Object.keys(layout)) if (!l.panels.some((p) => p.on === name)) say(`nothing is drawn in "${name}"`)
    }
    for (const p of l.panels) {
      if (!p.seen.trim()) say(`"${p.on}" doesn't say what can be seen`)
      if (p.pic && !p.tint) say(`"${p.pic}" has no color to wait in: node tools/tints.ts in web/play`)
      for (const w of p.words) { if (w.text.split('*').length % 2 === 0) say(`a star too many in "${w.text}"`); if (w.to && !w.who) say(`nobody says "${w.text}", and yet it comes out of a mouth`) }
      for (const o of p.loud ?? []) cut(o.text)
    }
  })
  return wrong
}
