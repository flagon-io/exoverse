/** Has the browser keep something as a file. */
export function download(what: Blob, name: string) {
  const url = URL.createObjectURL(what)
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
/** All of a file from the server, or an error in words: never a part of one. */
export async function whole(url: string) {
  const r = await fetch(url).catch(() => { throw new Error('The server can’t be reached. Check the connection, and try again') })
  if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? `The server answered ${r.status}`)
  return r.blob().catch(() => { throw new Error('It broke off on the way. Try again') })
}
