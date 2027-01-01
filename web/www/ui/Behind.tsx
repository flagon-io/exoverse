import type { ReactNode } from 'react'
import { ch, PLACES } from '@/lib/safe'
import { More } from './bits'
import Shut from './Shut'
import { Either, Spoil } from './spoil'

/**
 * The page of a place or of somebody that one is meant to find by oneself: a shut door, and the button that opens it. Whoever got here by a link sees that first. The
 * button stands in the same spot before and after, and children is the page as it is behind the door. id: what else it goes by, if it is told somewhere else too.
 */
export default function Behind({ id, place = id, title, line, back = ['/places', 'Places'], children }: { id: string; /** Whose door it is, in lib/safe.ts. */ place?: string; title: string; line: string; back?: [string, string]; children: ReactNode }) {
  const { chapter } = PLACES[place]!
  return (
    <div className="relative">
      <Spoil id={id} at={ch(chapter)} about={title} className="absolute! top-[92px] left-[max(20px,5*var(--vw),50%-800px)] z-20" />
      <Either id={id} real={children} safe={
        <header className="relative flex min-h-[92svh] flex-col justify-end overflow-hidden bg-ink">
          <Shut id={place} />
          <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/40 via-45% to-transparent" />
          <div className="pad relative pt-52 pb-[calc(8*var(--vw))]">
            <h1 className="h-huge inked max-w-[9em]">{title}</h1>
            <p className="mt-4 max-w-[32em] text-[1.25em] leading-snug font-semibold">{line}</p>
            <p className="mt-4 max-w-[34em]">You are a bit early, that’s all. In the game you get here in {ch(chapter)}. If you would rather know now, open it.</p>
            <p className="mt-7"><More href={back[0]}>{back[1]}</More></p>
          </div>
        </header>} />
    </div>
  )
}
