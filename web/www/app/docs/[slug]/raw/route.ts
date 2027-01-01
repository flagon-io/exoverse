import { raw } from '@/lib/docs'

/** /docs/<slug>.md, by the way of next.config.ts. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const text = await raw((await params).slug)
  return new Response(text ?? 'There is no such page', { status: text ? 200 : 404, headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
