/**
 * The homes that this browser has seen, so that a street one knows is there without asking for every house on it again. The map gives
 * each home a mark that is another one after every change, and only what has the same mark still counts. It shows where somebody lives,
 * and some of them from inside, so it stays in this browser and goes when they sign out.
 */
import type { Lot } from '@/rules/base/answers'
import type { Tile } from '@/rules/base/geo'
import type { Seen } from '@/rules/earth/keeping'
import type { Plan } from '@/rules/home/plan'

/** How many are kept: most of them take up less than 50 KB. */
const MOST = 500
const [SHELF, PLANS, ABOUT] = ['exoverse:homes', 'plans', 'about']

const done = <T>(r: IDBRequest<T>) => new Promise<T>((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error) })
type Shelf = { db: IDBDatabase; about: Map<string, Seen> }
let opened: Promise<Shelf | null> | null = null
/** What is there is read once, without the plans. A browser that keeps nothing has none, and is asked no more. */
const shelf = () => (opened ??= (async () => {
  const r = indexedDB.open(SHELF, 1)
  r.onupgradeneeded = () => { r.result.createObjectStore(PLANS); r.result.createObjectStore(ABOUT) }
  const db = await done(r)
  db.onversionchange = () => db.close()
  const t = db.transaction(ABOUT).objectStore(ABOUT)
  const [ids, all] = await Promise.all([done(t.getAllKeys()), done(t.getAll() as IDBRequest<Seen[]>)])
  return { db, about: new Map(ids.map((id, i) => [String(id), all[i]])) }
})().catch(() => null))

const named = (who: string, lot: Lot) => JSON.stringify([who, lot.mark, !!lot.shut])

/** A home as it was the last time, if it hasn't changed since. */
export async function recall(who: string, lot: Lot): Promise<Plan | null> {
  const s = lot.mark ? await shelf() : null
  const known = s?.about.get(lot.id)
  if (!s || known?.of !== named(who, lot)) return null
  try {
    const t = s.db.transaction([PLANS, ABOUT], 'readwrite')
    const plan = done(t.objectStore(PLANS).get(lot.id) as IDBRequest<Plan | undefined>)
    known.at = Date.now()
    t.objectStore(ABOUT).put(known, lot.id)
    return (await plan) ?? null
  } catch {
    return null
  }
}
/** Keeps one. tooMany: which ones go to make room for it, see rules/earth/keeping.ts. */
export async function keep(who: string, lot: Lot, plan: Plan, tile: Tile, tooMany: (all: Iterable<[string, Seen]>, most: number) => string[]) {
  const s = lot.mark ? await shelf() : null
  if (!s) return
  try {
    const now: Seen = { of: named(who, lot), tile, at: Date.now() }
    const t = s.db.transaction([PLANS, ABOUT], 'readwrite')
    const [plans, about] = [t.objectStore(PLANS), t.objectStore(ABOUT)]
    plans.put(plan, lot.id)
    about.put(now, lot.id)
    s.about.set(lot.id, now)
    for (const id of tooMany(s.about, MOST)) {
      s.about.delete(id)
      plans.delete(id)
      about.delete(id)
    }
    // a full disk: what wasn't written isn't known either
    t.onabort = () => void s.about.delete(lot.id)
  } catch {
    s.about.delete(lot.id)
  }
}
/** Nobody who plays here next finds any of them. */
export async function forgetSeen() {
  const s = await shelf()
  if (!s) return
  s.about.clear()
  try {
    const t = s.db.transaction([PLANS, ABOUT], 'readwrite')
    t.objectStore(PLANS).clear()
    t.objectStore(ABOUT).clear()
    await new Promise<void>((yes) => (t.oncomplete = t.onabort = () => yes()))
  } catch { /* nothing was kept */ }
}
