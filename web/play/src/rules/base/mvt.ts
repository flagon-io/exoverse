/** Reads the vector tiles that web maps are made of. Nothing in here needs a page or a server. */
type Value = string | number | boolean
export type Feature = { layer: string; type: number; tags: Record<string, Value>; rings: [x: number, y: number][][] }

/** Reads a Mapbox vector tile. Coordinates come back as shares of the tile. only: the layers somebody wants, as the others are half of the work. */
export function features(all: Uint8Array, only?: ReadonlySet<string>): Feature[] {
  const view = new DataView(all.buffer, all.byteOffset, all.byteLength)
  let at = 0
  const varint = () => {
    let [out, by] = [0, 1]
    for (;;) {
      if (at >= all.length) throw new Error('the map tile ends too early')
      const b = all[at++]
      out += (b & 127) * by
      if (b < 128) return out
      by *= 128
    }
  }
  /** Goes over the fields of a message up to `end`. The visitor reads what it wants; the rest is skipped. */
  const each = (end: number, visit: (field: number, to: number) => void) => {
    while (at < end) {
      const key = varint()
      const [field, wire] = [Math.floor(key / 8), key % 8]
      const to = wire === 0 ? -1 : wire === 1 ? at + 8 : wire === 5 ? at + 4 : wire === 2 ? varint() + at : NaN
      if (!(to <= end)) throw new Error('that is not a map tile')
      visit(field, to)
      if (to >= 0) at = to
      else if (at === skipped) varint()
      skipped = at
    }
  }
  let skipped = -1
  const text = (to: number) => new TextDecoder().decode(all.subarray(at, to))
  const out: Feature[] = []
  const layer = (end: number) => {
    let [name, extent] = ['', 4096]
    const [keys, values, found]: [string[], Value[], { type: number; tags: number[]; shape: number[] }[]] = [[], [], []]
    each(end, (field, to) => {
      if (field === 1) name = text(to)
      else if (name && only && !only.has(name)) { if (to < 0) varint() }
      else if (field === 3) keys.push(text(to))
      else if (field === 4) {
        let value: Value = ''
        each(to, (kind, until) => {
          if (kind === 1) value = text(until)
          else if (kind === 2) value = view.getFloat32(at, true)
          else if (kind === 3) value = view.getFloat64(at, true)
          else {
            const n = varint()
            value = kind === 6 ? (n % 2 ? -(n + 1) / 2 : n / 2) : kind === 7 ? n > 0 : n
          }
        })
        values.push(value)
      } else if (field === 2) {
        const f = { type: 0, tags: [] as number[], shape: [] as number[] }
        each(to, (kind, until) => {
          if (kind === 2) while (at < until) f.tags.push(varint())
          else if (kind === 3) f.type = varint()
          else if (kind === 4) while (at < until) f.shape.push(varint())
          else if (until < 0) varint()
        })
        found.push(f)
      } else if (field === 5) extent = varint()
      else if (to < 0) varint()
    })
    if (only && !only.has(name)) return
    for (const f of found) {
      const rings: [number, number][][] = []
      let [x, y] = [0, 0]
      for (let i = 0; i < f.shape.length; ) {
        const [what, n] = [f.shape[i] & 7, f.shape[i++] >> 3]
        if (what === 7) continue
        for (let k = 0; k < n && i + 1 < f.shape.length + 1; k++) {
          const [p, q] = [f.shape[i++], f.shape[i++]]
          x += (p >> 1) ^ -(p & 1)
          y += (q >> 1) ^ -(q & 1)
          if (what === 1) rings.push([])
          rings.at(-1)?.push([x / extent, y / extent])
        }
      }
      const tags: Record<string, Value> = {}
      for (let i = 0; i + 1 < f.tags.length; i += 2) tags[keys[f.tags[i]]] = values[f.tags[i + 1]]
      out.push({ layer: name, type: f.type, tags, rings })
    }
  }
  each(all.length, (field, to) => {
    if (field === 3) layer(to)
    else if (to < 0) varint()
  })
  return out
}
