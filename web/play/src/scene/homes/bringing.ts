/** A 3D model from a file, on its way to become the outside of a home: its pictures are looked at here, since only a browser can open them. */
import { picturesOf } from '@/rules/base/glb'
import { BROUGHT, gather, type Gathered, MOST, type Picture } from '@/rules/home/outer/bring'

const DOTS = 512 // as wide as a picture has to be to tell what color a wall is
/** A breath for the page, so that it stays alive while a large file is worked on. */
const rest = () => new Promise<void>((done) => setTimeout(done))

async function look({ kind, bytes }: { kind: string; bytes: Uint8Array }): Promise<Picture | null> {
  try {
    const whole = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: kind }))
    const k = Math.min(1, DOTS / Math.max(whole.width, whole.height))
    const [w, h] = [Math.max(1, Math.round(whole.width * k)), Math.max(1, Math.round(whole.height * k))]
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const pen = canvas.getContext('2d', { willReadFrequently: true })
    if (!pen) return null
    pen.drawImage(whole, 0, 0, w, h)
    whole.close()
    const { data } = pen.getImageData(0, 0, w, h)
    const on = (v: number, n: number) => Math.min(n - 1, Math.floor((v - Math.floor(v)) * n))
    return (u, v) => { const i = (on(v, h) * w + on(u, w)) * 4; return [data[i], data[i + 1], data[i + 2]] }
  } catch {
    return null // a kind of picture that this browser doesn't know. The part keeps the color it has without it
  }
}

/** A model that was read, and a way to read it again without some of its parts. */
export type Opened = Gathered & { again: (without: readonly number[]) => Promise<Opened> }
/** Reads a file. It says in words what is wrong with one. most: what it may be in the end. */
export async function openModel(file: File, most = MOST): Promise<Opened> {
  if (file.size > BROUGHT.bytes) throw new Error(`it has ${Math.round(file.size / 1e6)} MB. ${BROUGHT.bytes / 1e6} is the most`)
  const bytes = new Uint8Array(await file.arrayBuffer())
  const pictures: (Picture | null)[] = []
  for (const p of picturesOf(bytes)) { pictures.push(p && (await look(p))); await rest() }
  const again = async (without?: readonly number[]): Promise<Opened> => ({ ...(await gather(bytes, pictures, rest, most, without)), again })
  return again()
}

const PIECE = 0x8000
/** Bytes as text that fits into a home file. */
export function asText(bytes: Uint8Array): string {
  let all = ''
  for (let i = 0; i < bytes.length; i += PIECE) all += String.fromCharCode(...bytes.subarray(i, i + PIECE))
  return btoa(all)
}
