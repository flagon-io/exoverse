/** Gets photos and videos ready to send. Photos are drawn again, which leaves out where they were taken, and videos get stills. */
const LONG = 2560
const canvasOf = (w: number, h: number) => {
  const k = Math.min(1, LONG / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * k)
  canvas.height = Math.round(h * k)
  return canvas
}
const jpeg = (c: HTMLCanvasElement) => new Promise<Blob | null>((done) => c.toBlob(done, 'image/jpeg', 0.88))

/** The photo as a JPEG; null when this browser can't read it. */
export async function redrawn(photo: Blob): Promise<Blob | null> {
  try {
    const image = await createImageBitmap(photo)
    const c = canvasOf(image.width, image.height)
    c.getContext('2d')!.drawImage(image, 0, 0, c.width, c.height)
    image.close()
    return await jpeg(c)
  } catch {
    return null
  }
}

const event = (el: HTMLElement, name: string, wait: number) =>
  new Promise<void>((done, fail) => {
    const timer = setTimeout(() => fail(new Error(`no ${name}`)), wait)
    el.addEventListener(name, () => (clearTimeout(timer), done()), { once: true })
    el.addEventListener('error', () => (clearTimeout(timer), fail(new Error('unreadable'))), { once: true })
  })
/** Stills spread over a video, about one every two seconds. Whoever works on the model can look at those without a player. */
export async function* stills(video: Blob, most = 24): AsyncGenerator<{ at: number; still: Blob }> {
  const url = URL.createObjectURL(video)
  const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' })
  try {
    v.src = url
    v.load()
    await event(v, 'loadeddata', 15_000)
    // a recording made in a browser may not know its own length
    if (!Number.isFinite(v.duration)) {
      v.currentTime = 1e7
      await event(v, 'seeked', 15_000)
    }
    const long = Number.isFinite(v.duration) ? v.duration : v.currentTime
    const n = Math.max(1, Math.min(most, Math.ceil(long / 2)))
    const c = canvasOf(v.videoWidth, v.videoHeight)
    for (let i = 0; i < n; i++) {
      const at = (long * (i + 0.5)) / n
      v.currentTime = at
      await event(v, 'seeked', 10_000)
      c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
      const still = await jpeg(c)
      if (still) yield { at, still }
    }
  } finally {
    v.removeAttribute('src')
    v.load()
    URL.revokeObjectURL(url)
  }
}

/** Sends a file and tells how far it is; fetch can't do that yet. */
export const upload = (url: string, file: Blob, progress: (share: number) => void = () => {}) =>
  new Promise<{ id: string }>((done, fail) => {
    const r = new XMLHttpRequest()
    r.open('POST', url)
    r.responseType = 'json'
    r.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    r.upload.onprogress = (e) => progress(e.loaded / e.total)
    r.onload = () => (r.status < 300 ? done(r.response as { id: string }) : fail(new Error((r.response as { error?: string } | null)?.error ?? `The server answered ${r.status}`)))
    r.onerror = () => fail(new Error('The connection was lost'))
    r.send(file)
  })
