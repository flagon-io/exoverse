import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EAST } from '@/rules/base/pad'
import { Cap } from '@/ui/hud/Said'

/** What is good to know, but not to read every time: behind an i, next to what it is about. It opens over the page, so that nothing on it moves. */
export function Info({ about, children }: { about: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (open) box.current?.showModal() }, [open])
  const close = () => box.current?.close()
  return (
    <>
      <button type="button" className="info" aria-label={`About ${about}`} aria-haspopup="dialog" onClick={() => setOpen(true)}>i</button>
      {open && createPortal(
        <dialog ref={box} className="told" aria-labelledby={id} onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close() } }}>
          <div>
            <header><h2 id={id}>About {about}</h2><button type="button" className="back" aria-label="Close" onClick={close}><Cap of="Escape" button={EAST} /></button></header>
            {children}
          </div>
        </dialog>, document.body)}
    </>
  )
}

/** Rows that stand where the answer is going to be. say: the same in words, for whoever listens to the screen. */
export function Waiting({ say, rows = 3 }: { say: string; rows?: number }) {
  return (
    <>
      <span className="sr" role="status">{say}</span>
      {Array.from({ length: rows }, (_, i) => <span key={i} className="bones" aria-hidden><b /><b /></span>)}
    </>
  )
}
