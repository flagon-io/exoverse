import { type ReactNode, useEffect, useRef } from 'react'
import { EAST } from '@/rules/base/pad'
import { stepBack } from '@/state/game'
import { Cap } from '@/ui/hud/Said'
import { Icon } from '@/ui/icons'

/** A page over the title, with the world still to be seen around it. */
export function Window({ name, kind, onClose, children }: { name: string; kind: string; onClose?: () => void; children: ReactNode }) {
  const page = kind !== 'asked' && kind !== 'servers'
  const own = useRef<HTMLDivElement>(null)
  useEffect(() => own.current?.focus({ preventScroll: true }), [])
  return (
    <div className="shade" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="window" data-page={kind} role="dialog" aria-label={name} tabIndex={-1} ref={own} onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), stepBack() || onClose?.())}>
        <header className="bar">{onClose && page && <button className="back" aria-label="Back" onClick={() => stepBack() || onClose()}><Icon of="back" /></button>}<div className="tabs"><h2>{name}</h2></div>{onClose && <button className="back" aria-label="Close" onClick={onClose}><Cap of="Escape" button={EAST} /></button>}</header>
        <section>{children}</section>
      </div>
    </div>
  )
}
