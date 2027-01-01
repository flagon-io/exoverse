import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import { picture } from '@/lib/issues'

/** The pictures of the comics. They aren't in public/, since a page that isn't out yet can't be asked for either. */
export async function GET(ask: Request, { params }: RouteContext<'/comics/[issue]/[file]'>) {
  const { issue, file } = await params
  const found = await picture(issue, file)
  if (!found) return new Response('There is nothing here.', { status: 404 })
  const { path, size, type } = found
  const headers: Record<string, string> = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': process.env.NODE_ENV === 'development' ? 'no-cache' : 'public, max-age=86400, stale-while-revalidate=604800' }
  // some browsers only play a film that they can ask for in parts
  const part = /^bytes=(\d*)-(\d*)$/.exec(ask.headers.get('range') ?? '')
  let [start, end] = [0, size - 1]
  if (part && (part[1] || part[2])) {
    if (part[1]) { start = Number(part[1]); if (part[2]) end = Math.min(end, Number(part[2])) } else start = Math.max(0, size - Number(part[2]))
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`
  }
  return new Response(Readable.toWeb(createReadStream(path, { start, end })) as ReadableStream, { status: headers['Content-Range'] ? 206 : 200, headers: { ...headers, 'Content-Length': String(end - start + 1) } })
}
