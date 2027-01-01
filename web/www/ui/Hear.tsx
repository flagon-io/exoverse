'use client'

import { useEffect, useRef, useState } from 'react'
import type { Sound } from '@exoverse/comic'
import { type Noise, startNoise } from '@exoverse/comic/noise'

const KEY = 'loud border-3 border-ink bg-pale px-5 py-2.5 text-[22px] text-ink hover:bg-goo'
/** Somebody’s voice, or what a place sounds like, for whoever asks for it. */
export default function Hear({ say, low, at }: { say: string; low?: number; at?: Sound }) {
  const noise = useRef<Noise | null>(null)
  const [on, setOn] = useState(false)
  useEffect(() => () => { noise.current?.close(); noise.current = null }, [])
  const press = () => { const n = (noise.current ??= startNoise()); if (at) { n.at(on ? null : at); setOn(!on) } else n.mumble(low!, 12) }
  return <button type="button" className={KEY} aria-pressed={at && on} onClick={press}>{on ? 'Quiet, please' : say}</button>
}
