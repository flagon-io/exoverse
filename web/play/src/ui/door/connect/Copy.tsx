'use client'
import { useEffect, useRef, useState } from 'react'

/** Puts some text into the clipboard. Over plain http a browser has none for us, and there it goes the old way. */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const t = document.createElement('textarea')
    t.value = text
    t.readOnly = true
    t.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0'
    const was = document.activeElement
    document.body.append(t)
    t.focus({ preventScroll: true })
    t.select()
    const done = document.execCommand('copy')
    t.remove()
    if (was instanceof HTMLElement) was.focus({ preventScroll: true })
    return done
  }
}

/** Something to copy, and the button for it. Without scripts, or where nothing helps, it can still be marked by hand. */
export function Copy({ text, what }: { text: string; what: string }) {
  const own = useRef<HTMLElement>(null)
  const [did, setDid] = useState('')
  useEffect(() => {
    if (!did) return
    const t = setTimeout(() => setDid(''), 2000)
    return () => clearTimeout(t)
  }, [did])
  return (
    <div className="copy">
      <code ref={own}>{text}</code>
      <button type="button" aria-label={`Copy ${what}`} onClick={() => void copy(text).then((done) => {
        if (!done) getSelection()?.selectAllChildren(own.current!)
        setDid(done ? 'Copied' : 'Marked')
      })}>{did || 'Copy'}</button>
      <span role="status" className="sr">{did}</span>
    </div>
  )
}
