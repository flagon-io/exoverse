/**
 * What the way to anywhere looks like: a glowing pool of goo that splats open in midair, turns around itself like a drain, throws drops,
 * swallows whoever stands there, and lets go of them again on the other side. All of it in flat colors with a line of ink around, like everything else.
 */
const VERTEX = `#version 300 es
in vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }`
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
uniform float open;   // how far it reaches, in heights of the picture
uniform float hole;   // the same for the way out
uniform float sign_;  // how large the plate for the name is, from 0 to 1
uniform float done;   // how much of the place is there
uniform float splash; // seconds since it tore open
out vec4 color;
uniform vec3 DEEP, MID, WARM, PALE, CORE; // of what it is made of, from the dark to the bright
const vec3 INK = vec3(0.075, 0.07, 0.17), SPARK = vec3(1.0, 0.47, 0.36);
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0.0, 1.0);
  return mix(mix(mix(hash(i), hash(i + e.yxx), f.x), mix(hash(i + e.xyx), hash(i + e.yyx), f.x), f.y),
             mix(mix(hash(i + e.xxy), hash(i + e.yxy), f.x), mix(hash(i + e.xyy), hash(i + e.yyy), f.x), f.y), f.z);
}
// two drops that come close run into each other
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
// an edge that never holds still
float wobble(float a, float t) { return 0.045 * sin(a * 3.0 + t * 2.3) + 0.035 * sin(a * 5.0 - t * 3.1) + 0.022 * sin(a * 9.0 + t * 4.3) + 0.014 * sin(a * 14.0 - t * 5.7); }
float cut(float edge, float v) { float w = max(fwidth(v), 1e-4) * 0.8; return smoothstep(edge - w, edge + w, v); }
/** The way down the tunnel. r: from its middle, a: around it. */
vec3 swirl(float r, float a) {
  float deep = log(max(r, 0.004));
  // around and in at once: the further in, the further around
  float turn = a + deep * 1.9 + time * 1.5;
  vec3 at = vec3(cos(turn) * 1.5, sin(turn) * 1.5, deep * 1.5 - time * 1.1);
  float lump = noise(at);
  float small = noise(at * 2.7 + lump * 2.0);
  float arms = 0.5 + 0.5 * sin(turn * 3.0 + (lump - 0.5) * 7.0 + (small - 0.5) * 2.4);
  float v = arms * 0.62 + lump * 0.24 + small * 0.2;
  vec3 c = mix(DEEP, MID, cut(0.3, v));
  c = mix(c, WARM, cut(0.52, v));
  c = mix(c, PALE, cut(0.78, v));
  // threads of light along the arms, as in milk that is being stirred
  float w = max(fwidth(v), 1e-4);
  c = mix(c, PALE, 1.0 - smoothstep(0.012, 0.012 + w * 1.5, abs(v - 0.41)));
  c = mix(c, CORE, 1.0 - smoothstep(0.02, 0.02 + w * 1.5, abs(v - 0.9)));
  // bubbles come past
  vec2 g = vec2(a * 1.5915, deep * 1.6 - time * 3.1);
  vec2 cell = floor(g);
  float who = hash(vec3(mod(cell.x, 10.0), cell.y, 7.0));
  if (who < 0.22) {
    vec2 q = fract(g) - 0.5 + (vec2(hash(who * 71.0), hash(who * 131.0)) - 0.5) * 0.4;
    float big = 0.1 + 0.18 * hash(who * 37.0);
    float d = length(q), f = max(fwidth(d), 1e-4);
    if (f < 0.2) {
      c = mix(c, INK, 1.0 - smoothstep(big, big + f * 1.5, d));
      c = mix(c, who < 0.07 ? SPARK : PALE, 1.0 - smoothstep(big - f * 3.5, big - f * 2.0, d));
      c = mix(c, vec3(1.0), 1.0 - smoothstep(big * 0.2, big * 0.2 + f * 1.5, length(q + vec2(big * 0.3, -big * 0.35))));
    }
  }
  float glow = r * (1.0 + 0.5 * (small - 0.5));
  c = mix(c, PALE, 1.0 - cut(0.085, glow));
  return mix(c, CORE, 1.0 - cut(0.05, glow));
}
void main() {
  vec2 p = (gl_FragCoord.xy - size * 0.5) / size.y;
  float px = 1.0 / size.y;
  float pen = 0.0052;
  // it stands there as a door does, and is round once one is in it
  float round_ = smoothstep(0.5, 1.6, open);
  vec2 q = vec2(p.x / mix(0.86, 1.0, round_), p.y);
  float r = length(q), a = atan(q.y, q.x);
  float d = r - open * (1.0 + wobble(a, time) * mix(1.0, 0.4, round_));
  if (open < 1.6) for (int i = 0; i < 16; i++) {
    // drops that were thrown out when it opened, and hang around it
    float n = float(i), b = n * 0.3927 + hash(n) * 0.5 + time * (hash(n + 3.0) - 0.5) * 0.5;
    float far = open * (1.02 + 0.42 * hash(n + 9.0) * (0.75 + 0.25 * sin(time * (2.0 + 3.0 * hash(n + 5.0)) + n)));
    d = melt(d, length(q - vec2(cos(b), sin(b)) * far) - open * (0.03 + 0.055 * hash(n + 21.0)), 0.06 * min(1.0, open * 3.0));
  }
  vec3 c = swirl(r / max(1.0, open * 0.9 + 0.35), a);
  float rim = 0.034 * min(1.0, open * 3.0) * (1.0 + 0.5 * sin(a * 6.0 - time * 4.0));
  c = mix(c, MID, smoothstep(-rim * 1.9 - px, -rim * 1.9 + px, d));
  c = mix(c, PALE, smoothstep(-rim - px, -rim + px, d));
  c = mix(c, INK, smoothstep(-px, px, d));
  float there = open < 0.004 ? 0.0 : 1.0 - smoothstep(pen - px, pen + px, d);
  if (sign_ > 0.0) {
    float s = length(p), b = atan(p.x, p.y);
    float e = s - 0.3 * sign_ * (1.0 + wobble(b, time * 0.5) * 0.5);
    c = mix(c, INK, 1.0 - smoothstep(-px, px, e - pen * 1.6));
    c = mix(c, PALE, (1.0 - smoothstep(-px, px, e)) * smoothstep(-px, px, e + 0.007));
    float ring = abs(s - 0.262 * sign_), til = (b < 0.0 ? b + 6.28318 : b) / 6.28318;
    c = mix(c, DEEP, 1.0 - smoothstep(0.0065 - px, 0.0065 + px, ring));
    if (til < done) c = mix(c, PALE, 1.0 - smoothstep(0.0065 - px, 0.0065 + px, ring));
  }
  if (hole > 0.0) {
    float s = length(p), b = atan(p.y, p.x);
    float e = s - hole * (1.0 + wobble(b, time) * 1.3);
    // what is left of it flies off to all sides
    for (int i = 0; i < 12; i++) {
      float n = float(i), w = n * 0.5236 + hash(n + 40.0) * 0.4;
      float far = hole * (1.0 + 0.16 * hash(n + 50.0));
      e = -melt(-e, length(p - vec2(cos(w), sin(w)) * far) - hole * (0.05 + 0.07 * hash(n + 60.0)), 0.09);
    }
    c = mix(PALE, c, smoothstep(0.03 - px, 0.03 + px, e));
    c = mix(INK, c, smoothstep(pen - px, pen + px, e));
    there *= smoothstep(-px, px, e);
    for (int i = 0; i < 18; i++) {
      float n = float(i), w = n * 0.349 + hash(n + 70.0);
      float far = hole * (0.55 + 0.4 * hash(n + 80.0)) + splash * 0.12;
      float big = 0.022 * (0.4 + hash(n + 90.0)) * max(0.0, 1.0 - splash * 1.5) * min(1.0, hole * 6.0);
      float z = length(p - vec2(cos(w), sin(w)) * far) - big;
      if (big > 0.0 && z < pen) { c = z < 0.0 ? (hash(n + 7.0) < 0.3 ? SPARK : WARM) : INK; there = 1.0; }
    }
  }
  color = vec4(c * there, there);
}`

export type Look = { time: number; open: number; hole: number; sign: number; done: number; splash: number }
type Three = [number, number, number]
type Palette = Record<'DEEP' | 'MID' | 'WARM' | 'PALE' | 'CORE', Three>
/** The only color that anybody but the player has. It is what a portal is when nobody says otherwise. */
const PLAIN = '#3f9dff'
/** The same five for a color: the dark ones lean a little to one side of it, and the bright ones to the other. */
export function paletteOf(color: string): Palette {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)]
  const d = most - least || 1e-6
  const hue = (most === r ? ((g - b) / d + 6) % 6 : most === g ? (b - r) / d + 2 : (r - g) / d + 4) / 6
  const at = (h: number, s: number, l: number): Three => { const a = s * Math.min(l, 1 - l); const c = (n: number) => { const k = (n + (((h % 1) + 1) % 1) * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }; return [c(0), c(8), c(4)] }
  return { DEEP: at(hue + 0.07, 0.85, 0.17), MID: at(hue + 0.035, 0.75, 0.34), WARM: [r, g, b], PALE: at(hue - 0.05, 1, 0.8), CORE: at(hue - 0.05, 1, 0.95) }
}
/** Draws it on a canvas, or gives nothing where that can't be done. */
export function startGoo(canvas: HTMLCanvasElement, tint?: string) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const s = gl.createShader(kind)!
    gl.shaderSource(s, text)
    gl.compileShader(s)
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  // written on the side: whoever asks for it before that waits for it
  const beside = gl.getExtension('KHR_parallel_shader_compile')
  const from = performance.now()
  let to: Record<string, WebGLUniformLocation | null> | null = null
  const begin = () => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) console.warn('No goo:', gl.getProgramInfoLog(program), ...(gl.getAttachedShaders(program) ?? []).map((s) => gl.getShaderInfoLog(s)))
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(program, 'at')
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    for (const [name, c] of Object.entries(paletteOf(tint ?? PLAIN))) gl.uniform3f(gl.getUniformLocation(program, name), ...c)
    return Object.fromEntries(['size', 'time', 'open', 'hole', 'sign_', 'done', 'splash'].map((n) => [n, gl.getUniformLocation(program, n)]))
  }
  return {
    /** Whether it can be drawn without waiting for it. Nobody waits longer than a second. */
    ready: () => !!to || !beside || performance.now() - from > 1000 || !!gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR),
    /** size: in pixels, where it isn't there to fill the window. */
    draw(look: Look, size?: [number, number]) {
      to ??= begin()
      const [w, h] = size ?? [innerWidth, innerHeight].map((n) => Math.round(n * Math.min(devicePixelRatio, 1.5)))
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h })
      gl.viewport(0, 0, w, h)
      gl.uniform2f(to.size, w, h)
      for (const k of ['time', 'open', 'hole', 'done', 'splash'] as const) gl.uniform1f(to[k], look[k])
      gl.uniform1f(to.sign_, look.sign)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}
