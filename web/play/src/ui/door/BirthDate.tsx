'use client'
/** Three fields for a date of birth, made for typing: `1`, tab, `5`, `1990`. The month goes by its number or its name, and there is a list for whoever would rather pick. */
import { type ClipboardEvent, type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import { MONTHS, monthOf, monthsLike, partsOf } from './months'

const NEXT = /[/\-., ]$/ // what people type between the parts of a date

export type Parts = { month: string; day: string; year: string }

export function BirthDate({ was, wrong, hint }: { was: Partial<Parts>; wrong?: string; hint: string }) {
  const id = useId()
  const [parts, setParts] = useState<Parts>({ month: '', day: '', year: '', ...was })
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0) // which one of the list is marked
  const [typing, setTyping] = useState(false) // a list that was only opened shows all of them
  const month = useRef<HTMLInputElement>(null)
  const day = useRef<HTMLInputElement>(null)
  const year = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const all = monthsLike(typing ? parts.month : '')
  const put = (more: Partial<Parts>) => setParts((p) => ({ ...p, ...more }))
  const go = (to: typeof day) => { to.current?.focus(); to.current?.select() }
  const shown = open && all.length > 0

  const show = () => { setOpen(true); setTyping(false); setAt(Math.max(0, (monthOf(parts.month) ?? 1) - 1)) }
  const hide = () => { setOpen(false); setTyping(false) }
  const pick = (m: number) => { put({ month: MONTHS[m - 1] }); hide(); go(day) }
  /** What was typed becomes the name of the month, so that one sees what it was taken for. */
  const settle = () => { const m = monthOf(parts.month); if (m) put({ month: MONTHS[m - 1] }); hide() }

  useEffect(() => { month.current?.focus() }, []) // the page is written out beforehand, where autoFocus does nothing
  useEffect(() => { if (shown) list.current?.children[at]?.scrollIntoView({ block: 'nearest' }) }, [shown, at])

  const paste = (e: ClipboardEvent) => {
    const p = partsOf(e.clipboardData.getData('text'))
    if (!p) return
    e.preventDefault()
    setParts(p)
    hide()
    go(year)
  }
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (by) {
      e.preventDefault()
      if (!shown) return show()
      setAt((at + by + all.length) % all.length)
    } else if (e.key === 'Enter' && shown && (typing || parts.month)) {
      e.preventDefault()
      pick(all[at])
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      e.stopPropagation()
      hide()
    }
  }
  /** Back into the field before, once there is nothing left to take away. */
  const back = (to: typeof day) => (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Backspace' && !e.currentTarget.value) { e.preventDefault(); to.current?.focus() } }
  const own = { 'aria-invalid': wrong ? true : undefined, 'aria-describedby': `${id}-says`, required: true, type: 'text', 'data-1p-ignore': true, 'data-lpignore': 'true', onPaste: paste } as const
  return (
    <fieldset className="born">
      <legend>When were you born?</legend>
      <div>
        <label htmlFor={`${id}-month`}>Month</label>
        <input {...own} ref={month} id={`${id}-month`} name="month" autoComplete="bday-month" spellCheck={false} placeholder="1 or January" maxLength={10} value={parts.month}
          role="combobox" aria-expanded={shown} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={shown ? `${id}-${all[at]}` : undefined}
          onFocus={(e) => e.currentTarget.select()} onClick={() => open || show()} onBlur={settle} onKeyDown={keys}
          onChange={(e) => {
            const text = e.target.value
            const m = NEXT.test(text) && monthOf(text.replace(NEXT, ''))
            if (m) return pick(m)
            put({ month: text })
            setTyping(true)
            setOpen(true)
            setAt(0)
          }} />
        {shown && (
          <ul ref={list} id={`${id}-list`} role="listbox" data-all={all.length === 12 || undefined} aria-label="Months" onPointerDown={(e) => e.preventDefault()}>
            {all.map((m, i) => <li key={m} id={`${id}-${m}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => pick(m)}><i>{m}</i>{MONTHS[m - 1]}</li>)}
          </ul>
        )}
      </div>
      <div><label htmlFor={`${id}-day`}>Day</label><input {...own} ref={day} id={`${id}-day`} name="day" inputMode="numeric" autoComplete="bday-day" placeholder="Day" maxLength={10} value={parts.day} onFocus={(e) => e.currentTarget.select()} onKeyDown={back(month)}
        onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 2); put({ day: d }); if (d && (d.length === 2 || Number(d) > 3 || NEXT.test(e.target.value)) && d.length >= parts.day.length) go(year) }} /></div>
      <div><label htmlFor={`${id}-year`}>Year</label><input {...own} ref={year} id={`${id}-year`} name="year" inputMode="numeric" autoComplete="bday-year" placeholder="Year" maxLength={10} value={parts.year} onFocus={(e) => e.currentTarget.select()} onKeyDown={back(day)}
        onChange={(e) => put({ year: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></div>
      <small id={`${id}-says`} role={wrong ? 'alert' : undefined} className={wrong ? 'wrong' : undefined}>{wrong ?? hint}</small>
    </fieldset>
  )
}
