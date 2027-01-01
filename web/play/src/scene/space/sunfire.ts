/**
 * How a star is drawn. It is a ball: its fire boils in heaps with a lit and a shaded side, tongues of flame stand all over it, and arcs throw
 * themselves off it and fall back, all of it in the round and going around with it. Behind that comes what shines, a glow and ragged rays: that
 * is one drawing around the way to the star, in radii of it as they look from there. A flat sheet would end somewhere for whoever is close;
 * this goes all the way around them. It is the one thing in space that may shine.
 */
export const SUNFIRE = /* glsl */ `
  float grain(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float wash(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(mix(mix(grain(i), grain(i + e.yxx), f.x), mix(grain(i + e.xyx), grain(i + e.yyx), f.x), f.y), mix(mix(grain(i + e.xxy), grain(i + e.yxy), f.x), mix(grain(i + e.xyy), grain(i + e.yyy), f.x), f.y), f.z);
  }
  const float ROUND = 6.2831853;
  /** A thread of fire that has come loose: it swings one way and then the other, winds in at one end, and is pointed at both. */
  float curl(vec2 q, vec2 at, float big, float from, float thin, float w) {
    vec2 p = mat2(cos(from), -sin(from), sin(from), cos(from)) * (q - at) / big;
    if (dot(p, p) > 9.0) return 0.0;
    p += 0.16 * vec2(sin(p.y * 4.0 + from * 3.0), cos(p.x * 3.4 + from));
    float most = -1.0;
    // the hook
    float r = length(p), t = mod(atan(p.y, p.x), ROUND) / 5.0;
    if (t < 1.0) most = thin * (0.25 + 0.75 * sin(3.14159 * min(1.0, t + 0.12))) - abs(r - (0.55 + 0.45 * (1.0 - t)));
    // and the tail it hangs on
    vec2 l = vec2(p.x - 1.0 - 0.35 * sin(-p.y * 1.7), -p.y / 2.3);
    if (l.y > 0.0 && l.y < 1.0) most = max(most, thin * (1.0 - l.y) - abs(l.x));
    return smoothstep(-w, w, most * big);
  }
  /** Where on the drawing somebody looks. ax, ay: its sides. big: how large the star looks, from its middle to its edge, in radians. */
  vec2 spotOf(vec3 ray, vec3 ax, vec3 ay, float big) {
    vec2 p = vec2(dot(ray, ax), dot(ray, ay));
    float l = max(length(p), 1e-9);
    return p / l * atan(l, -dot(ray, cross(ax, ay))) / big;
  }
  /** The same fire as it lies on the ball, for whoever is so close that it has to go by underneath. each: how much of it a pixel is. */
  vec3 ground(vec3 n, float each, float time) {
    vec3 c = vec3(1.0, 0.16, 0.0);
    float level = clamp(log2(0.05 / max(each, 1e-7)), 2.0, 14.0);
    for (int i = 0; i < 3; i++) {
      float much = i == 0 ? 1.0 : i == 1 ? 0.8 : 0.8 * fract(level);
      // large strokes, and finer ones among them the closer one comes
      float size = i == 0 ? 3.0 : exp2(floor(level) + float(i) - 1.0);
      if (i == 2 && much < 0.02) continue;
      vec3 p = n * size + float(i) * 7.0;
      float drift = time * 0.05;
      p += 1.5 * vec3(wash(p * 0.7 + drift), wash(p.yzx * 0.7 + 4.0 - drift), wash(p.zxy * 0.7 + 9.0 + drift));
      float b = min(0.4, each * size * 1.5) + 0.01, v = wash(p * vec3(1.0, 2.6, 1.0));
      c = mix(c, vec3(1.0, 0.105, 0.0), much * smoothstep(0.5 - b, 0.5 + b, v));
      c = mix(c, vec3(0.93, 0.065, 0.0), much * smoothstep(0.66 - b, 0.66 + b, v));
      c = mix(c, vec3(1.0, 0.25, 0.0), much * smoothstep(0.34 + b, 0.34 - b, v));
      if (i == 0) c = mix(c, vec3(1.0, 0.7, 0.0), smoothstep(0.2 + b, 0.2 - b, v));
    }
    return c;
  }
  /** How high the fire has boiled up there. */
  float boil(vec3 p, float time) {
    vec3 q = p * 3.1;
    q += 0.55 * vec3(wash(q * 0.8 + time * 0.11), wash(q.yzx * 0.8 + 5.0 - time * 0.09), wash(q.zxy * 0.8 + 11.0 + time * 0.1));
    // heaps that rise and go flat again, with deep folds in between
    float heap = 1.0 - abs(wash(q * 1.3 + vec3(0.0, time * 0.07, 3.0)) * 2.0 - 1.0);
    return heap * 0.72 + 0.28 * wash(q * 3.4 - time * 0.16);
  }
  /** The ball. p: where on it, as the fire turns. n and v: the way out, and to whoever looks. up: where the light on its lumps comes from. each: how much of it a pixel is. */
  vec3 ball(vec3 p, vec3 up, vec3 n, vec3 v, float each, float time) {
    float h = boil(p, time), lit = (h - boil(normalize(p + up * 0.045), time)) * 7.0;
    float w = min(0.12, each * 2.2) + 0.002;
    vec3 c = vec3(1.0, 0.25, 0.0);
    c = mix(c, vec3(0.93, 0.13, 0.0), smoothstep(0.5 + w, 0.5 - w, h));
    c = mix(c, vec3(0.62, 0.035, 0.0), smoothstep(0.37 + w, 0.37 - w, h));
    c = mix(c, vec3(1.0, 0.4, 0.0), smoothstep(0.66 - w, 0.66 + w, h));
    c = mix(c, vec3(1.0, 0.64, 0.0), smoothstep(0.79 - w, 0.79 + w, h));
    // each heap has a side towards the light, and one away from it
    float s = w * 7.0;
    c = mix(c, c * vec3(1.0, 0.55, 0.6), smoothstep(-0.4 + s, -0.4 - s, lit));
    c = mix(c, vec3(1.0, 0.8, 0.02), smoothstep(0.62 - s, 0.62 + s, lit) * step(0.5, h));
    // and the whole of it goes around: deeper towards the edge, in steps that nobody has drawn with a ruler
    float face = dot(n, v) + 0.1 * (h - 0.5);
    float e = min(0.1, each * 1.2) + 0.004;
    c = mix(c, c * vec3(1.0, 0.72, 0.7), smoothstep(0.64 + e, 0.64 - e, face));
    c = mix(c, c * vec3(0.94, 0.6, 0.6), smoothstep(0.4 + e, 0.4 - e, face));
    return mix(c, vec3(1.0, 0.62, 0.02), smoothstep(0.17 + e, 0.17 - e, face));
  }
  /** What shines around it. at: in radii of the star. w: how much of one a pixel is. The last number says how much of the dark it covers. */
  vec4 around(vec2 at, float w, float time) {
    float r = length(at);
    float turned = atan(at.y, at.x) + 3.14159265;
    vec4 o = vec4(0.0);
    // ---------- the dark around it ----------
    float out_ = max(0.0, r - 1.0);
    float end_ = 1.0 - smoothstep(2.7, 3.8, out_);
    for (int i = 0; i < 30; i++) {
      float n = float(i);
      float k = grain(vec3(n, 6.0, 1.0));
      float lie = (n + 0.9 * grain(vec3(n, 2.0, 9.0))) / 30.0 * ROUND + 0.03 * sin(time * 0.11 + n);
      float d = mod(turned - lie + 3.14159265, ROUND) - 3.14159265;
      float to = 0.7 + 2.9 * k;
      // straight edges with nicks in them, and an end that is torn into points
      float nick = 0.022 * (wash(vec3(out_ * 2.6, n * 7.0, sign(d))) - 0.5) * smoothstep(0.1, 0.6, out_);
      float wide = 0.016 + 0.085 * grain(vec3(n, 3.0, 3.0)) * grain(vec3(n, 3.0, 3.0)) + nick;
      float tooth = abs(fract(d * (9.0 + 7.0 * k) + n * 0.37) - 0.5) * 2.0;
      float on = (1.0 - smoothstep(wide - w / r, wide + w / r, abs(d))) * (1.0 - smoothstep(-w, w, out_ - to * (0.4 + 0.6 * tooth * tooth)));
      float hot = step(0.72, grain(vec3(n, 9.0, 4.0)));
      vec3 c = mix(vec3(0.3, 0.05, 0.004), vec3(0.72, 0.1, 0.004), hot);
      o = mix(o, vec4(c, 1.0), on * end_ * mix(0.6, 0.72, hot) * (1.0 - 0.35 * out_ / to));
    }
    // rings of gas that drift off, hardly there
    for (int i = 0; i < 4; i++) {
      float n = float(i), t = fract(time * 0.014 + grain(vec3(n, 1.0, 1.0)));
      float a = grain(vec3(n, 5.0, 2.0)) * ROUND;
      float on = curl(at, vec2(cos(a), sin(a)) * (1.25 + 0.5 * t), 0.2 + 0.1 * t, a + 1.0, 0.16, w);
      o = mix(o, vec4(0.5, 0.075, 0.004, 1.0), on * 0.45 * sin(3.14159 * t));
    }
    float glow = (0.66 * exp(-out_ * 4.2) + 0.33 * exp(-out_ * 1.35)) * end_;
    vec3 warm = mix(vec3(0.5, 0.05, 0.002), vec3(1.0, 0.2, 0.002), smoothstep(0.08, 0.55, glow));
    warm = mix(warm, vec3(1.0, 0.66, 0.03), smoothstep(0.42, 0.98, glow));
    o.rgb = mix(o.rgb * o.a, warm, glow);
    o.a = glow + o.a * (1.0 - glow);
    o.rgb /= max(o.a, 1e-4);
    return o;
  }`

/** How fast the fire goes around the ball, in radians a second. */
export const TURN = 'vec3 turned(vec3 p, float a) { return vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a)); }'
export const SPIN = 0.022
/** What stands on the ball is in the way of nothing, and leaves no mark in the depth: what the ball hides is worked out instead. */
const HIDDEN = /* glsl */ `
  bool hidden(vec3 q, vec3 eye) {
    vec3 d = normalize(q - eye);
    float b = dot(eye, d), c = dot(eye, eye) - 0.985, k = b * b - c;
    return k > 0.0 && -b - sqrt(k) < length(q - eye) - 0.02 && -b - sqrt(k) > 0.0;
  }`
/** A tongue of flame. It comes up, leans about, and goes down again, each at its own time. own: where it stands, and which one it is. */
export const TONGUE = /* glsl */ `
  attribute vec4 own; uniform float time; uniform vec3 eyes; uniform float tall;
  varying float high; varying float lit; varying vec3 at;
  float some(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  ${TURN}
  void main() {
    float s = own.w, life = fract(time * (0.045 + 0.07 * some(s)) + some(s + 3.0));
    float grown = pow(sin(3.14159 * life), 0.7) * tall;
    float up = (some(s + 5.0) > 0.86 ? 0.42 : 0.1 + 0.17 * some(s + 7.0)) * grown, wide = (0.045 + 0.05 * some(s + 9.0)) * (0.45 + 0.55 * grown) * step(0.01, grown);
    vec3 d = turned(own.xyz, time * ${SPIN}), u = normalize(cross(abs(d.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), d)), v = cross(d, u);
    float way = s * 2.4 + 0.9 * sin(time * 0.6 + s * 5.0);
    vec3 side = (u * position.x + v * position.z) * (1.0 + 0.16 * sin(position.y * 7.0 - time * 2.6 + s * 3.0)), lean = u * cos(way) + v * sin(way);
    float y = position.y;
    // an S, as flames have it
    at = d * (0.975 + y * up) + side * wide + (lean * 0.7 * y * y + (lean * 0.34 + cross(d, lean) * 0.22) * sin(y * 5.5 + s - time * 1.7) * y) * up;
    high = y;
    vec3 look = normalize(eyes - at), right = normalize(cross(vec3(0.0, 1.0, 0.0), look));
    lit = dot(normalize(side + d * 0.25), normalize(look * 0.35 + cross(look, right) * 0.7 - right * 0.75));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
  }`
/** An arc of fire that throws itself off the ball and comes down again a little farther on. Late in its life it tears in the middle, and both ends fall back. */
export const ARC = /* glsl */ `
  attribute vec4 own; uniform float time; uniform vec3 eyes; uniform float tall;
  varying float high; varying float lit; varying vec3 at;
  float some(float n) { return fract(sin(n * 91.345) * 47453.5453); }
  ${TURN}
  void main() {
    float s = own.w, life = fract(time * (0.028 + 0.02 * some(s)) + some(s + 2.0)), t = position.x * 3.14159;
    float grown = smoothstep(0.0, 0.45, life) * tall, size = (0.17 + 0.23 * some(s + 4.0)) * (0.25 + 0.75 * grown);
    vec3 d = turned(own.xyz, time * ${SPIN}), u = normalize(cross(vec3(0.0, 1.0, 0.0), d)), v = cross(d, u);
    float a = some(s + 6.0) * 6.28318;
    vec3 along = u * cos(a) + v * sin(a), across = cross(d, along);
    float torn = smoothstep(0.62, 1.0, life);
    // knots run along it from one foot to the other
    float thick = (0.019 + 0.03 * pow(abs(cos(t)), 1.5) + 0.012 * sin(t * 5.0 - time * 2.2 + s)) * min(1.0, grown * 3.0);
    thick *= 1.0 - smoothstep(-0.12, 0.05, torn * 1.7 - abs(position.x - 0.5) * 2.0);
    thick *= 1.0 - smoothstep(0.93, 1.0, life);
    float sway = 0.12 * sin(t * 2.0 + time * 0.7 + s) * size;
    vec3 mid = d * (0.965 + sin(t) * size * (1.15 + 0.3 * torn)) + along * cos(t) * size * 0.8 + across * sway;
    vec3 out_ = normalize(d * sin(t) + along * cos(t));
    vec3 side = out_ * cos(position.y) + across * sin(position.y);
    at = mid + side * max(0.0, thick);
    high = 0.35 + 0.5 * sin(t);
    vec3 look = normalize(eyes - at), right = normalize(cross(vec3(0.0, 1.0, 0.0), look));
    lit = dot(side, normalize(look * 0.35 + cross(look, right) * 0.7 - right * 0.75));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
  }`
/** How both of them are colored: from the ball's own orange up to a bright tip, each with a shaded side. */
export const flames = (hue: string) => /* glsl */ `
  uniform vec4 hue; uniform vec3 eyes; varying float high; varying float lit; varying vec3 at;
  ${HIDDEN}
  void main() {
    if (hidden(at, eyes)) discard;
    float w = fwidth(high) + 0.01, e = fwidth(lit) + 0.01, k = high + 0.1 * lit;
    vec3 c = mix(vec3(1.0, 0.25, 0.0), vec3(1.0, 0.45, 0.0), smoothstep(0.13 - w, 0.13 + w, k));
    c = mix(c, vec3(1.0, 0.84, 0.01), smoothstep(0.38 - w, 0.38 + w, k));
    c = mix(c, vec3(1.0, 0.96, 0.42), smoothstep(0.74 - w, 0.74 + w, k));
    c = mix(c, c * vec3(0.98, 0.42, 0.3), smoothstep(-0.12 + e, -0.12 - e, lit));
    ${hue}
    gl_FragColor = vec4(c, 1.0);
  }`
