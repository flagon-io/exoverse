/**
 * Whose work a home is. Nothing comes in from outside without saying so; what is built in the game says that by itself.
 * The server decides, with the same rules (internal/clients/homes/credit.go).
 */
import { z } from '../base/zod'

/** What somebody says of their own work: at first that it is nobody else's to use. */
export const OWN = ['Not for others', 'CC0 1.0', 'CC BY 4.0', 'CC BY-SA 4.0'] as const
export const PERMITTED = 'With permission'
/** Under what somebody else's work can be used here, and changed. */
export const FREE = ['CC BY 4.0', 'CC BY 3.0', 'CC BY 2.5', 'CC BY 2.0', 'CC BY-SA 4.0', 'CC BY-SA 3.0', 'CC BY-SA 2.5', 'CC BY-SA 2.0', 'CC0 1.0', 'Public domain'] as const
const MOST_WITH = 4
const MOST_NAME = 24

export const CREDIT = z.strictObject({
  /** What somebody else's work is called. Without it, it is the work of whoever brings it. */
  what: z.string().max(80).optional(),
  by: z.string().max(80).optional(),
  /** The page it is from. */
  at: z.string().max(300).optional(),
  license: z.string().max(80).optional(),
  changed: z.string().max(200).optional(),
  /** The programs it was made with. */
  with: z.array(z.string().min(1).max(MOST_NAME)).max(MOST_WITH).optional(),
  accuracy: z.enum(['invented', 'outline', 'estimated', 'measured', 'checked']).optional(),
})
export type Credit = z.infer<typeof CREDIT>
/** by is who built it here, for whoever may know. */
export type Made = { by?: string; credit?: Credit }

const isPage = (at: string) => { const u = URL.parse(at); return !!u && /^https?:$/.test(u.protocol) && !u.username && !u.password }

/** What still has to be said before it can come in, or null. */
export function lacks(c: Credit): string | null {
  if (c.what === '') return 'What is it called?'
  if (!c.by) return 'Who made it?'
  if (c.what === undefined) return (OWN as readonly string[]).includes(c.license ?? '') ? null : 'Under which license is it?'
  if (c.license !== PERMITTED && !(FREE as readonly string[]).includes(c.license ?? '')) return 'Under which license is it?'
  if (!c.at) return c.license === PERMITTED ? null : 'Where is it from? The address of its page'
  return isPage(c.at) ? null : 'That is not the address of a page. It starts with https://'
}

/** "Claude, ChatGPT" as somebody types it. */
export const programs = (text: string) => [...new Set(text.split(',').map((w) => w.trim().slice(0, MOST_NAME).trim()).filter(Boolean))].slice(0, MOST_WITH)
const listed = (all: string[]) => (all.length < 3 ? all.join(' and ') : `${all[0]} and ${all.length - 1} more`)

/** A long title would push the license off the card. */
const short = (what: string) => (what.length > 34 ? `${what.slice(0, 32).trimEnd()}…` : what)

/**
 * The credit for a sign or a card, always in two short lines: who, and below it how, in pieces that stay whole. One sentence with all of it gets too long for either.
 * at: the page of somebody else's work, which its license wants to be named.
 */
export function credited({ by, credit = {} }: Made): { who: string; how: string[]; at?: string } {
  const programmed = credit.with?.length ? `with ${listed(credit.with)}` : ''
  if (credit.what) return { who: `Built by ${credit.by}`, how: [`“${short(credit.what)}”`, credit.license, programmed].filter((w) => !!w) as string[], ...(credit.at && isPage(credit.at) && { at: credit.at }) }
  const who = credit.by || by
  if (who) return { who: `Built by ${who}`, how: programmed ? [programmed] : credit.license ? [] : ['in Exoverse'] }
  return programmed || credit.license ? { who: 'Built by a neighbor', how: programmed ? [programmed] : [] } : { who: 'Built in Exoverse', how: [] }
}
