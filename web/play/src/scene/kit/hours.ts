/**
 * The light of Allhours, where every hour goes on at once. What time it is depends on where one stands, and it changes from one foot to the
 * next. So nobody paints a house for the night: whatever is dressed in here looks up its hour by itself, for every dot of it, and a car that
 * drives over the line is half in the morning and half at midnight. The sky does the same.
 */
import * as T from 'three'
import { still } from '@/scene/earth/land'

/** Where the hours change, in feet. The bar has both, and neither. */
export const LINE = { pit: -250, set: 60, stage: 88, sets: 104, august: 250, edge: 452, bar: { x: 28, z: -96, d: 64, high: 19 } }
const LIGHT: [sun: string, much: number, shade: string, much2: number, low: string, high: string, from: [number, number, number]][] = [
  ['#6f7fe0', 0.62, '#4a48a8', 0.42, '#43307e', '#0b0f33', [-0.5, 0.75, 0.45]], // midnight
  ['#fff6e2', 1.08, '#cfdcf8', 0.86, '#d9f0f5', '#4fa9e2', [0.7, 0.62, 0.55]], // nine in the morning
  ['#ffd08a', 1.3, '#cf8fa6', 0.74, '#ffc46a', '#f0806a', [0.9, 0.3, 0.18]], // the end of August, half past seven
  ['#ff8fe0', 0.78, '#7a4fb8', 0.6, '#d8399a', '#2c1560', [0.1, 0.55, -0.9]], // the last song
  ['#c9c4d8', 0.62, '#8f8aa8', 0.5, '#3a3548', '#1c1926', [0.3, 0.9, -0.4]], // between two shows
  ['#fff3dc', 1.08, '#f3e2d2', 0.92, '#d9f0f5', '#4fa9e2', [0.1, 0.6, -0.8]], // a set with its lamps on
  ['#ffb070', 0.95, '#e08a68', 0.72, '#43307e', '#0b0f33', [0.2, 0.9, 0.3]], // the bar, last call
  ['#fff1cf', 1.12, '#f0dcc4', 0.88, '#d9f0f5', '#4fa9e2', [0.9, 0.5, 0.2]], // the bar, too early
  ['#ffe6bc', 1.06, '#c79a92', 0.8, '#d8399a', '#2c1560', [-0.35, 0.8, 0.5]], // no hour at all: one lamp, high over the stage
]
const color = (c: string, k = 1) => new T.Color(c).multiplyScalar(k)
/** beat: how hard the last song hits right now. */
export const HOURS = { hTime: { value: 0 }, hBeat: { value: 0 }, hSun: { value: LIGHT.map((l) => color(l[0], l[1])) }, hShade: { value: LIGHT.map((l) => color(l[2], l[3])) }, hLow: { value: LIGHT.map((l) => color(l[4])) }, hHigh: { value: LIGHT.map((l) => color(l[5])) }, hFrom: { value: LIGHT.map((l) => new T.Vector3(...l[6]).normalize()) } }
/** Shines by itself, wherever it is. */
export const glow = (c: string, much = 1) => { const o = new T.Color(c).multiplyScalar(much); o.r += 8; return o }
/** A window. After dark, somebody is in below 0.5. */
export const pane = (u: number) => new T.Color(20 + u * 0.98, 0, 0)

const HOUR = /* glsl */ `
  uniform float hTime, hBeat; uniform vec3 hSun[9], hShade[9], hLow[9], hHigh[9], hFrom[9];
  int hourAt(vec3 p) {
    if (abs(p.x) < 27.6 && p.z < -96.4 && p.z > -159.6 && p.y < 19.0) return p.x < 0.0 ? 6 : 7;
    if (abs(p.x) < 13.0 && abs(p.z + 434.0) < 8.8 && p.y > 279.5 && p.y < 294.2) return 8;
    // the beach and the sea have one evening, however far one looks along them
    if (p.x > 366.0) return 2;
    if (p.z > 60.0) return p.z > 64.2 && p.z < 87.9 && abs(p.x) < 95.8 && p.y < 80.0 ? 5 : 4;
    if (p.z < -250.0) return 3;
    if (p.x > 250.0) return 2;
    return p.x < 0.0 ? 0 : 1;
  }
  float hHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float hNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hHash(i), hHash(i + vec2(1, 0)), f.x), mix(hHash(i + vec2(0, 1)), hHash(i + vec2(1, 1)), f.x), f.y); }
  float hCloud(vec2 p) { return hNoise(p) * 0.6 + hNoise(p * 2.1 + 7.0) * 0.28 + hNoise(p * 4.3 + 3.0) * 0.12; }
  /** The hours divide the sky as they do the street, some seven hundred feet up. Whoever is far into one has more of it. */
  int skyHour(vec3 eye, vec3 d, out vec2 q) {
    float up = max(d.y, 0.004);
    q = eye.xz + d.xz * (700.0 - min(eye.y, 500.0)) / up;
    float north = smoothstep(-200.0, -330.0, eye.z), south = smoothstep(40.0, 100.0, eye.z), east = smoothstep(190.0, 330.0, eye.x);
    // the ceiling behind the stage is a joke for people on the ground: from the air it would be a floor that hangs over the sea
    if (q.y > mix(1500.0, -2500.0, south) + max(0.0, eye.y - 60.0) * 500.0) return 4;
    if (q.y < -200.0 + 1200.0 * north && abs(q.x) < 40.0 + 3000.0 * north - (q.y + 200.0) * 0.3) return 3;
    if (q.x > mix(1500.0, -700.0, east)) return 2;
    return q.x < clamp(eye.x, -220.0, 120.0) * -2.5 ? 0 : 1;
  }
  vec3 skyOnce(vec3 eye, vec3 d) {
    vec2 q; int h = skyHour(eye, d, q);
    float e = max(d.y, 0.0);
    vec3 c = mix(hLow[h], hHigh[h], smoothstep(0.0, h == 2 ? 0.75 : 0.55, e));
    if (h == 2) c = mix(mix(vec3(1.0, 0.72, 0.30), vec3(1.0, 0.43, 0.27), smoothstep(0.02, 0.3, e)), vec3(0.42, 0.22, 0.50), smoothstep(0.3, 0.95, e));
    if (h == 4) { vec2 g = abs(fract(q / 260.0) - 0.5); if (max(g.x, g.y) > 0.485) c *= 0.55; if (length(g) < 0.05) c = vec3(1.0, 0.93, 0.72); return c; }
    if (h == 0 || h == 3) {
      vec2 s = vec2(atan(d.z, d.x) * 34.0, asin(clamp(d.y, -1.0, 1.0)) * 40.0), i = floor(s);
      float r = hHash(i);
      if (r > 0.72 && length(fract(s) - 0.1 - 0.8 * vec2(hHash(i + 3.0), hHash(i + 9.0))) < 0.03 + 0.05 * hHash(i + 5.0)) c = vec3(1.0, 0.96, 0.82);
      if (h == 0) { float m = dot(d, normalize(vec3(-0.52, 0.5, -0.69))); if (m > 0.9945) { c = vec3(1.0, 0.95, 0.78); if (dot(d, normalize(vec3(-0.50, 0.523, -0.69))) > 0.9955) c = vec3(0.075, 0.075, 0.21); } }
    }
    if (h == 2) { float m = dot(d, normalize(vec3(0.985, 0.115, 0.1))); if (m > 0.9945) return vec3(1.0, 0.97, 0.80); if (m > 0.987) c = mix(c, vec3(1.0, 0.86, 0.50), 0.75); }
    if (h == 3) { float a = atan(d.x, -d.z) * 9.0; float w = sin(a + sin(hTime * 0.23) * 2.0) * sin(a * 2.3 - hTime * 0.31); if (w > 0.45 - hBeat * 0.3 && e > 0.02) c = mix(c, vec3(1.0, 0.42, 0.78), 0.3); }
    float n = hCloud(q / 620.0 + hTime * 0.006), n2 = hCloud(q / 620.0 + hTime * 0.006 + vec2(0.16, -0.12));
    if (e > 0.045 && n > 0.62) {
      vec3 on = h == 0 ? vec3(0.13, 0.12, 0.34) : h == 1 ? vec3(1.0) : h == 2 ? vec3(1.0, 0.76, 0.55) : vec3(0.62, 0.16, 0.56);
      vec3 under = h == 0 ? vec3(0.07, 0.07, 0.22) : h == 1 ? vec3(0.76, 0.88, 0.97) : h == 2 ? vec3(0.80, 0.38, 0.42) : vec3(0.36, 0.09, 0.44);
      c = mix(c, n2 > 0.6 ? under : on, smoothstep(0.045, 0.1, e));
    }
    return c;
  }
  /** Four looks for every dot, or its lines would have steps in them. */
  vec3 skyAt(vec3 eye, vec3 p) {
    vec3 a = dFdx(p) * 0.25, b = dFdy(p) * 0.25;
    return 0.25 * (skyOnce(eye, normalize(p + a + b * 0.5 - eye)) + skyOnce(eye, normalize(p - a - b * 0.5 - eye)) + skyOnce(eye, normalize(p + b - a * 0.5 - eye)) + skyOnce(eye, normalize(p - b + a * 0.5 - eye)));
  }
`
const PAINT = /* glsl */ `
  {
    int h = hourAt(hAt);
    vec3 n = normalize(cross(dFdx(hAt), dFdy(hAt)));
    if (dot(n, cameraPosition - hAt) < 0.0) n = -n;
    float real = max(dot(n, normalize(vec3(0.7, 0.62, 0.55))), 0.0);
    float mask = real > 0.05 ? clamp(reflectedLight.directDiffuse.g * RECIPROCAL_PI * 9.8696 / max(directionalLights[0].color.g, 0.01) / real, 0.0, 1.0) : 1.0;
    mask = smoothstep(0.25, 0.75, mask);
    float k = mask * smoothstep(0.0, 0.5, dot(n, hFrom[h]));
    vec3 c = hOwn;
    if (c.r > 19.0) {
      float u = clamp((c.r - 20.0) / 0.98, 0.0, 1.0), v = fract(u * 13.7);
      vec3 day = mix(vec3(0.14, 0.42, 0.58), vec3(0.32, 0.66, 0.78), v), dark = vec3(0.028, 0.034, 0.13);
      vec3 on = v < 0.55 ? vec3(1.0, 0.70, 0.28) : v < 0.75 ? vec3(1.0, 0.86, 0.60) : v < 0.9 ? vec3(0.42, 0.86, 0.95) : vec3(1.0, 0.36, 0.62);
      c = h == 0 || h == 6 ? (u < 0.5 ? on : dark) : h == 3 ? (u < 0.25 ? on : vec3(0.12, 0.04, 0.22)) : h == 2 ? (v < 0.4 ? vec3(1.0, 0.60, 0.24) : vec3(0.34, 0.26, 0.42)) : h == 4 ? vec3(0.07, 0.07, 0.12) : day * mix(0.8, 1.05, k);
    } else if (c.r > 7.0) {
      c.r -= 8.0;
      if (c.r > 3.0) c.r -= 4.0;
      if (h == 1 || h == 2) c = mix(c, vec3(dot(c, vec3(0.33))), 0.08) * 0.96;
    } else {
      vec3 shade = hShade[h] * (0.93 + 0.09 * n.y + 0.05 * n.x);
      vec3 l = mix(shade, hSun[h], k);
      // midnight has no light of its own here. It has shops
      if (h == 0) { float w = 0.5 + 0.5 * sin(hAt.x * 0.045 + sin(hAt.z * 0.06) * 1.6); l += mix(vec3(0.95, 0.10, 0.52), vec3(0.06, 0.55, 0.85), w) * 0.62 * exp(-max(hAt.y, 0.0) / 26.0); }
      if (h == 3) l += vec3(0.9, 0.25, 0.55) * hBeat * 0.35 * exp(-max(hAt.y, 0.0) / 60.0);
      c *= l;
      if (h == 0 && hAt.y < 0.7 && n.y > 0.9 && hAt.x > -340.0 && (hAt.x > -62.0 || (hAt.z > -147.0 && hAt.z < -97.0))) {
        // rain, where it lands
        vec2 g = hAt.xz / 3.1, i = floor(g); float t = hTime * 1.3 + hHash(i) * 9.0, s = fract(t), r = length(fract(g) - 0.3 - 0.4 * vec2(hHash(i + floor(t)), hHash(i + 7.0 + floor(t))));
        float w = fwidth(r); if (abs(r - s * 0.26) < 0.012 + w * 0.5) c = mix(c, vec3(0.55, 0.72, 1.0), (1.0 - s) * 0.7 * clamp(1.0 - w * 9.0, 0.0, 1.0));
      }
    }
    float far = smoothstep(420.0, 2300.0, distance(hAt, cameraPosition));
    outgoingLight = mix(c, hLow[h], far * (h == 0 ? 0.6 : 0.85));
  }
`
/** Has a material look up what time it is. */
export const dress = <M extends T.Material>(m: M): M => {
  if (!(m instanceof T.MeshLambertMaterial) || m.userData.hours) return m
  still(m).userData.hours = true
  m.fog = false
  const [before, key] = [m.onBeforeCompile.bind(m), m.customProgramCacheKey.bind(m)]
  m.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer)
    Object.assign(shader.uniforms, HOURS)
    shader.vertexShader = 'varying vec3 hAt;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nhAt = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = 'varying vec3 hAt;\n' + shader.fragmentShader.replace('void main() {', `${HOUR}\nvoid main() {`).replace('#include <lights_lambert_fragment>', 'vec3 hOwn = diffuseColor.rgb; diffuseColor.rgb = vec3(1.0);\n#include <lights_lambert_fragment>').replace('#include <opaque_fragment>', `${PAINT}\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => `hours${key()}`
  return m
}
/** The same for somebody in particular. All of them share one paint, on every world, so they get another here. copies: those there are. */
export const dressAll = (o: T.Object3D, copies: Map<T.Material, T.Material>) => o.traverse((c) => {
  if (!(c instanceof T.Mesh) || !(c.material instanceof T.MeshLambertMaterial) || c.material.userData.hours) return
  if (!copies.has(c.material)) copies.set(c.material, dress(c.material.clone()))
  c.material = copies.get(c.material)!
})

/** The sky, near enough to hide whatever the planet looks like further out, and what lies past the end of the beach, which is the same sky, but down. */
export function heavens(root: T.Object3D) {
  const make = (g: T.BufferGeometry, main: string, side: T.Side) => {
    const m = still(new T.ShaderMaterial({ uniforms: HOURS, side, vertexShader: 'varying vec3 at; void main() { at = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }', fragmentShader: `varying vec3 at; ${HOUR} void main() { ${main} #include <colorspace_fragment>\n }` }))
    const o = new T.Mesh(g, m)
    o.raycast = () => {}
    root.add(o)
    return o
  }
  make(new T.SphereGeometry(2400, 64, 32).translate(0, 0, -100), 'gl_FragColor = vec4(skyAt(cameraPosition, at), 1.0);\n', T.BackSide)
  const nothing = new T.Shape([new T.Vector2(LINE.edge, 1900), new T.Vector2(2300, 1900), new T.Vector2(2300, -1900), new T.Vector2(LINE.edge, -1900)])
  make(new T.ShapeGeometry(nothing).rotateX(-Math.PI / 2).translate(0, 0.3, -100), `
    vec3 e = vec3(max(cameraPosition.x, 420.0), 20.0, cameraPosition.z), q = at; q.y = cameraPosition.y * 2.0 - at.y;
    vec3 d = normalize(at - cameraPosition);
    vec3 c = skyAt(vec3(e.x, cameraPosition.y, e.z), q);
    float k = smoothstep(0.02, 0.75, -d.y);
    vec2 s = d.xz / max(-d.y, 0.02) * 9.0, i = floor(s);
    c = mix(c, vec3(0.10, 0.07, 0.24), k * 0.92);
    if (hHash(i) > 0.8 && length(fract(s) - 0.5) < 0.07 && k > 0.12) c = vec3(1.0, 0.93, 0.76);
    gl_FragColor = vec4(c, 1.0);\n`, T.FrontSide)
}
/** Rain that ends where the hour does. */
export function rain(root: T.Object3D, many = 1100) {
  const [at, side] = [new Float32Array(many * 18), new Float32Array(many * 12)]
  for (let i = 0; i < many; i++) {
    const p = [Math.random(), Math.random(), Math.random()]
    ;[[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach((s, n) => { at.set(p, i * 18 + n * 3); side.set(s, i * 12 + n * 2) })
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(at, 3)).setAttribute('side', new T.BufferAttribute(side, 2))
  const m = still(new T.ShaderMaterial({ uniforms: HOURS, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute vec2 side; varying vec3 at; uniform float hTime; void main() { vec3 box = vec3(120.0, 70.0, 120.0); vec3 c = cameraPosition; vec3 p = mod(position * box - vec3(0.0, hTime * 74.0, 0.0) - c, box) - box * 0.5 + c; vec3 to = normalize(cross(vec3(0.0, 1.0, 0.0), p - c)); p += to * side.x * 0.028; p.y += side.y * 2.6; at = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 at; ${HOUR} void main() { if (at.y < 0.2 || hourAt(at) != 0 || (at.x < -58.0 && (at.z > -101.0 || at.z < -143.0) && at.y < 60.0) || (abs(at.x) < 28.0 && at.z < -95.0 && at.z > -161.0)) discard; gl_FragColor = vec4(0.62, 0.76, 1.0, 0.5); }` }))
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  o.raycast = () => {}
  root.add(o)
  return o
}
