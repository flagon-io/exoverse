'use client'
/** Other servers of the game, as far as this browser knows them. Each hands out its own game and has its own accounts, so to join one is to go there, and nothing of anybody's goes along. */
import { ABOUT, type About, aboutFrom, askable, type Known, knownFrom, remembered } from '@/rules/base/servers'

/** Not among what belongs to a player (`house:`): it stays when somebody signs out, and never leaves this browser. */
const KEY = 'exoverse:servers'

/** What came of asking a server. Barred: the browser doesn't let this page ask. Silent: nobody answered, or nobody who knows this game; a browser doesn't say which. Busy: it is there, and asked for a pause. */
export type Answer = { is: 'there'; about: About } | { is: 'barred' | 'silent' | 'busy' }

const PATIENCE = 6000
const MOST = 4096

/** Reads no more than a server of ours would ever say. */
async function short(r: Response) {
  const from = r.body!.getReader()
  const text = new TextDecoder()
  let [all, size] = ['', 0]
  for (;;) {
    const { done, value } = await from.read()
    if (done) return all + text.decode()
    if ((size += value.length) > MOST) throw new Error('It says far too much')
    all += text.decode(value, { stream: true })
  }
}

/** Asks a server what it says about itself: without a cookie, without a word about who asks or from which page, and not on to wherever it would send one. */
export async function ask(at: string): Promise<Answer> {
  if (!askable(location.protocol, at)) return { is: 'barred' }
  const over = new AbortController()
  const late = setTimeout(() => over.abort(), PATIENCE)
  try {
    const r = await fetch(at + ABOUT, { credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store', signal: over.signal })
    if (r.status === 429) return { is: 'busy' }
    const about = r.ok ? aboutFrom(JSON.parse(await short(r))) : null
    return about ? { is: 'there', about } : { is: 'silent' }
  } catch {
    return { is: 'silent' }
  } finally {
    clearTimeout(late)
  }
}

export function knownServers(): Known[] {
  try {
    return knownFrom(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  } catch {
    return []
  }
}
function keep(all: Known[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // a private window may refuse; then one types it again
  }
  return all
}
export const rememberServer = (one: Known) => keep(remembered(knownServers(), one))
export const forgetServer = (at: string) => keep(knownServers().filter((k) => k.at !== at))
