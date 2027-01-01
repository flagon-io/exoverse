'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import Film from '@/ui/Film'

/** A page that broke. The bar on top and the foot are still there. */
export default function Broken({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error])
  return (
    <section className="relative flex min-h-svh flex-col justify-end overflow-hidden bg-ink">
      <Film name="lab" on={false} first className="absolute inset-0" />
      <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/45 via-55% to-ink/10" />
      <div className="pad relative pt-40 pb-[calc(7*var(--vw))]">
        <h1 className="h-huge inked">That was us</h1>
        <p className="mt-6 max-w-[32em] text-[1.15em]">Something on our side broke while making this page. It wasn’t anything you touched. Trying again often helps.</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-9 gap-y-6">
          <button onClick={() => retry()} className="press loud border-3 border-ink px-10 py-4 text-[clamp(28px,2.4*var(--vw),46px)] text-night shadow-block active:translate-1 active:shadow-none">Try again</button>
          <Link href="/" className="loud text-[clamp(22px,1.7*var(--vw),32px)] underline decoration-3 underline-offset-6 hover:text-goo">Back to the start</Link>
        </div>
      </div>
    </section>
  )
}
