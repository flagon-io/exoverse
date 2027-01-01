'use client'

import { useEffect, useRef, useState } from 'react'
import { BRIDGE, type Drop, FLUIDS } from '@/lib/doors'
import { brush } from './goo'
import { StillBridge } from './still'

/**
 * The old bridge, drawn live in the same stuff as the doors. It comes from far off at the left, thin, goes over the whole page and lands at the
 * right, right in front of one. Six bands: what nobody has put a color into is an empty trough, broken in the middle, and pieces of it hang there. A
 * color that is put in runs along its band from one end to the other, and mends it on the way. All six at once glow.
 * Where the picture is narrow there is no room for all of it: it stands on the counter there, near and thick, rises, and is gone into space.
 */
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time, near;      // near: how wide it is where it lands
uniform vec2 run[6];           // from where to where each band is full, 0 to 1
uniform float glow, mud, chalk;
uniform vec3 DEEP[6], MID[6], WARM[6], PALE[6];
out vec4 color;
const vec3 INK = vec3(0.051, 0.039, 0.11), GOLD = vec3(1.0, 0.72, 0.16), CREAM = vec3(1.0, 0.95, 0.78);
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float over(float edge, float v, float w) { return smoothstep(edge - w, edge + w, v); }
void lay(inout vec4 c, vec3 with, float k) { c = vec4(mix(c.rgb, with, k), c.a + (1.0 - c.a) * k); }
/** Whether there still is a piece of the trough here: whole at both ends, and less and less of it towards the middle. */
float there(float cell, float band, float at) {
  float hurt = 1.0 - abs(at - (0.5 + 0.1 * sin(band * 2.4))) / (0.15 + 0.05 * hash(band + 4.0));
  return step(hurt * 1.25, hash(vec2(cell, band * 7.0 + 1.0)));
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, gl_FragCoord.y) / size.y;
  float wide = size.x / size.y;
  float px = 1.0 / size.y;
  bool tall = wide < 1.5;
  vec2 mid = vec2(wide * (tall ? 1.15 : 0.5), -0.06), r = vec2(mid.x - 0.012, tall ? 1.12 : 0.98);
  float part = tall ? 0.42 : 1.0;                 // how much of the half circle one sees
  vec2 e = (p - mid) / r;
  float rho = length(e);
  float at = (1.0 - atan(e.y, e.x) / 3.14159265) / part; // 0 at the left end, 1 at the other
  if (e.y < -0.02) at = e.x < 0.0 ? 0.0 : 1.0;
  float from = tall ? 0.15 : 0.055, k = log((tall ? 0.02 : near) / from);
  float w = from * exp(k * at);
  float u = (1.0 - rho) / w;                      // across it: 0 at the outer edge, 1 at the inner one
  // along it, as long as it looks: what is far away is small
  float s = (1.0 - exp(-k * at)) / (k * from) * 3.1 * part * mix(r.x, r.y, 0.5) / r.y;
  float thick = w * mix(r.x, r.y, e.y * e.y / max(rho * rho, 1e-4)); // in heights of the picture
  float line = clamp(0.0035 / thick, 0.012, 0.05) * 1.0;             // ink, as a share of its width
  float aa = max(px / thick, 1e-4) * 0.9;
  vec4 c = vec4(0.0);
  vec3 light = vec3(0.0);                         // added to what is behind it, so that it shines

  // ---------- what shines around it once all six are in it: two steps of light, and no fog ----------
  if (glow > 0.0) {
    float d = u < 0.0 ? -u : u - 1.0;
    float beat = 0.03 * sin(s * 2.0 - time * 2.2) + 0.02 * sin(s * 5.0 + time * 1.7);
    light += GOLD * glow * 0.13 * (1.0 - over(0.62 + beat * 2.0, d, aa));
    light += GOLD * glow * 0.27 * (1.0 - over(0.26 + beat, d, aa));
    // sparks that rise off it
    for (int i = 0; i < 26; i++) {
      float n = float(i), t = fract(time * (0.09 + 0.1 * hash(n)) + hash(n + 9.0));
      float a = 3.14159 * (1.0 - part * (0.03 + 0.94 * hash(n + 20.0 + floor(time * (0.09 + 0.1 * hash(n)) + hash(n + 9.0)))));
      float out_ = hash(n + 5.0) < 0.6 ? 1.0 + t * 0.2 : 0.9 - from * exp(k * (1.0 - a / 3.14159) / part) - t * 0.1;
      vec2 o = mid + r * out_ * vec2(cos(a), sin(a)) + vec2(sin(time * 1.3 + n) * 0.006, 0.0);
      vec2 q = abs(p - o);
      float big = 0.02 * (1.0 - t) * smoothstep(0.0, 0.12, t) * (0.5 + hash(n + 2.0)) * glow;
      float star = pow(pow(q.x, 0.62) + pow(q.y, 0.62), 1.0 / 0.62) - big;
      if (big > 0.001) lay(c, CREAM, 1.0 - over(0.0, star, px));
    }
  }

  // ---------- drips: from the innermost band, and from whatever has been broken ----------
  float inner = run[5].y > run[5].x ? 1.0 : 0.0;
  // the edge of what is wet is never straight
  float wob = 0.05 * sin(s * 3.1 - time * 1.6) + 0.035 * sin(s * 7.3 + time * 2.3);
  float drip = 0.0;
  {
    float cell = floor(s * 1.7), f = fract(s * 1.7) - 0.5;
    float who = hash(cell + 3.0);
    if (who < 0.55) {
      float len = 0.13 + 0.22 * who + 0.05 * sin(time * (0.8 + who) + who * 40.0);
      float slim = 0.13 + 0.09 * hash(cell + 8.0);
      drip = len * exp(-pow(abs(f) / slim, 3.2));
    }
  }
  bool wet5 = at > run[5].x && at < run[5].y;
  float low = 1.0 + (wet5 ? (0.02 + 0.35 * wob * 0.5 + drip * 0.55) : 0.0);

  if (u > -line * 2.0 && u < low + line * 2.0) {
    float v = clamp(u, 0.0, 0.99999) * 6.0;
    // where two bands meet they push each other a little, once both are wet
    float edge = floor(v + 0.5);
    float push = edge > 0.5 && edge < 5.5 ? wob * 1.5 * step(run[int(edge) - 1].x, at) * step(at, run[int(edge) - 1].y) * step(run[int(edge)].x, at) * step(at, run[int(edge)].y) : 0.0;
    v = clamp(v + push * (1.0 - smoothstep(0.0, 0.5, abs(v - edge))), 0.0, 5.99999);
    int i = int(v);
    float b = float(i), f = fract(v);                 // f: across this band, 0 is its upper side
    if (u > 1.0) f = 0.6 + 0.4 * (u - 1.0) / max(low - 1.0, 1e-3);
    float ah = aa * 6.0, lh = line * 6.0;

    float front = 0.014 * sin(f * 6.0 + b * 2.0 + time * 5.0) + 0.02 * (1.0 - pow(abs(f - 0.5) * 2.0, 2.0));
    float head = run[i].y >= 1.0 ? 2.0 : run[i].y + front * step(0.001, run[i].y), tail = run[i].x <= 0.0 ? -1.0 : run[i].x + front;
    float wa = max(fwidth(at), 1e-5);
    float wet = at > tail && at < head ? 1.0 : 0.0;

    // ---- the empty trough, and what is left of it ----
    float cu = s * 1.35 + b * 0.37 + (f - 0.5) * 0.22 * (hash(b) - 0.5) * 4.0;
    float cell = floor(cu), cf = fract(cu);
    float has = there(cell, b, at);
    float bob = 0.0;
    if (has > 0.5 && u <= 1.0) {
      vec3 t = mix(DEEP[i], MID[i], 0.32);
      t = mix(t, DEEP[i] * 0.75, over(0.62, f, ah));           // its shaded side
      t = mix(t, mix(MID[i], WARM[i], 0.45), (1.0 - over(0.06, abs(f - 0.24), ah)) * step(0.12, cf) * step(cf, 0.8)); // and a glint
      // joints, and ends that broke off
      float ends = min(cf, 1.0 - cf);
      float wc = max(fwidth(cu), 1e-4);
      if (wc > 0.5) wc = 0.02;
      float l = there(cell - 1.0, b, at), rr = there(cell + 1.0, b, at);
      float cutl = l < 0.5 ? 1.0 - over(lh * 0.42, cf - 0.05 * noise(vec2(f * 9.0, cell)), wc) : 0.0, cutr = rr < 0.5 ? 1.0 - over(lh * 0.42, 1.0 - cf - 0.05 * noise(vec2(f * 9.0, cell + 5.0)), wc) : 0.0;
      t = mix(t, INK, max((1.0 - over(0.012, ends, wc)) * 0.6, max(cutl, cutr)));
      lay(c, t, 1.0);
      if (chalk > 0.0) lay(c, vec3(0.93), chalk * (1.0 - over(0.05, abs(f - 0.5), ah)) * step(0.35, noise(vec2(s * 14.0, b))));
    }
    // ---- what runs in it ----
    if (wet > 0.5) {
      float pace = 0.55 + 0.25 * hash(b + 2.0);
      float x = s - time * pace;
      float lump = noise(vec2(x * 2.1, f * 1.6 + b * 9.0)), small = noise(vec2(x * 5.5 + lump * 2.0, f * 3.0 + b * 5.0));
      vec3 deep = DEEP[i], mid_ = MID[i], warm = WARM[i], pale = PALE[i];
      float dirt = mud * over(0.46, noise(vec2(x * 1.3, b * 0.8 + f)) + 0.42 * at * mud, 0.02);
      deep = mix(deep, vec3(0.16, 0.10, 0.06), dirt); mid_ = mix(mid_, vec3(0.29, 0.19, 0.125), dirt); warm = mix(warm, vec3(0.43, 0.29, 0.19), dirt); pale = mix(pale, vec3(0.6, 0.45, 0.31), dirt);
      vec3 t = warm;
      t = mix(t, mid_, over(0.7 + 0.3 * (lump - 0.5), f, ah));                                  // round: its lower side is darker
      t = mix(t, deep, over(0.93 + 0.12 * (small - 0.5), f, ah) * 0.7);
      float arm = 0.5 + 0.5 * sin(x * 2.4 + (lump - 0.5) * 7.0 + f * 3.5);
      t = mix(t, mid_, over(0.8, arm * 0.72 + small * 0.3, 0.03) * step(0.3, f));                 // and it swirls
      t = mix(t, pale, (1.0 - over(0.085 + 0.05 * lump, abs(f - 0.24 - 0.09 * (small - 0.5)), ah)) * over(0.36, noise(vec2(x * 1.5, b * 3.0)), 0.03)); // light on the wet of it
      t = mix(t, vec3(1.0), (1.0 - over(0.035, abs(f - 0.2), ah)) * over(0.62, noise(vec2(x * 1.5, b * 3.0)), 0.03));
      // bubbles come along
      vec2 g = vec2(x * 1.6, 0.0); float gc = floor(g.x), who = hash(vec2(gc, b));
      if (who < 0.3) {
        float scale = 6.0 * w > 0.0 ? 1.6 / (thick / 6.0) * 1.0 : 1.0;
        vec2 q = vec2((fract(g.x) - 0.5) / 1.6 * 3.4, f - 0.35 - 0.3 * hash(gc + b));
        float d = length(q), big = 0.13 + 0.12 * hash(gc * 3.0 + b);
        t = mix(t, INK, 1.0 - over(big, d, ah)); t = mix(t, pale, 1.0 - over(big - lh * 0.55, d, ah)); t = mix(t, vec3(1.0), 1.0 - over(big * 0.24, length(q + vec2(big * 0.3)), ah));
      }
      t = mix(t, mix(t, CREAM, 0.16), glow);
      // the front of it, white with haste
      t = mix(t, pale, 1.0 - over(0.012, abs(head - at), wa)); t = mix(t, INK, 1.0 - over(0.003, abs(head - at), wa));
      lay(c, t, 1.0);
    }
    // ---- ink: between the bands, and around all of it ----
    if (c.a > 0.5 || wet > 0.5) {
      float seam = min(f, 1.0 - f);
      if (u < 1.0) lay(c, INK, 1.0 - over(lh * 0.33, seam, ah));
    }
    bool body = u >= 0.0 && u <= 1.0;
    if (wet5 && u > 1.0) { float d = low - u; lay(c, INK, 1.0 - over(line * 0.9, abs(d), aa)); if (d < 0.0) c.a *= 1.0 - over(line * 0.9, -d, aa); }
    bool first = at > run[0].x && at < run[0].y, any0 = first || there(floor(s * 1.35 + (-0.5) * 0.22 * (hash(0.0) - 0.5) * 4.0), 0.0, at) > 0.5;
    if (any0) lay(c, mix(INK, CREAM, glow), 1.0 - over(line * 1.1, abs(u), aa));
    if (!wet5 && (there(floor(s * 1.35 + 5.0 * 0.37 + 0.5 * 0.22 * (hash(5.0) - 0.5) * 4.0), 5.0, at) > 0.5)) lay(c, INK, 1.0 - over(line * 1.1, abs(u - 1.0), aa));
  }
  color = vec4(c.rgb * c.a + light * (1.0 - c.a), c.a);
}`

const rgb = (all: string[]) => all.flatMap((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255))
/** Seconds until a color has run from one end to the other. */
const RUNS = 1.5
type Look = { of: Drop[]; gold: boolean; mud: boolean; chalk: boolean }

export default function Bridge({ of, gold, mud, chalk }: Look) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const look = useRef<Look>({ of, gold, mud, chalk })
  const again = useRef<() => void>(undefined)
  useEffect(() => { look.current = { of, gold, mud, chalk }; again.current?.() }, [of, gold, mud, chalk])
  useEffect(() => {
    const c = canvas.current!
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    let gl: ReturnType<typeof brush> = null
    let [frame, near, was] = [0, false, 0]
    // what is in it from the start has long run through
    const run = BRIDGE.map((d): [number, number] => [0, look.current.of.includes(d) ? 1 : 0])
    let [glow, mud_, chalk_] = [0, 0, 0]
    const paint = (now: number) => {
      const step = calm.matches ? 99 : Math.min(0.05, (now - was) / 1000)
      was = now
      const l = look.current
      BRIDGE.forEach((d, i) => {
        const b = run[i]!
        if (l.of.includes(d)) {
          // one that is still running out has to be gone before it comes again
          if (b[0] > 0) { b[0] = Math.min(1, b[0] + step / RUNS * 2); if (b[0] >= 1) b[0] = b[1] = 0 } else b[1] = Math.min(1, b[1] + step / RUNS)
        } else if (b[1] > 0) { b[0] = Math.min(1, b[0] + step / RUNS * 1.4); if (b[0] >= b[1]) b[0] = b[1] = 0 }
      })
      const full = run.every((b) => b[0] === 0 && b[1] === 1)
      const ease = (v: number, on: boolean) => (calm.matches ? Number(on) : v + (Number(on) - v) * Math.min(1, step * 3))
      glow = ease(glow, l.gold && full); mud_ = ease(mud_, l.mud); chalk_ = ease(chalk_, l.chalk)
      gl?.draw({ time: (now / 1000) % 4000, near: c.clientWidth < 700 ? 0.2 : 0.3, run: run.flat(), glow, mud: mud_, chalk: chalk_ })
      if (gl) c.dataset.live = ''
      if (near && !calm.matches) frame = requestAnimationFrame(paint)
    }
    again.current = () => { if (near && calm.matches) requestAnimationFrame(paint) }
    const seen = new IntersectionObserver(([e]) => {
      near = e!.isIntersecting
      cancelAnimationFrame(frame)
      if (!near) return
      gl ??= brush(c, FRAGMENT, { DEEP: rgb(BRIDGE.map((d) => FLUIDS[d][0])), MID: rgb(BRIDGE.map((d) => FLUIDS[d][1])), WARM: rgb(BRIDGE.map((d) => FLUIDS[d][2])), PALE: rgb(BRIDGE.map((d) => FLUIDS[d][3])) })
      was = performance.now()
      frame = requestAnimationFrame(paint)
    }, { rootMargin: '5% 0%' })
    seen.observe(c)
    const sized = new ResizeObserver(() => again.current?.())
    sized.observe(c)
    return () => { seen.disconnect(); sized.disconnect(); cancelAnimationFrame(frame) }
  }, [])
  const [first] = useState(of)
  return <><div><StillBridge of={first} /></div><canvas ref={canvas} aria-hidden className="live absolute inset-0 size-full" /></>
}
