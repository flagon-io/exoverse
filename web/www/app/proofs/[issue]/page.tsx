import { Comic, Script } from '@exoverse/comic'
import { notFound } from 'next/navigation'
import { proofs } from '@/lib/issues'
import { More } from '@/ui/bits'

export const metadata = { title: 'Proofs', robots: { index: false } }

export default async function Page({ params }: PageProps<'/proofs/[issue]'>) {
  const { issue } = await params
  const it = (await proofs()).find((i) => i.id === issue)
  if (!it) notFound()
  return (
    <>
      <section className="pad bg-night pt-[84px] pb-[calc(8*var(--vw))]">
        <h1 className="sr-only">{it.name}</h1>
        <Comic link name={it.name} leaves={it.leaves} pics={`/comics/${it.id}/`} end={<><p className="loud h-big text-ink">The end</p><More href="/proofs">All of them</More></>} />
      </section>
      <section className="pad bg-deep pt-[calc(5*var(--vw))] pb-[calc(9*var(--vw))]"><div className="grid max-w-[46em] gap-7"><h2 className="h-big">The words</h2><Script leaves={it.leaves} /></div></section>
    </>
  )
}
