/** The chat as it is typed and kept, without a screen. What a command does the server says, and so it does who may use it. */
import type { Command, Said } from './answers'

/** What stands in the chat: what somebody said, or an answer that only one oneself gets to read. bad: it is why something didn't work. */
export type Shown = Said | { id: string; to: 'told'; text: string; at: number; bad?: boolean }
export type Channel = 'near' | 'friends' | 'party'
/** The next one to speak to. Whoever is in no party has none to talk to. */
export const nextChannel = (now: Channel, inParty: boolean): Channel => (now === 'near' ? 'friends' : now === 'friends' && inParty ? 'party' : 'near')
/** Whether a command does something that leaves nothing to read, so that the line can close after it. */
export const silent = (line: string) => /^\/(n|near|say|s|f|friends|p|party|w|whisper|tell|t|msg|r|reply|visit|god)\b/i.test(line)
/** How many lines a page holds on to. */
export const KEPT = 120

/** One more line, or several, each of them once and in the order they were said. */
export function add(lines: Shown[], more: Shown[]): Shown[] {
  const have = new Set(lines.map((l) => l.id))
  const next = more.filter((l) => !have.has(l.id) && have.add(l.id))
  return next.length ? [...lines, ...next].sort((a, b) => a.at - b.at).slice(-KEPT) : lines
}

const named = (c: Command, name: string) => c.name === name || !!c.also?.includes(name)
/** One thing that could be meant: the whole line with it in there, what to call it, and what it does. */
export type Guess = { line: string; name: string; say: string }
/** What somebody who has typed this much of a command may mean. names: the usernames there are, the likely ones first. */
export function guesses(line: string, commands: Command[], names: string[], most = 6): Guess[] {
  if (!line.startsWith('/')) return []
  const cut = line.indexOf(' ')
  const name = (cut < 0 ? line.slice(1) : line.slice(1, cut)).toLowerCase()
  if (cut < 0)
    return commands
      .filter((c) => [c.name, ...(c.also ?? [])].some((n) => n.startsWith(name)))
      // the one that is called so itself comes before one with another name for it
      .sort((a, b) => +b.name.startsWith(name) - +a.name.startsWith(name))
      .slice(0, name ? most : undefined)
      .map((c) => ({ line: `/${c.name}${c.args ? ' ' : ''}`, name: `/${c.name}${c.args ? ` ${c.args}` : ''}`, say: c.say }))
  const c = commands.find((c) => named(c, name))
  if (!c) return []
  const rest = line.slice(cut + 1).toLowerCase()
  if (!c.whom || names.some((n) => rest.startsWith(`${n.toLowerCase()} `))) return [{ line, name: `/${c.name} ${c.args ?? ''}`.trim(), say: c.say }]
  const who = names.filter((n) => n.toLowerCase().startsWith(rest)).slice(0, most)
  return who.length ? who.map((n) => ({ line: `/${c.name} ${n} `, name: n, say: c.say })) : [{ line, name: `/${c.name} ${c.args ?? ''}`.trim(), say: c.say }]
}
/** What is sent for a line. On its own /god turns around what is, which only this browser knows. */
export const sent = (line: string, god: boolean) => (/^\/god\s*$/i.test(line.trim()) ? `/god ${god ? 'off' : 'on'}` : line.trim())
/** What a balloon has room for. */
export function inBalloon(text: string, most = 110): string {
  const short = [...text].length > most ? `${[...text].slice(0, most - 1).join('').trimEnd()}…` : text
  // a word without an end would make it as wide as the street
  return short.replace(/\S{22}(?=\S)/gu, '$& ')
}
/** How long it stays over their head, in seconds. */
export const reading = (text: string) => Math.min(12, 3.5 + [...text].length * 0.06)
/** What stands before a line that one whispered oneself. */
export const whisperTo = (l: Said) => `To ${l.whose ?? 'somebody'}`
