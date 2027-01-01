/**
 * The black hole in the middle of the galaxy. Light is followed backwards from the eye, step by step around the hole, so that one sees
 * the disc behind it bent up over its top and down under its foot, and the stars around it pulled out of place. Its colors come in a
 * few flat tones like everything else.
 */
import * as T from 'three'
import { still } from '@/scene/earth/land'

/** How far out light is bent, in radii of the hole, and where the disc of gas around it begins and ends. */
const [REACH, INNER, OUTER] = [40, 2.7, 13]
const NOISE = /* glsl */ `
  float grain(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float grain3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  vec3 ink(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }`
const FRAGMENT = /* glsl */ `
  uniform vec3 from; uniform mat4 lens; uniform float time; uniform float fade; uniform vec3 plane;
  varying vec2 at;
  ${NOISE}
  /** Around a ring, without a seam where it closes. */
  float around(float ring, float turn, float many) {
    float k = fract(turn) * many, i = floor(k), f = k - i;
    f = f * f * (3.0 - 2.0 * f);
    return mix(grain(vec2(ring, i)), grain(vec2(ring, mod(i + 1.0, many))), f);
  }
  float streaks(float r, float turn) {
    // every ring goes around at its own pace, the inner ones faster
    float k = r * 2.6, i = floor(k), f = smoothstep(0.2, 0.8, k - i);
    float a = around(i, turn - time * 0.42 * pow(3.0 / ((i + 0.5) / 2.6), 1.5) + grain(vec2(i, 3.0)), 9.0 + floor(i * 0.7));
    float b = around(i + 1.0, turn - time * 0.42 * pow(3.0 / ((i + 1.5) / 2.6), 1.5) + grain(vec2(i + 1.0, 3.0)), 9.0 + floor((i + 1.0) * 0.7));
    return mix(a, b, f);
  }
  vec4 disc(vec3 q, vec3 way) {
    float r = length(q.xz);
    float out_ = (r - ${INNER.toFixed(1)}) / ${(OUTER - INNER).toFixed(1)};
    if (out_ < 0.0 || out_ > 1.0) return vec4(0.0);
    float s = streaks(r, atan(q.z, q.x) / 6.2831853);
    // what comes towards one is brighter, and what goes away is dimmer
    float pace = sqrt(0.5 / (r - 1.0));
    vec3 goes = vec3(-q.z, 0.0, q.x) / r;
    float shift = sqrt(1.0 - pace * pace) / (1.0 + pace * dot(goes, way)) * sqrt(1.0 - 1.0 / r);
    float b = (pow(1.0 - out_, 1.3) * 1.15 + (s - 0.5) * 0.75 + 0.14) * pow(shift, 2.4) * 1.75;
    vec3 c = ink(74.0, 20.0, 44.0);
    c = mix(c, ink(168.0, 46.0, 34.0), smoothstep(0.10, 0.13, b));
    c = mix(c, ink(236.0, 104.0, 32.0), smoothstep(0.30, 0.33, b));
    c = mix(c, ink(255.0, 172.0, 62.0), smoothstep(0.56, 0.59, b));
    c = mix(c, ink(255.0, 224.0, 150.0), smoothstep(0.90, 0.93, b));
    c = mix(c, ink(255.0, 250.0, 232.0), smoothstep(1.30, 1.33, b));
    // frayed outside, and a clean edge inside
    float a = smoothstep(0.0, 0.012, out_) * (1.0 - smoothstep(0.0, 0.03, out_ - 0.52 - s * 0.46));
    return vec4(c * (1.0 + 0.5 * smoothstep(0.9, 1.6, b)), a * mix(0.8, 0.97, smoothstep(0.1, 0.4, b)));
  }
  vec3 heaven(vec3 w) {
    // the thick of the galaxy all around, in flat washes
    float up = dot(w, plane);
    vec2 turn = vec2(atan(w.z, w.x), up);
    float cloud = sin(turn.x * 3.0 + sin(up * 7.0) * 1.3) * 0.12 + sin(turn.x * 7.0 + 2.0 + up * 9.0) * 0.07;
    float glow = exp(-up * up * 7.0) + cloud;
    vec3 c = ink(11.0, 8.0, 32.0);
    c = mix(c, ink(28.0, 18.0, 58.0), smoothstep(0.24, 0.27, glow));
    c = mix(c, ink(54.0, 30.0, 82.0), smoothstep(0.58, 0.61, glow));
    c = mix(c, ink(92.0, 46.0, 98.0), smoothstep(0.92, 0.95, glow));
    for (int n = 0; n < 2; n++) {
      vec3 p = w * (n == 0 ? 46.0 : 90.0) + float(n) * 17.0;
      vec3 i = floor(p);
      float g = grain3(i);
      if (g < (n == 0 ? 0.9 : 0.8)) continue;
      vec3 o = vec3(grain3(i + 7.1), grain3(i + 13.7), grain3(i + 29.3)) * 0.6 + 0.2;
      float d = length(p - i - o);
      float big = (n == 0 ? 0.09 : 0.1) * (0.6 + fract(g * 91.0) * 0.8);
      c = mix(c, fract(g * 57.0) < 0.3 ? ink(255.0, 206.0, 150.0) : fract(g * 57.0) < 0.6 ? ink(190.0, 206.0, 255.0) : ink(255.0, 247.0, 224.0), 1.0 - smoothstep(big * 0.7, big, d));
    }
    return c;
  }
  void main() {
    vec4 way = lens * vec4(at, 1.0, 1.0);
    vec3 v = normalize(way.xyz);
    vec3 p = from;
    float far = length(p), along = dot(p, v);
    vec3 h = cross(p, v);
    float miss = length(h);
    if (far > ${REACH.toFixed(1)} && (along > 0.0 || miss > ${REACH.toFixed(1)})) discard;
    // it gives way to the stars that are drawn one by one where they are hardly out of place any more
    float much = 1.0 - smoothstep(${(REACH * 0.6).toFixed(1)}, ${REACH.toFixed(1)}, miss);
    if (far < ${REACH.toFixed(1)}) much *= 1.0 - smoothstep(0.2, 0.75, along / far);
    if (far > ${REACH.toFixed(1)}) p += v * (-along - sqrt(${(REACH * REACH).toFixed(1)} - miss * miss) + 0.001);
    float h2 = dot(h, h);
    vec3 light = vec3(0.0);
    float left = 1.0;
    bool lost = false;
    for (int i = 0; i < 170; i++) {
      float r = length(p);
      if (r < 1.0) { lost = true; break; }
      if (r > ${(REACH + 0.5).toFixed(1)} && dot(p, v) > 0.0) break;
      float go = clamp((r - 0.75) * 0.13, 0.03, 2.4);
      vec3 pull = -1.5 * h2 * p / pow(r, 5.0);
      vec3 mid = v + pull * go * 0.5;
      vec3 q = p + mid * go;
      float rq = length(q);
      vec3 next = mid - 1.5 * h2 * q / pow(max(rq, 0.6), 5.0) * go * 0.5;
      if (p.y * q.y < 0.0) {
        vec4 d = disc(mix(p, q, p.y / (p.y - q.y)), normalize(mid));
        light += left * d.a * d.rgb;
        left *= 1.0 - d.a;
        if (left < 0.02) break;
      }
      p = q;
      v = next;
    }
    if (!lost) light += left * heaven(normalize(v));
    float solid = max(much, 1.0 - left);
    if (lost) solid = 1.0;
    gl_FragColor = vec4(light, solid * fade);
  }`

/**
 * From the parking lot of the diner: where that is, in radii of the hole, what is up in the galaxy, and how the disc lies. One looks along
 * its edge, so that it is a blade of light with the far side bent up over the top. From above it would pass for just another galaxy.
 */
export const SEEN = { from: new T.Vector3(-3, -12, 24), /** The same for whoever looks at the diner from further off: right over its roof. */ low: new T.Vector3(-4.2, -3.9, 25.8), up: new T.Vector3(0.3, 0.9, 0.2).normalize(), lies: new T.Quaternion().setFromEuler(new T.Euler(-0.36, 0, -0.2, 'ZXY')) }

export function buildHole() {
  const uniforms = { from: { value: new T.Vector3(0, 0, 99) }, lens: { value: new T.Matrix4() }, time: { value: 0 }, fade: { value: 1 }, plane: { value: new T.Vector3(0, 1, 0) } }
  const g = new T.PlaneGeometry(2, 2)
  const m = still(new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    // in its own turn, behind everything solid
    blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: FRAGMENT,
  }))
  const mesh = new T.Mesh(g, m)
  mesh.renderOrder = -98
  mesh.frustumCulled = false
  mesh.visible = false
  const turned = new T.Matrix4()
  const facing = new T.Quaternion()
  return {
    mesh,
    /** from: where the camera is, in radii of the hole from its middle. plane: what is up in the galaxy. lies: how the disc is turned, where it isn't level. */
    set(from: T.Vector3, eyes: T.PerspectiveCamera, seconds: number, plane: T.Vector3, lies?: T.Quaternion) {
      const far = from.length()
      mesh.visible = far < 9000
      if (!mesh.visible) return
      uniforms.from.value.copy(from)
      uniforms.time.value = (uniforms.time.value + seconds) % 6000
      uniforms.plane.value.copy(plane)
      facing.copy(eyes.quaternion)
      if (lies) facing.premultiply(lies), uniforms.from.value.applyQuaternion(lies), uniforms.plane.value.applyQuaternion(lies)
      uniforms.fade.value = 1 - Math.max(0, Math.min(1, (far - 5000) / 4000))
      uniforms.lens.value.copy(turned.makeRotationFromQuaternion(facing)).multiply(ahead(eyes))
    },
    dispose() { g.dispose(); m.dispose() },
  }
}
const flat = new T.Matrix4()
/** From a spot on the screen to the way one looks through it. */
const ahead = (eyes: T.PerspectiveCamera) => {
  const high = Math.tan((eyes.fov * Math.PI) / 360) / eyes.zoom
  return flat.set(high * eyes.aspect, 0, 0, 0, 0, high, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1)
}
