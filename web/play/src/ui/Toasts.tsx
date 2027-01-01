import { useCallback, useState } from 'react'
import type { HouseEvent } from '@/rules/base/answers'
import { useEvents } from '@/state/live'

/** What other systems report, shown for a while: someone at the door, a package. */
export function Toasts() {
  const [all, set] = useState<HouseEvent[]>([])
  useEvents(
    useCallback((e) => {
      set((s) => [...s.slice(-3), e])
      setTimeout(() => set((s) => s.filter((o) => o !== e)), 9000)
    }, []),
  )
  return (
    <div className="toasts" aria-live="polite">
      {all.map((e, i) => (
        <output key={`${e.at} ${i}`}>{e.text ?? `${e.source}: ${e.type}`}</output>
      ))}
    </div>
  )
}
