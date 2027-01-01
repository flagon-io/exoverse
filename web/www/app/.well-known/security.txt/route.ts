import { settings, SOURCE } from '@/lib/site'

/** For programs that look for whom to tell: securitytxt.org. It wants a day on which it runs out, so it says half a year from now. */
export async function GET() {
  const { site } = await settings()
  const until = new Date(Date.now() + 182 * 86_400_000).toISOString().slice(0, 10)
  return new Response(`Contact: ${SOURCE}/security/advisories/new\nExpires: ${until}T00:00:00.000Z\nPreferred-Languages: en\nCanonical: ${new URL('/.well-known/security.txt', site).href}\nPolicy: ${new URL('/security', site).href}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
