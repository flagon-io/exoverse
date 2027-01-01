import { notFound } from 'next/navigation'
import { page } from '@/lib/docs'
import { shared } from '@/lib/share'
import Guide from '@/ui/Guide'

type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const it = await page((await params).slug)
  return it ? shared(`/docs/${it.slug}`, 'card', 'A small patched-up spaceship passes the rings of Saturn', it.name, it.line) : {}
}
export default async function Doc({ params }: Props) {
  const it = await page((await params).slug)
  if (!it) notFound()
  return <Guide {...it} />
}
