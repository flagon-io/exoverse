const listeners = new Set<(key: string, value: unknown) => void>()
/** Calls back for everything that is kept for good. */
export const onSaved = (l: (key: string, value: unknown) => void) => void listeners.add(l)
let quiet = false
/** From here on nothing is written down any more, until the page is loaded anew. */
export const hush = () => void (quiet = true)
/** What a tab remembers until it is closed, or the browser for good. */
export function save(key: string, value: unknown, store: Storage = sessionStorage) {
  if (quiet) return
  try {
    store.setItem(key, JSON.stringify(value))
    if (store === localStorage) listeners.forEach((l) => l(key, value))
  } catch {
    // without storage the view just starts over after a reload
  }
}
export function load<T>(key: string, store: Storage = sessionStorage): T | null {
  try {
    return JSON.parse(store.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}
