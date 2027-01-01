/** Real things to buy: how big they are and what they are, read from a link or from the text of their page. Nothing is fetched. */

export type Product = { name: string; kind: string; w: number; d: number; h: number; link?: string }
const UNITS: [RegExp, number][] = [[/^(?:mm|millimet(?:er|re)s?)$/i, 1 / 304.8], [/^(?:cm|centimet(?:er|re)s?)$/i, 1 / 30.48], [/^(?:m|met(?:er|re)s?)$/i, 3.28084], [/^(?:ft|feet|foot|['′’])$/i, 1], [/^(?:in|inch|inches|["″”]|'')$/i, 1 / 12]]
const feetOf = (unit: string | undefined) => UNITS.find(([r]) => unit && r.test(unit))?.[1]
const NUMBER = String.raw`(\d+(?:[.,]\d+)?)(?:[\s-]+(\d)\/(\d{1,2}))?`
const UNIT = String.raw`(?:\s*-?\s*(mm|millimet(?:er|re)s?|cm|centimet(?:er|re)s?|met(?:er|re)s?|m|feet|foot|ft|inch(?:es)?|in)(?![a-z])\.?|\s*(''|["″”'′’]))?`
const SIDE = String.raw`(?:\s*\(?\s*(width|wide|depth|deep|height|high|tall|length|long|[wdhl])\b\s*\)?\.?)?`
const ONE = NUMBER + UNIT + SIDE
const BETWEEN = String.raw`\s*(?:x|×|\*|by)\s*`
const FIRST = String.raw`(?:\b(width|depth|height|length|[wdhl])\s*:?\s*)?`
const three = new RegExp(`${FIRST}${ONE}${BETWEEN}${FIRST}${ONE}(?:${BETWEEN}${FIRST}${ONE})?`, 'gi')

type Side = 'w' | 'd' | 'h' | 'l'
const sideOf = (s: string | undefined): Side | undefined => (s ? ({ w: 'w', d: 'd', h: 'h', t: 'h', l: 'l' } as Record<string, Side>)[s[0].toLowerCase()] : undefined)

/** Width, depth and height in feet from any text that has them, or null. */
export function measure(text: string): { w: number; d: number; h: number | null } | null {
  let best: { w: number; d: number; h: number | null; score: number } | null = null
  const clean = text.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/\u00a0/g, ' ')
  for (const m of clean.matchAll(three)) {
    const found = [0, 1, 2].flatMap((i) => {
      const [before, whole, over, under, word, mark, after] = m.slice(1 + i * 7, 8 + i * 7)
      const unit = word ?? mark
      return whole ? [{ n: parseFloat(whole.replace(',', '.')) + (over ? +over / +under : 0), unit, side: sideOf(after) ?? sideOf(before) }] : []
    })
    if (found.length < 2) continue
    // "80 x 60 x 12 inches" says it once, for all of them, and some say it nowhere near
    const next = clean.slice(m.index + m[0].length, m.index + m[0].length + 14).match(/^\s*(?:[wdhl]\b\s*)?\(?(inches|inch|in|cm|mm|feet|ft)\b/i)?.[1]
    const common = feetOf([...found].reverse().find((f) => f.unit)?.unit ?? next)
    const sizes = found.map((f) => ({ side: f.side, feet: f.n * (feetOf(f.unit) ?? common ?? 1 / 12) }))
    if (sizes.some((s) => s.feet < 0.02 || s.feet > 60)) continue
    const pick = (side: Side) => sizes.find((s) => s.side === side)?.feet
    let [w, d, h] = [pick('w'), pick('d'), pick('h')]
    const long = pick('l')
    if (long !== undefined) {
      if (w === undefined) w = long
      else if (d === undefined) [w, d] = h === undefined && sizes.length === 3 ? [w, long] : [Math.max(w, long), Math.min(w, long)]
    }
    // the others in the order in which most shops give them: length, width, height
    const rest = sizes.filter((s) => !s.side).map((s) => s.feet)
    if (rest.length === sizes.length && rest.length >= 2) [w, d] = [Math.max(rest[0], rest[1]), Math.min(rest[0], rest[1])], (h = rest[2])
    else { w ??= rest.shift(); d ??= rest.shift(); h ??= rest.shift() }
    if (w === undefined || d === undefined) { if (h === undefined || (w ?? d) === undefined) continue; w = d = (w ?? d)! }
    const words = clean.slice(Math.max(0, m.index - 70), m.index).toLowerCase()
    const score = found.length * 3 + sizes.filter((s) => s.side).length * 2 + (common ? 2 : 0) + (/(item|product|overall|assembled)[^.\n]{0,40}$/.test(words) ? 5 : 0) - (/(package|packaging|box|shipping|carton)[^.\n]{0,40}$/.test(words) ? 9 : 0)
    if (!best || score > best.score) best = { w, d, h: h ?? null, score }
  }
  return best && { w: best.w, d: best.d, h: best.h }
}

/** What furniture its name sounds like; the first that fits. */
const WORDS: [RegExp, string, number][] = [
  [/raised (garden )?bed|planter box|garden bed/i, 'garden', 1], [/hot tub|spa tub/i, 'hottub', 2.9], [/cat (tree|tower|condo)/i, 'cattree', 5], [/pool table|billiard/i, 'pool', 2.7],
  [/fire ?place|electric fire/i, 'fireplace', 4], [/refrigerator|fridge|freezer/i, 'fridge', 5.8], [/dish ?washer/i, 'dishwasher', 2.9], [/\bdryer\b/i, 'dryer', 3.4], [/wash(er|ing machine)/i, 'washer', 3.4], [/\brange\b|\bstove\b|\boven\b/i, 'range', 3],
  [/toilet/i, 'toilet', 2.4], [/bath ?tub/i, 'tub', 1.7], [/vanity/i, 'vanity', 2.8],
  [/(tv|media|television) (stand|console|cabinet|unit)|sideboard|buffet|credenza|dresser|chest of drawers|night ?stand/i, 'dresser', 2], [/\btv\b|television|monitor/i, 'screen', 2.4],
  [/standing desk|\bdesk\b/i, 'desk', 2.45], [/bar stool|counter stool|\bstool\b/i, 'stool', 3], [/ottoman|pouf|footstool/i, 'ottoman', 1.4], [/\bbench\b/i, 'bench', 1.5],
  [/sofa|couch|sectional|love ?seat|futon|recliner|arm ?chair|accent chair|lounge chair/i, 'sofa', 2.8], [/chair/i, 'chair', 3],
  [/mattress|bed frame|platform bed|headboard|bunk|\bbed\b/i, 'bed', 3.5], [/\brug\b|carpet|runner|\bmat\b/i, 'rug', 0.05], [/lamp|light/i, 'lamp', 5],
  [/kitchen island|\bisland\b/i, 'island', 3], [/book ?(case|shelf)|shelf|shelves|shelving|\brack\b|storage/i, 'shelves', 6], [/wardrobe|armoire|pantry|cabinet|cupboard|locker/i, 'builtin', 6],
  [/\bplant\b|fiddle leaf|\btree\b/i, 'plant', 5], [/table/i, 'table', 2.5],
]
export const guess = (text: string) => { const hit = WORDS.find(([r]) => r.test(text)); return hit ? { kind: hit[1], high: hit[2] } : { kind: 'dresser', high: 2.5 } }

const LINK = /https?:\/\/[^\s<>"']+/i
/** Reads whatever was pasted: a link, the lines of a product page, or both. Whatever it can't tell is null. */
export function readProduct(text: string): { name: string; kind: string; w: number | null; d: number | null; h: number | null; link?: string } {
  const link = text.match(LINK)?.[0]
  let named = ''
  let clean: string | undefined
  if (link) {
    try {
      const url = new URL(link)
      // what is behind the question mark only says who shared it
      clean = url.origin + (url.pathname.match(/\/(?:dp|gp\/product)\/[A-Z0-9]{10}/)?.[0] ?? url.pathname)
      const slug = decodeURIComponent(url.pathname).split('/').filter((p) => /[a-z]{3}/i.test(p) && /[-_]/.test(p)).sort((a, b) => b.length - a.length)[0]
      named = (slug ?? '').replace(/\.\w{2,5}$/, '').replace(/[-_+]+/g, ' ').trim()
    } catch {
      // not a link after all
    }
  }
  const rest = text.replace(new RegExp(LINK, 'gi'), ' ')
  const line = rest.split('\n').map((l) => l.trim()).find((l) => l.length > 3 && /[a-z]{3}/i.test(l) && !/^(product|item|overall|package)?\s*dimensions?\b/i.test(l))
  // a title goes on and on; the first of it is the name
  const name = (line ?? named).split(/\s[|–—]\s|,\s/)[0].slice(0, 70).trim()
  const { kind, high } = guess(`${line ?? ''} ${named}`)
  const size = measure(rest) ?? measure(named)
  return { name: name || 'My thing', kind, w: size?.w ?? null, d: size?.d ?? null, h: size ? (size.h ?? high) : null, ...(clean && { link: clean }) }
}
