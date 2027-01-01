/** Other servers of the game: what somebody types to get to one, and what it says about itself. Accounts, homes and progress stay with each. */

/** What a server says to anybody, at `/api/server` (internal/server/about.go). Room: how many can play at once, or null if nobody counts. */
export type About = { name: string; version: string; players: number; room: number | null; open: boolean }
/** One that this browser has joined before. */
export type Known = { at: string; name: string }

export const ABOUT = '/api/server'
/** The one that we run ourselves. A server can call itself anything, so only its address says that it is this one. */
export const OFFICIAL: Known = { at: 'https://play.exoverse.io', name: 'Exoverse' }
/** Where its terms and rules stand. */
export const SITE = 'https://exoverse.io'
/** Who runs the official server. Its terms, and what it keeps about whom, stand there. */
export const COMPANY = 'https://flagon.io'
const LONGEST = 40
const MANY = 30

const clean = (s: string) => [...s.replace(/[\p{C}\p{Z}]+/gu, ' ').trim()].slice(0, LONGEST).join('')
/** Names that only mean something in a home network, or on this computer. Nobody has a certificate for those. */
const near = (host: string) => /^[\d.]+$/.test(host) || host.startsWith('[') || !host.includes('.') || /\.(local|lan|home|internal|localhost|home\.arpa)$/.test(host)
/** This computer itself, which a browser lets a page over https ask as well. */
const own = (host: string) => host === 'localhost' || host.endsWith('.localhost') || host === '[::1]' || /^127(\.\d+){3}$/.test(host)

/** The address of a server, from what somebody typed or pasted: `https://…` or `http://…` with a host and maybe a port, and nothing after it. Or what is wrong with it. */
export function addressOf(typed: string): { at: string } | { wrong: string } {
  const text = typed.trim()
  if (!text) return { wrong: 'An address goes here, like play.example.com' }
  const scheme = /^([a-z][a-z\d+.-]*):\/\//i.exec(text)?.[1].toLowerCase()
  if (scheme && scheme !== 'http' && scheme !== 'https') return { wrong: 'It has to begin with https:// or http://' }
  const parse = (s: string) => (URL.canParse(s) ? new URL(s) : null)
  let url = text.length > 300 || /[\s\\]/.test(text) ? null : parse(scheme ? text : `https://${text}`)
  if (!url || !url.hostname || url.username || url.password || (!scheme && /^[a-z][a-z\d+.-]*:(?!\d+([/?#]|$))/i.test(text))) return { wrong: 'That is no address of a server. It looks like play.example.com, or 192.168.1.20:3000' }
  if (/^\/pair\//.test(url.pathname) || /[#&]invite=/.test(url.hash)) return { wrong: 'That is an invitation. Open it in your browser as it is, and it lets you in' }
  // nobody said which: at home, and with a port in it, it is most likely without a certificate
  if (!scheme && (near(url.hostname) || url.port)) url = parse(`http://${text}`)!
  return { at: url.origin }
}

/** Whether a browser lets a page at `from` ask the server at `at` anything. Over https it may only ask others that have it too. It can still go there. */
export const askable = (from: string, at: string) => !from.startsWith('https:') || at.startsWith('https:') || own(new URL(at).hostname)

/** What a server said, or null if that is no server of this game. It is somebody else's word, so nothing in it is taken as it is. */
export function aboutFrom(said: unknown): About | null {
  if (typeof said !== 'object' || !said) return null
  const { game, name, version, players, room, open } = said as Record<string, unknown>
  if (game !== 'exoverse') return null
  const count = (n: unknown) => (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null)
  return { name: (typeof name === 'string' && clean(name)) || 'Exoverse', version: typeof version === 'string' ? clean(version) : '', players: count(players) ?? 0, room: count(room) || null, open: open === true }
}

/** What this browser remembers, however it got there: only addresses that would be taken today, and each once. */
export function knownFrom(kept: unknown): Known[] {
  if (!Array.isArray(kept)) return []
  const all = new Map<string, Known>()
  for (const k of kept as Partial<Known>[]) {
    const read = typeof k?.at === 'string' ? addressOf(k.at) : null
    if (read && 'at' in read && read.at === k.at && !all.has(read.at)) all.set(read.at, { at: read.at, name: typeof k.name === 'string' ? clean(k.name) : '' })
  }
  return [...all.values()].slice(0, MANY)
}
/** With one more, which comes first. One that didn't say its name keeps the one it had. */
export const remembered = (all: Known[], one: Known) => knownFrom([{ ...one, name: one.name || (all.find((k) => k.at === one.at)?.name ?? '') }, ...all])

/** How many are there, in words. */
export const crowd = ({ players, room }: Pick<About, 'players' | 'room'>) => (room ? `${players} of ${room} playing${players >= room ? ', so it is full' : ''}` : players ? `${players} playing` : 'Nobody playing right now')
