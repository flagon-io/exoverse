import { PAGES } from '@/lib/docs'
import { ABOUT, CONNECT, NAME, settings, SOURCE } from '@/lib/site'

/** What there is to read here, for an AI. */
export async function GET() {
  const { site } = await settings()
  const text = `# ${NAME}

> ${ABOUT}

If a player asked you to build their house, read ${CONNECT}/llms.txt and follow it.

## Docs

${PAGES.map((p) => `- [${p.name}](${new URL(`/docs/${p.slug}.md`, site)}): ${p.line}`).join('\n')}
- [Source](${SOURCE}): the game, the server and this site.
`
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
