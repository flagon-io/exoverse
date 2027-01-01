/** Reads and writes models as GLB, as far as ours go: triangles, one flat color for each part, nothing else. Nothing in here needs a page. */

/** A part in one color: three numbers for each corner, three corners for each triangle. normals: a direction for each corner, for
 * whatever isn't lit the way it is bent. lines: ink, as pairs of corners. */
export type Part = { name: string; mesh: string; color: string; corners: Float32Array; triangles: Uint32Array; normals?: Float32Array; lines?: Uint32Array }
/** One of somebody else's: with the picture on it, where on that each corner is, and a color for each corner. */
export type Worn = Part & { picture?: number; on?: Float32Array; shades?: Float32Array }
type Node = { mesh?: number; children?: number[]; matrix?: number[]; scale?: number[]; translation?: number[]; rotation?: number[] }
type View = { byteOffset?: number; byteLength: number; byteStride?: number }
type Accessor = { bufferView?: number; type?: string; byteOffset?: number; componentType: number; count: number }
type Gltf = {
  scene?: number; scenes: { nodes: number[] }[]; nodes: Node[]; accessors: Accessor[]; bufferViews: View[]
  meshes: { name?: string; primitives: { attributes: { POSITION: number; NORMAL?: number; TEXCOORD_0?: number; COLOR_0?: number }; indices?: number; material?: number; mode?: number }[] }[]
  materials?: { name?: string; pbrMetallicRoughness?: { baseColorFactor?: number[]; baseColorTexture?: { index: number; extensions?: { KHR_texture_transform?: { offset?: number[]; scale?: number[] } } } } }[]
  textures?: { source?: number }[]; images?: { bufferView?: number; mimeType?: string }[]; extensionsRequired?: string[]
}
const KINDS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as const
const FULL = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535, 5125: 1, 5126: 1 } as const

/** By columns, as in the file. */
const times = (a: number[], b: number[]) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + (i % 4)] * b[Math.floor(i / 4) * 4 + k], 0))
const own = ({ matrix, scale: [a, b, c] = [1, 1, 1], translation: [u, v, w] = [0, 0, 0], rotation: [x, y, z, q] = [0, 0, 0, 1] }: Node) => matrix ?? [
  (1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * q) * a, 2 * (x * z - y * q) * a, 0,
  2 * (x * y - z * q) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * q) * b, 0,
  2 * (x * z + y * q) * c, 2 * (y * z - x * q) * c, (1 - 2 * (x * x + y * y)) * c, 0,
  u, v, w, 1,
]
export const curve = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
export const straight = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const hex = (c: number[]) => `#${c.slice(0, 3).map((v) => Math.round(Math.min(1, Math.max(0, curve(v))) * 255).toString(16).padStart(2, '0')).join('')}`

/** The text of a file, and where its numbers begin. */
function opened(bytes: Uint8Array) {
  const head = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.length < 28 || head.getUint32(0, true) !== 0x46546c67) throw new Error('that is not a GLB')
  const long = head.getUint32(12, true)
  return { head, start: 28 + long, g: JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + long))) as Gltf }
}
/** The pictures in it, as the files they are. */
export function picturesOf(bytes: Uint8Array): ({ kind: string; bytes: Uint8Array } | null)[] {
  const { g, start } = opened(bytes)
  return (g.images ?? []).map(({ bufferView, mimeType }) => {
    const v = bufferView === undefined ? undefined : g.bufferViews[bufferView]
    return v ? { kind: mimeType ?? '', bytes: bytes.subarray(start + (v.byteOffset ?? 0), start + (v.byteOffset ?? 0) + v.byteLength) } : null
  })
}
/** What a file can ask for that is only about how shiny it is, or that is read here. */
const HARMLESS = /^(KHR_materials_|KHR_mesh_quantization$|KHR_texture_transform$|KHR_lights_|EXT_texture_webp$)/

export function readGlb(bytes: Uint8Array): Part[] { return read(bytes) }
/** The same with what is on it, for a model that somebody brings. */
export function readWorn(bytes: Uint8Array): Worn[] {
  const asks = opened(bytes).g.extensionsRequired?.find((e) => !HARMLESS.test(e))
  if (asks) throw new Error(/draco|meshopt/i.test(asks) ? 'this file is compressed. Save it again as GLB without compression (Draco or Meshopt)' : `this file needs ${asks}, which can’t be read here`)
  return read(bytes, true)
}
function read(bytes: Uint8Array, worn = false): Worn[] {
  const { head, start, g } = opened(bytes)
  const numbers = (i: number, each: number, whole = false) => {
    const a = g.accessors[i]
    if (a.bufferView === undefined) return whole ? new Uint32Array(a.count * each) : new Float32Array(a.count * each)
    const v = g.bufferViews[a.bufferView]
    const kind = a.componentType as keyof typeof KINDS
    const size = KINDS[kind].BYTES_PER_ELEMENT
    const from = start + (v.byteOffset ?? 0) + (a.byteOffset ?? 0)
    const step = v.byteStride ?? size * each
    const read = ({ 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' } as const)[kind]
    const out = whole ? new Uint32Array(a.count * each) : new Float32Array(a.count * each)
    for (let n = 0; n < a.count; n++) for (let k = 0; k < each; k++) out[n * each + k] = head[read](from + n * step + k * size, true) / (whole ? 1 : FULL[kind])
    return out
  }
  const parts: Worn[] = []
  /** What is on a part besides its one color. */
  const on = ({ TEXCOORD_0: spots, COLOR_0: shade }: { TEXCOORD_0?: number; COLOR_0?: number }, picture?: { index: number; extensions?: { KHR_texture_transform?: { offset?: number[]; scale?: number[] } } }): Partial<Worn> => {
    const out: Partial<Worn> = {}
    if (shade !== undefined) {
      const each = g.accessors[shade].type === 'VEC4' ? 4 : 3
      const all = numbers(shade, each)
      out.shades = new Float32Array((all.length / each) * 3).map((_, i) => all[Math.floor(i / 3) * each + (i % 3)])
    }
    const source = picture && g.textures?.[picture.index]?.source
    if (picture && source !== undefined && spots !== undefined) {
      const { offset: [u, v] = [0, 0], scale: [a, b] = [1, 1] } = picture.extensions?.KHR_texture_transform ?? {}
      out.picture = source
      out.on = (numbers(spots, 2) as Float32Array).map((n, i) => (i % 2 ? v + n * b : u + n * a))
    }
    return out
  }
  const visit = (i: number, above: number[]) => {
    const node = g.nodes[i]
    const m = times(above, own(node))
    if (node.mesh !== undefined) for (const p of g.meshes[node.mesh].primitives) {
      // ink stands on the corners of the part before it
      if (p.mode === 1 && p.indices !== undefined && parts.length) { parts.at(-1)!.lines = numbers(p.indices, 1, true) as Uint32Array; continue }
      if ((p.mode ?? 4) !== 4) continue
      const raw = numbers(p.attributes.POSITION, 3) as Float32Array
      const corners = new Float32Array(raw.length)
      for (let c = 0; c < raw.length; c += 3) for (let k = 0; k < 3; k++) corners[c + k] = m[k] * raw[c] + m[4 + k] * raw[c + 1] + m[8 + k] * raw[c + 2] + m[12 + k]
      let normals: Float32Array | undefined
      if (p.attributes.NORMAL !== undefined) {
        const from = numbers(p.attributes.NORMAL, 3) as Float32Array
        normals = new Float32Array(from.length)
        for (let c = 0; c < from.length; c += 3) {
          const to = [0, 1, 2].map((k) => m[k] * from[c] + m[4 + k] * from[c + 1] + m[8 + k] * from[c + 2])
          const long = Math.hypot(...to) || 1
          for (let k = 0; k < 3; k++) normals[c + k] = to[k] / long
        }
      }
      const paint = p.material === undefined ? undefined : g.materials?.[p.material]
      parts.push({ name: paint?.name ?? '', mesh: g.meshes[node.mesh].name ?? '', color: hex(paint?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1]), corners, ...(normals && { normals }), ...(worn && on(p.attributes, paint?.pbrMetallicRoughness?.baseColorTexture)), triangles: p.indices === undefined ? Uint32Array.from({ length: raw.length / 3 }, (_, n) => n) : (numbers(p.indices, 1, true) as Uint32Array) })
    }
    node.children?.forEach((c) => visit(c, m))
  }
  g.scenes[g.scene ?? 0].nodes.forEach((n) => visit(n, own({})))
  return parts
}

/** Corners take 16 bits for each direction, which for a tower of a thousand feet is a third of an inch. */
export function writeGlb(parts: Pick<Part, 'color' | 'corners' | 'triangles' | 'normals' | 'lines'>[], about: object): Uint8Array {
  const most = parts.reduce((m, p) => p.corners.reduce((n, v) => Math.max(n, Math.abs(v)), m), 0)
  const chunks: Uint8Array[] = []
  let at = 0
  const views: object[] = []
  const add = (a: Int8Array | Int16Array | Uint16Array | Uint32Array, more: object) => {
    const b = new Uint8Array(Math.ceil(a.byteLength / 4) * 4)
    b.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength))
    chunks.push(b)
    views.push({ buffer: 0, byteOffset: at, byteLength: a.byteLength, ...more })
    at += b.length
    return views.length - 1
  }
  const accessors: object[] = []
  const primitives = parts.flatMap((p, material) => {
    const n = p.corners.length / 3
    const places = new Int16Array(n * 4) // four at a time, since the file wants them on whole words
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) places[i * 4 + k] = Math.round((p.corners[i * 3 + k] / most) * 32767)
    // as they are in the file, before anybody scales them: other programs take the size of a model from this
    const ends = [0, 1, 2].map((k) => { let [a, b] = [32767, -32767]; for (let i = 0; i < n; i++) { const v = places[i * 4 + k]; a = Math.min(a, v); b = Math.max(b, v) } return [a, b] })
    accessors.push({ bufferView: add(places, { byteStride: 8, target: 34962 }), componentType: 5122, normalized: true, count: n, type: 'VEC3', min: ends.map((e) => e[0]), max: ends.map((e) => e[1]) })
    const attributes: { POSITION: number; NORMAL?: number } = { POSITION: accessors.length - 1 }
    if (p.normals) {
      const ways = new Int8Array(n * 4)
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) ways[i * 4 + k] = Math.round(p.normals[i * 3 + k] * 127)
      attributes.NORMAL = accessors.push({ bufferView: add(ways, { byteStride: 4, target: 34962 }), componentType: 5120, normalized: true, count: n, type: 'VEC3' }) - 1
    }
    const small = n < 65_535
    const list = (of: Uint32Array) => accessors.push({ bufferView: add(small ? new Uint16Array(of) : of, { target: 34963 }), componentType: small ? 5123 : 5125, count: of.length, type: 'SCALAR' }) - 1
    return [{ attributes, indices: list(p.triangles), material }, ...(p.lines?.length ? [{ attributes: { POSITION: attributes.POSITION }, indices: list(p.lines), material, mode: 1 }] : [])]
  })
  const materials = parts.map((p) => ({ doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [...[1, 3, 5].map((i) => straight(parseInt(p.color.slice(i, i + 2), 16) / 255)), 1], metallicFactor: 0, roughnessFactor: 1 } }))
  const text = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0', extras: about }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, scale: [most, most, most] }], meshes: [{ primitives }], materials, accessors, bufferViews: views, buffers: [{ byteLength: at }] }))
  const long = Math.ceil(text.length / 4) * 4
  const out = new Uint8Array(28 + long + at)
  const head = new DataView(out.buffer)
  ;[0x46546c67, 2, out.length, long, 0x4e4f534a].forEach((v, i) => head.setUint32(i * 4, v, true))
  out.fill(32, 20, 20 + long)
  out.set(text, 20)
  head.setUint32(20 + long, at, true)
  head.setUint32(24 + long, 0x004e4942, true)
  let to = 28 + long
  for (const c of chunks) out.set(c, to), (to += c.length)
  return out
}
