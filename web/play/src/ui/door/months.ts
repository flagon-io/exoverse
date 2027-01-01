/** Months the way people type them: `1`, `01`, `jan` and `January` are the same. */
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const clean = (typed: string) => typed.trim().toLowerCase().replace(/\.$/, '')

/** Which ones it may become, from 1 on and the likeliest first. All of them for nothing at all. */
export function monthsLike(typed: string): number[] {
  const t = clean(typed)
  const all = MONTHS.map((_, i) => i + 1)
  if (!t) return all
  if (/^\d+$/.test(t)) {
    const n = Number(t)
    return all.filter((m) => m === n || String(m).startsWith(t)).sort((a, b) => +(b === n) - +(a === n))
  }
  return all.filter((m) => MONTHS[m - 1].toLowerCase().startsWith(t) || (m === 9 && t === 'sept'))
}
/** The one that is meant, or nothing. */
export const monthOf = (typed: string): number | undefined => (clean(typed) ? monthsLike(typed)[0] : undefined)

/** A whole date that was pasted, in the order of the fields or with the year first. */
export function partsOf(pasted: string): { month: string; day: string; year: string } | null {
  const t = pasted.trim()
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(t)
  const own = /^(\p{L}+\.?|\d{1,2})[-/.,\s]+(\d{1,2})(?:st|nd|rd|th)?[-/.,\s]+(\d{4})$/u.exec(t)
  const [month, day, year] = iso ? [iso[2], iso[3], iso[1]] : own ? own.slice(1) : []
  const m = month && monthOf(month)
  return m ? { month: MONTHS[m - 1], day: String(Number(day)), year } : null
}

/** The date of three fields as `2001-02-03`, if there ever was such a day. */
export function dateOf(month: string, day: string, year: string): string | null {
  const [y, m, d] = [Number(year), monthOf(month) ?? 0, Number(day)]
  const at = new Date(Date.UTC(y, m - 1, d))
  return y > 999 && at.getUTCMonth() === m - 1 && at.getUTCDate() === d ? at.toISOString().slice(0, 10) : null
}
