/**
 * What the first picture needs from the server, asked for while the program is still on its way. Whoever asks for the same a moment later gets
 * that answer, and everybody after them asks anew.
 */
import type { Me, Where } from '@/rules/base/answers'
import { PIECE } from '@/rules/earth/joined'
import { load } from '@/engine/base/storage'

/** An answer that nobody came for in so long is not good any more, in milliseconds. */
const GOOD = 30_000
const sent = new Map<string, { asked: number; answer: Promise<Response | null> }>()
export function ahead(...urls: string[]) {
  for (const url of urls) sent.set(url, { asked: Date.now(), answer: fetch(url).catch(() => null) })
}
/** Asks the server, or takes what was asked ahead. asked: when that was. */
export async function asking(url: string, init?: RequestInit): Promise<{ r: Response; asked: number }> {
  const early = (init?.method ?? 'GET') === 'GET' ? sent.get(url) : undefined
  if (early) {
    sent.delete(url)
    const r = Date.now() - early.asked < GOOD ? await early.answer : null
    if (r?.ok) return { r, asked: early.asked }
  }
  const asked = Date.now()
  return { r: await fetch(url, init), asked }
}

export const tileUrl = (e: number, s: number) => `/api/world/${e}/${s}`
/** v: of the way they are packed, see rules/earth/hills.ts. */
export const hillsUrl = (i: number, j: number) => `/api/world/hills?v=6&e=${i * PIECE}&s=${j * PIECE}`
/** How many tiles around a spot the land is laid out. */
export const LAID = 3
/** Pieces of land from one side of a tile's surroundings to the other: the same ones wherever on that tile one is. */
const around = (n: number) => [Math.floor((n - LAID) / PIECE), Math.floor((n + LAID) / PIECE)]

/** The street that somebody will see first: where they left the game, if they are still in it, and otherwise their own. */
export function streetAhead(me: Me | null) {
  ahead('/api/world', '/api/blueprints')
  if (!me?.home) return
  const within = load<string>('house:mode', sessionStorage) === 'walk'
  const at: Where = (within && load<{ at?: Where }>('house:walker', localStorage)?.at) || me.home.at
  if (!Number.isFinite(at.e) || !Number.isFinite(at.s)) return
  const [[a, b], [c, d]] = [around(at.e), around(at.s)]
  const pieces = new Set([a, b].flatMap((i) => [c, d].map((j) => hillsUrl(i, j))))
  ahead('/api/world/spot', tileUrl(at.e, at.s), ...pieces)
}
