'use client'

import { useEffect, useRef, useState } from 'react'

/** Something to copy, and the button for it. Where a browser has no clipboard for us it is marked, and one copies it by hand. */
export default function Copy({ text, wrap = false }: { text: string; /** Whether long lines go on in the next one. */ wrap?: boolean }) {
  const own = useRef<HTMLPreElement>(null)
  const [did, setDid] = useState('')
  useEffect(() => {
    if (!did) return
    const t = setTimeout(() => setDid(''), 2000)
    return () => clearTimeout(t)
  }, [did])
  const copy = () => navigator.clipboard?.writeText(text).then(() => setDid('Copied')) ?? Promise.reject(new Error('no clipboard'))
  return (
    <div className="relative min-w-0 border-3 border-ink bg-ink">
      <pre ref={own} tabIndex={0} className={`p-4 sm:pr-28 font-mono text-[clamp(13px,0.85*var(--vw),17px)] leading-relaxed text-pale ${wrap ? 'whitespace-pre-wrap [overflow-wrap:anywhere]' : 'overflow-x-auto'}`}>{text}</pre>
      <button type="button" onClick={() => void copy().catch(() => { getSelection()?.selectAllChildren(own.current!); setDid('Marked') })} className="w-full border-0 border-t-2 max-sm:min-h-11 sm:absolute sm:top-2 sm:right-2 sm:w-[84px] sm:border-2 cursor-pointer border-pale/30 bg-deep py-1.5 text-center text-[15px] font-bold text-pale hover:border-goo hover:text-goo">{did || 'Copy'}</button>
      <span role="status" className="sr-only">{did}</span>
    </div>
  )
}
