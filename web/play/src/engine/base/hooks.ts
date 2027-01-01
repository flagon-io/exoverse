import { useEffect, useState, useSyncExternalStore } from 'react'

/** State that survives a reload, so that saving a drawing script doesn't lose your place. */
export function useStored<T>(key: string, initial: T, store: Storage = localStorage) {
  const [value, set] = useState<T>(() => {
    try {
      const saved = store.getItem(key)
      return saved ? (JSON.parse(saved) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      store.setItem(key, JSON.stringify(value))
    } catch {
      // private windows can refuse storage; the page still works without it
    }
  }, [key, value, store])
  return [value, set] as const
}

const media = matchMedia('(prefers-color-scheme: dark)')
function subscribe(changed: () => void) {
  const page = new MutationObserver(changed)
  page.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  media.addEventListener('change', changed)
  return () => {
    page.disconnect()
    media.removeEventListener('change', changed)
  }
}
/** The theme a host page asks for with data-theme, or else the system's. */
export function useTheme(): 'light' | 'dark' {
  return useSyncExternalStore(subscribe, () => {
    const asked = document.documentElement.dataset.theme
    return asked === 'dark' || asked === 'light' ? asked : media.matches ? 'dark' : 'light'
  })
}
