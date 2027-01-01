/** The capitals there are. They are asked for once, and until they are here there are none. */
import type { Seat } from '@/rules/base/answers'
import { once } from '@/engine/base/once'
import { useEffect, useState } from 'react'
import { call } from './live'

const own = once('seats', () => ({ all: [] as Seat[], asked: null as Promise<Seat[]> | null }))
const ask = () => (own.asked ??= call<Seat[]>('GET', '/api/world/capitals').then((all) => (own.all = all), () => ((own.asked = null), own.all)))
export function seats(): Seat[] {
  if (!own.asked) void ask()
  return own.all
}
export function useSeats(): Seat[] {
  const [all, setAll] = useState(own.all)
  useEffect(() => {
    let gone = false
    void ask().then((a) => { if (!gone) setAll(a) })
    return () => void (gone = true)
  }, [])
  return all
}
