/**
 * What the title showed the last time: one's own street, as a picture. It is there at once, long before the street itself can be, and that
 * comes in over it from the same spot. It shows where somebody lives, so it stays in this browser and goes when they sign out.
 */
import { load } from '@/engine/base/storage'

const [SHELF, ALL, ONE] = ['exoverse:postcard', 'cards', 'title']
type Card = { of: string; picture: Blob }
/** Whose home it shows. The same one stands somewhere else after a move. */
export const cardOf = (me: { id: string; home: unknown } | null) => (me?.home ? JSON.stringify([me.id, me.home]) : '')

let url: string | null = null
let asked: Promise<string | null> | null = null

async function shelf<T>(mode: IDBTransactionMode, work: (cards: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((done, no) => {
    const r = indexedDB.open(SHELF, 1)
    r.onupgradeneeded = () => void r.result.createObjectStore(ALL)
    r.onsuccess = () => done(r.result)
    r.onerror = r.onblocked = () => no(r.error ?? new Error('blocked'))
  })
  try {
    return await new Promise<T>((done, no) => {
      const t = db.transaction(ALL, mode)
      const r = work(t.objectStore(ALL))
      t.oncomplete = () => done(r.result)
      t.onerror = t.onabort = () => no(t.error ?? new Error('not written'))
    })
  } finally {
    db.close()
  }
}
/** The one that is known by now, for whoever draws right away. */
export const postcard = () => url
/** Looks it up, once for each page. It goes by what this browser remembers of who plays: the server is asked later. */
export const findPostcard = () => (asked ??= (async () => {
  const of = cardOf(load<{ id: string; home: unknown }>('house:me', localStorage))
  if (!of) return null
  const card = await shelf('readonly', (c) => c.get(ONE) as IDBRequest<Card | undefined>).catch(() => undefined)
  return (url = card?.of === of && card.picture instanceof Blob ? URL.createObjectURL(card.picture) : null)
})())
export const keepPostcard = (of: string, picture: Blob) => shelf('readwrite', (c) => c.put({ of, picture } satisfies Card, ONE)).catch(() => {})
export const forgetPostcard = () => shelf('readwrite', (c) => c.clear()).catch(() => {})
