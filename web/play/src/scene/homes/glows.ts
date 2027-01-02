/** All that gives light on a floor of a house, in one mesh: each of them has its own corners in it, and how bright they are is written next to them. */
import * as T from 'three'

/** As everything else that is painted by its corners, and with a light of its own in each. */
function glowing() {
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  m.onBeforeCompile = (shader, renderer) => {
    T.Material.prototype.onBeforeCompile.call(m, shader, renderer)
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute vec3 glow;\nvarying vec3 glows;\nvoid main() {\n  glows = glow;')
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 glows;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += glows;')
  }
  m.customProgramCacheKey = () => `glows ${T.Material.prototype.customProgramCacheKey.call(m)}`
  return m
}

export class Glows {
  private readonly pieces: { id: string; shape: T.BufferGeometry; color?: T.Color }[] = []
  private readonly ink: Float32Array[] = []
  private readonly at = new Map<string, [from: number, to: number]>()
  private glow: T.BufferAttribute | null = null
  /** A piece of a lamp, where it hangs. color: of all of it, if its corners have none. */
  add(id: string, shape: T.BufferGeometry, color?: T.Color) { this.pieces.push({ id, shape: shape.index ? shape.toNonIndexed() : shape, color }) }
  line(points: ArrayLike<number>) { this.ink.push(Float32Array.from(points)) }
  /** One mesh, which knows whose each of its triangles is, and its ink. */
  build(lines: T.Material): T.Object3D[] {
    if (!this.pieces.length) return []
    const many = this.pieces.reduce((n, p) => n + p.shape.getAttribute('position').count, 0)
    const [points, normals, colors] = [new Float32Array(many * 3), new Float32Array(many * 3), new Float32Array(many * 3)]
    const ends: [last: number, id: string][] = []
    let n = 0
    for (const { id, shape, color } of this.pieces) {
      const [p, q, c] = ['position', 'normal', 'color'].map((k) => shape.getAttribute(k) as T.BufferAttribute | undefined)
      const from = n
      for (let i = 0; i < p!.count; i++, n++) for (let k = 0; k < 3; k++) {
        points[n * 3 + k] = p!.getComponent(i, k)
        normals[n * 3 + k] = q!.getComponent(i, k)
        colors[n * 3 + k] = color ? [color.r, color.g, color.b][k] : c!.getComponent(i, k)
      }
      this.at.set(id, [from, n])
      ends.push([n / 3, id])
      shape.dispose()
    }
    const g = new T.BufferGeometry()
    for (const [name, list] of [['position', points], ['normal', normals], ['color', colors]] as const) g.setAttribute(name, new T.BufferAttribute(list, 3))
    g.setAttribute('glow', (this.glow = new T.BufferAttribute(new Float32Array(many * 3), 3)))
    const mesh = new T.Mesh(g, glowing())
    mesh.castShadow = false
    mesh.receiveShadow = true
    mesh.userData.ends = ends
    if (!this.ink.length) return [mesh]
    const all = new Float32Array(this.ink.reduce((s, l) => s + l.length, 0))
    let to = 0
    for (const l of this.ink) { all.set(l, to); to += l.length }
    const ink = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(all, 3)), lines)
    ink.raycast = () => {} // aiming goes by the faces
    return [mesh, ink]
  }
  /** How one of them shines from now on. */
  set(id: string, { r, g, b }: T.Color) {
    const at = this.at.get(id)
    if (!at || !this.glow) return
    const list = this.glow.array
    const k = at[0] * 3
    if (list[k] === Math.fround(r) && list[k + 1] === Math.fround(g) && list[k + 2] === Math.fround(b)) return
    for (let i = k; i < at[1] * 3; i += 3) { list[i] = r; list[i + 1] = g; list[i + 2] = b }
    this.glow.needsUpdate = true
  }
}
