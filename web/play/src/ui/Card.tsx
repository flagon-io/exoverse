import { type ReactNode, useEffect, useRef } from 'react'

/** A small window in the middle, with everything behind it dimmed. A click beside it or Escape puts it away. */
export function Card({ name, onClose, children }: { name: string; onClose: () => void; children: ReactNode }) {
  const own = useRef<HTMLElement>(null)
  useEffect(() => own.current?.focus({ preventScroll: true }), [])
  return (
    <div className="shade" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="card" role="dialog" aria-label={name} tabIndex={-1} ref={own} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onClose())}>{children}</section>
    </div>
  )
}
