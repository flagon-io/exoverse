/** The pictures that people draw their home after. They stay in this browser, for whoever put them there, and are never sent anywhere. */
import type { Floor } from '@/rules/home/plan'
import { kept, type Trace, traceOf } from '@/rules/home/tracing'

/** hidden: put aside, but not thrown away. */
export type Laid = { trace: Trace; hidden: boolean }
/** Whose it is, which home it lies under, and on which floor. */
export type Under = { who: string; home: string; floor: Floor }

const [SHELF, PICTURES, PLACES] = ['exoverse:tracing', 'pictures', 'places']
const name = ({ who, home, floor }: Under) => [who, home, floor]
/** Everything of somebody's, or of one home of theirs. */
const all = (who: string, home?: string) => (home ? IDBKeyRange.bound([who, home], [who, home, []]) : IDBKeyRange.bound([who], [who, []]))

/** Opens the shelf for one piece of work, and closes it when that is written down. */
async function shelf<T>(mode: IDBTransactionMode, work: (pictures: IDBObjectStore, places: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await new Promise<IDBDatabase>((done, no) => {
    const r = indexedDB.open(SHELF, 1)
    r.onupgradeneeded = () => { r.result.createObjectStore(PICTURES); r.result.createObjectStore(PLACES) }
    r.onsuccess = () => done(r.result)
    r.onerror = r.onblocked = () => no(r.error ?? new Error('blocked'))
  })
  try {
    return await new Promise<T | undefined>((done, no) => {
      const t = db.transaction([PICTURES, PLACES], mode)
      const r = work(t.objectStore(PICTURES), t.objectStore(PLACES))
      t.oncomplete = () => done(r ? r.result : undefined)
      t.onerror = t.onabort = () => no(t.error ?? new Error('not written'))
    })
  } finally {
    db.close()
  }
}
export async function tracingOf(at: Under): Promise<(Laid & { picture: Blob }) | null> {
  const [picture, place] = await Promise.all([shelf('readonly', (p) => p.get(name(at)) as IDBRequest<unknown>), shelf('readonly', (_, p) => p.get(name(at)) as IDBRequest<unknown>)])
  const trace = traceOf((place as Laid | undefined)?.trace)
  return trace && picture instanceof Blob ? { trace, hidden: !!(place as Laid).hidden, picture } : null
}
export const keepPicture = (at: Under, picture: Blob, laid: Laid) => shelf('readwrite', (p, q) => { p.put(picture, name(at)); q.put(laid, name(at)) })
export const keepPlace = (at: Under, laid: Laid) => shelf('readwrite', (_, q) => void q.put(laid, name(at)))
export const dropTracing = (at: Under) => shelf('readwrite', (p, q) => { p.delete(name(at)); q.delete(name(at)) })
/** What lay under a home that was deleted. */
export const dropTracings = (who: string, home: string) => shelf('readwrite', (p, q) => { p.delete(all(who, home)); q.delete(all(who, home)) }).catch(() => {})
/** What lay under homes that are gone, wherever they were deleted. */
export async function sweepTracings(who: string, homes: string[]) {
  const keys = await shelf('readonly', (_, q) => q.getAllKeys(all(who))).catch(() => undefined)
  for (const home of new Set((keys ?? []).map((k) => (k as string[])[1]))) if (!homes.includes(home)) await dropTracings(who, home)
}
/** Nobody who plays here next finds any of them. */
export const forgetTracings = () => shelf('readwrite', (p, q) => { p.clear(); q.clear() }).catch(() => {})

/** Reads a picture, and makes a clean copy of a sensible size: where and when it was taken is not in that one. */
export async function readPicture(file: Blob): Promise<{ picture: Blob; size: [number, number] }> {
  const raw = await createImageBitmap(file).catch(() => { throw new Error(file.type === 'application/pdf' ? 'A PDF can’t lie under a drawing. Take a screenshot of the page, and use that' : 'This browser can’t read that as a picture. A PNG, a JPEG or a screenshot works') })
  const canvas = document.createElement('canvas')
  try {
    const size = ([canvas.width, canvas.height] = kept([raw.width, raw.height]))
    const pen = canvas.getContext('2d')
    if (!pen) throw new Error('This browser has no room for that picture')
    // lines on nothing at all lie on paper
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, ...(size as [number, number]))
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(raw, 0, 0, canvas.width, canvas.height)
    const picture = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.92))
    if (!picture) throw new Error('This browser has no room for that picture')
    return { picture, size: [canvas.width, canvas.height] }
  } finally {
    raw.close()
    canvas.width = canvas.height = 0
  }
}
