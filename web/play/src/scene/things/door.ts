/**
 * A door in the air: goo that turns around itself, taller than wide and as thick as a pillow, with an edge that never holds still. And one in a frame, which is a
 * sheet from post to post. Both have the color that the story gives them.
 */
import * as T from 'three'
import { still } from '@/scene/earth/land'
import { GOO } from '@/game/places/towns'

/** How the edge of a door is cut, for whoever has bought another one on Exo. at: from its middle, 1 at its edge. The color is what the story says, and not for sale. */
const EDGES: Record<string, [r: string, after?: string]> = {
  usual: ['float e = atan(q.y, q.x); float r = length(q) / (0.93 + 0.045 * sin(e * 3.0 + time * 2.3) + 0.03 * sin(e * 5.0 - time * 3.1) + 0.02 * sin(e * 9.0 + time * 4.3));'],
  saw: ['float e = atan(q.y, q.x); float r = length(q) / (0.86 + 0.13 * abs(fract(e * 3.0239 + time * 0.12) * 2.0 - 1.0));', 'if (r > 0.88 && r < 0.96) c = mix(tint, vec3(1.0), 0.72);'],
  pixels: ['q = (floor(q * vec2(9.0, 13.8) / 1.12 + 0.5)) * 1.12 / vec2(9.0, 13.8); float r = length(q) / (0.95 + 0.05 * sin(floor(time * 3.0) * 2.4 + floor(atan(q.y, q.x) * 3.0)));', 'if (r > 0.86) c = mod(floor(q.x * 8.0 + 40.0) + floor(q.y * 12.3 + 40.0) + floor(time * 3.0), 2.0) < 1.0 ? vec3(0.1, 0.07, 0.15) : mix(tint, vec3(1.0), 0.5);'],
  petals: ['float e = atan(q.y, q.x) + time * 0.22; float s = abs(sin(e * 4.5)); float r = length(q) / (0.7 + 0.3 * sqrt(s));', 'if (r > 0.62) { c = mix(tint, vec3(1.0), 0.58); if (s < 0.16 || r > 0.94 || r < 0.645) c = vec3(0.1, 0.07, 0.15); else if (abs(s - 1.0) < 0.012) c = mix(tint, vec3(1.0), 0.2); }'],
  eyes: ['float e = atan(q.y, q.x); float r = length(q) / 0.98;', `
    float which = floor(e * 2.0690 + 6.5); float m = (which - 6.0) / 2.0690;
    vec2 d = (q - 0.855 * vec2(cos(m), sin(m))) * vec2(2.8, 4.3);
    float shut = step(0.94, sin(time * 1.3 + which * 5.1)); float l = length(d * vec2(1.0, 1.0 + shut * 6.0));
    vec2 look = 0.13 * vec2(sin(time * 0.7 + floor(which / 4.0)), cos(time * 0.9));
    if (r > 0.735) c = tint * 0.4;
    if (l < 0.4) c = vec3(0.1, 0.07, 0.15); if (l < 0.34) c = vec3(1.0); if (l < 0.34 && length(d - look) < 0.16) c = vec3(0.1, 0.07, 0.15);
    if (r > 0.965) c = vec3(0.1, 0.07, 0.15);`],
}
/** The end of the shader, where the color is known. */
const LAST = 'gl_FragColor = vec4(c, 1.0);'
const cutBy = ([r, after = '']: [string, string?]) => GOO.replace('void main() {', 'void main() { vec2 q = at;').replace('float r = length(at);', r).replace('atan(at.y, at.x)', 'atan(q.y, q.x)').replace(LAST, `${after} ${LAST}`)

/** How far out the edge is, all the way around. The same as in EDGES, for the body between the two faces. */
const RIMS: Record<string, string> = {
  usual: '0.93 + 0.045 * sin(e * 3.0 + time * 2.3) + 0.03 * sin(e * 5.0 - time * 3.1) + 0.02 * sin(e * 9.0 + time * 4.3)',
  saw: '0.86 + 0.13 * abs(fract(e * 3.0239 + time * 0.12) * 2.0 - 1.0)',
  pixels: '0.93',
  petals: '0.7 + 0.3 * sqrt(abs(sin((e + time * 0.22) * 4.5)))',
  eyes: '0.98',
}
/** In feet: how thick it is at its edge, and how far each of its faces swells out in the middle. A door has to be found from the side as well, and nobody may run into the inside of it: rules/things/doorway.ts takes them a bit before that. */
const [THICK, SWELL] = [0.9, 0.35]
/** From the shader's measure to feet: across, up, and where its middle is. */
const [ACROSS, HIGH, MIDDLE] = [2.5, 4.3 / 1.12, 4]
const FACE = `varying vec2 at; void main() { at = (uv * 2.0 - 1.0) * 1.12; vec3 p = position; p.z = sign(p.z) * (${(THICK / 2).toFixed(3)} + ${SWELL.toFixed(3)} * max(0.0, 1.0 - dot(at, at))); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`
const rimBy = (rim: string) => `attribute vec2 way; uniform float time; varying vec2 on;
  void main() { on = way; float e = way.x; float v = way.y * 1.5708; float r = (${rim}) * 0.985 + 0.07 * cos(v);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(e) * r * ${ACROSS.toFixed(3)}, ${MIDDLE.toFixed(3)} + sin(e) * r * ${HIGH.toFixed(4)}, sin(v) * ${(THICK / 2).toFixed(3)}, 1.0); }`
// the same three tones as its faces, running around it, and ink along both edges
const RIM = /* glsl */ `uniform float time; uniform vec3 tint; varying vec2 on;
  void main() {
    float n = sin(on.x * 6.0 - time * 2.4 + on.y * 1.8 + 0.8 * sin(on.x * 11.0 + time * 1.3));
    float w = min(0.5, fwidth(n) + 0.01);
    vec3 c = mix(tint * 0.45, tint, smoothstep(-0.35 - w, -0.35 + w, n));
    c = mix(c, mix(tint, vec3(1.0), 0.65), smoothstep(0.62 - w, 0.62 + w, n));
    c = mix(c, vec3(0.1, 0.07, 0.15), step(0.86, abs(on.y)));
    gl_FragColor = vec4(c, 1.0);
  }`
const AROUND = 120
let shape: { faces: T.BufferGeometry; rim: T.BufferGeometry } | null = null
/** One for all of them: two faces that swell, and the band between them. */
function shaped() {
  if (shape) return shape
  const plane = new T.PlaneGeometry(5.6, 8.6, 14, 20).translate(0, MIDDLE, 0)
  const [p, uv, ix] = [plane.getAttribute('position'), plane.getAttribute('uv'), [...plane.index!.array]]
  const faces = new T.BufferGeometry()
  faces.setAttribute('position', new T.Float32BufferAttribute([1, -1].flatMap((k) => Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), (k * THICK) / 2]).flat()), 3))
  faces.setAttribute('uv', new T.Float32BufferAttribute([...uv.array, ...uv.array], 2))
  faces.setIndex([...ix, ...ix.map((i) => i + p.count)])
  plane.dispose()
  const CROSS = 6
  const spots = Array.from({ length: AROUND + 1 }, (_, i) => Array.from({ length: CROSS + 1 }, (_, j) => [(i / AROUND) * Math.PI * 2 - Math.PI, (j / CROSS) * 2 - 1])).flat()
  const rim = new T.BufferGeometry()
  rim.setAttribute('position', new T.Float32BufferAttribute(spots.flatMap(([e, v]) => [Math.cos(e) * ACROSS, MIDDLE + Math.sin(e) * HIGH, (v * THICK) / 2]), 3))
  rim.setAttribute('way', new T.Float32BufferAttribute(spots.flat(), 2))
  const at = (i: number, j: number) => i * (CROSS + 1) + j
  rim.setIndex(Array.from({ length: AROUND }, (_, i) => Array.from({ length: CROSS }, (_, j) => [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)])).flat(2))
  return (shape = { faces, rim })
}

/** Blue unless one says otherwise: it is the only color that anybody but the player has. */
export function buildDoor(color = '#3f9dff', edge: string | null = null) {
  const uniforms = { time: { value: 0 }, tint: { value: new T.Color(color) } }
  const m = still(new T.ShaderMaterial({ uniforms, side: T.DoubleSide, vertexShader: FACE,
    fragmentShader: cutBy(EDGES[edge ?? 'usual'] ?? EDGES.usual) }))
  const around = still(new T.ShaderMaterial({ uniforms, side: T.DoubleSide, vertexShader: rimBy(RIMS[edge ?? 'usual'] ?? RIMS.usual), fragmentShader: RIM }))
  const { faces, rim } = shaped()
  const root = new T.Group().add(new T.Mesh(faces, m), new T.Mesh(rim, around))
  let [size, to] = [0, 1]
  return {
    root,
    /** Opens it, or lets it close. */
    open: (on: boolean) => void (to = +on),
    gone: () => !to && size < 0.02,
    color: (c: string) => void uniforms.tint.value.set(c),
    tick(seconds: number) {
      uniforms.time.value += seconds
      size += (to - size) * (1 - Math.exp(-(to ? 5 : 9) * seconds))
      const wide = size + (to ? Math.sin(size * Math.PI) * 0.25 : 0)
      root.scale.set(Math.max(0.001, wide), Math.max(0.001, size), Math.min(1, Math.max(0.001, wide)))
    },
    dispose() {
      root.removeFromParent()
      m.dispose()
      around.dispose()
    },
  }
}
export type Door = ReturnType<typeof buildDoor>

const SHEET = /* glsl */ `
  uniform float time; uniform float open; uniform vec3 tint; uniform vec2 size; uniform vec3 near; varying vec2 at;
  float dot_(vec2 p, float many, float pace) {
    p.y -= time * pace; vec2 i = floor(p * many); vec2 f = fract(p * many) - 0.5;
    float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
    return h > 0.86 ? length(f - 0.28 * vec2(sin(time * 1.3 + h * 40.0), cos(h * 90.0))) / (0.1 + 0.6 * (h - 0.86)) : 9.0;
  }
  void main() {
    vec2 p = at * size * 0.5; vec2 edge = size * 0.5 - abs(p);
    float in_ = min(edge.x, edge.y);
    // it opens from the middle, until it has reached every side of its frame
    if (open < 0.999) {
      float a = atan(at.y, at.x);
      if (max(abs(at.x), abs(at.y)) > open * (1.0 + 0.1 * sin(a * 5.0 + time * 6.0) + 0.05 * sin(a * 9.0 - time * 8.0))) discard;
    }
    // slow currents that climb, and curl into each other on the way
    vec2 q = p * 0.54; q.y -= time * 0.22;
    for (int i = 0; i < 3; i++) q += vec2(0.62 * sin(q.y * 1.9 + time * 0.55 + float(i) * 1.7), 0.5 * cos(q.x * 2.1 - time * 0.42 + float(i) * 2.3));
    float ring = near.z * sin(length((p - near.xy) * vec2(1.0, 0.7)) * 3.4 - time * 6.0) * exp(-length(p - near.xy) * 0.42);
    float n = sin(q.x * 3.1 + 0.9 * sin(q.y * 2.3)) * 0.8 + 0.2 * sin(q.y * 4.1 - time) + ring * 0.9;
    float w = min(0.5, fwidth(n) + 0.01);
    vec3 pale = mix(tint, vec3(1.0), 0.62);
    vec3 c = mix(tint * 0.42, tint * 0.72, smoothstep(-0.55 - w, -0.55 + w, n));
    c = mix(c, tint, smoothstep(0.05 - w, 0.05 + w, n));
    c = mix(c, pale, smoothstep(0.74 - w, 0.74 + w, n));
    // what is carried up in it
    float far = smoothstep(0.25, 0.1, fwidth(p.x) * 3.0);
    c = mix(c, mix(tint, vec3(1.0), 0.85), far * step(min(dot_(p, 0.9, 0.9), dot_(p + 3.7, 1.4, 1.5)), 1.0));
    // where it licks at the frame it is bright, and then there is ink
    float lick = 0.2 + 0.08 * sin(p.x * 2.6 + p.y * 3.1 + time * 2.4) + 0.05 * sin(p.y * 5.3 - time * 3.7);
    c = mix(c, pale, step(in_, lick)); c = mix(c, vec3(0.1, 0.07, 0.15), step(in_, 0.07));
    gl_FragColor = vec4(c, 1.0);
  }`
/** A door that has a frame: it fills it, from side to side and from top to bottom, and one walks right through. It stands on the ground, and w and h are in feet. */
export function buildSheet(w: number, h: number, color = '#3f9dff') {
  const uniforms = { time: { value: (w * 7 + h) % 20 }, open: { value: 0 }, tint: { value: new T.Color(color) }, size: { value: new T.Vector2(w, h) }, near: { value: new T.Vector3() } }
  const m = still(new T.ShaderMaterial({ uniforms, side: T.DoubleSide, vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: SHEET }))
  const g = new T.PlaneGeometry(w, h).translate(0, h / 2, 0)
  const root = new T.Group().add(new T.Mesh(g, m))
  let to = 1
  return {
    root,
    open: (on: boolean) => void (to = +on),
    gone: () => !to && uniforms.open.value < 0.02,
    color: (c: string) => void uniforms.tint.value.set(c),
    /** Whoever comes close makes rings in it. along: how far to its right they stand, away: how far off. */
    feels: (along: number, away: number) => void uniforms.near.value.set(along, h * -0.5 + 4.4, Math.max(0, 1 - away / 9)),
    tick(seconds: number) {
      uniforms.time.value += seconds
      const o = uniforms.open
      o.value = to - o.value < 0.002 && to ? 1 : o.value + (to - o.value) * (1 - Math.exp(-(to ? 4 : 9) * seconds))
      root.visible = o.value > 0.01
    },
    dispose() {
      root.removeFromParent()
      g.dispose()
      m.dispose()
    },
  }
}
export type Sheet = ReturnType<typeof buildSheet>
