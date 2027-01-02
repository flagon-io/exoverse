'use client'
/** What speaks up by itself: a page of the notebook, a telegram, a phone. People don't, one goes to them: see rules/people/voices.ts. */
import { useEffect } from 'react'
import { useHud } from '@/state/game'
import { covered, travelling } from '@/game/portal'
import { calmed, speakUp, useStory } from '@/state/story'

export function Voices() {
  const s = useStory()
  const { film, talk, letter, over, big, place } = useHud()
  const free = film === null && !talk && !letter && !over && !big && !place
  useEffect(() => {
    if (!free) return
    // what one has just done is said first
    const t = setTimeout(function look() { if (travelling() || covered() || calmed()) return void (again = setTimeout(look, 700)); speakUp() }, 2200)
    let again: ReturnType<typeof setTimeout> | undefined
    return () => { clearTimeout(t); clearTimeout(again) }
  }, [s, free])
  return null
}
