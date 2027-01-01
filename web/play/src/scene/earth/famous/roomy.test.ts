import * as T from 'three'
import { expect, it } from 'vitest'
import { hazier } from '@/scene/earth/grand/pieces'
import { FAMILIES } from '@/engine/paint/finishes'
import '@/scene/earth/land'
import { roomy } from './roomy'
import { shaded } from './whole'

type Defines = Record<string, string | number>
type Made = { vertexShader: string; fragmentShader: string; uniforms: Record<string, unknown> }
/** What three.js would hand to the graphics, up to its own header. */
function made(m: T.Material, more: object): Made {
  const { vertexShader, fragmentShader, uniforms } = T.ShaderLib.lambert
  const s = { vertexShader, fragmentShader, uniforms: T.UniformsUtils.clone(uniforms), ...more } as unknown as T.WebGLProgramParametersWithUniforms
  m.onBeforeCompile(s, null as never)
  return s
}
const whole = (text: string): string => text.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (_, name) => whole((T.ShaderChunk as Record<string, string>)[name]))
/** Leaves out what the conditions leave out. */
function kept(text: string, defines: Defines) {
  const now: Defines = { ...defines }
  const on: { live: boolean; done: boolean; outer: boolean }[] = []
  const live = () => on.every((o) => o.live)
  const holds = (rule: string) => {
    const js = rule.replace(/\/\/.*$/, '').replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => (n in now ? '1' : '0')).replace(/[A-Za-z_]\w*/g, (n) => (n in now && now[n] !== '' ? String(now[n]) : '0'))
    return !!new Function(`return (${js})`)()
  }
  const out: string[] = []
  for (const line of text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\\\n/g, ' ').split('\n')) {
    const [, word, rest = ''] = /^\s*#\s*(\w+)\s*(.*)$/.exec(line) ?? []
    if (!word) { if (live()) out.push(line.replace(/\/\/.*$/, '')); continue }
    if (/^if/.test(word)) { const yes = live() && (word === 'if' ? holds(rest) : (rest.trim().split(/\s/)[0] in now) === (word === 'ifdef')); on.push({ live: yes, done: yes, outer: live() }) }
    else if (word === 'elif' || word === 'else') { const o = on.at(-1)!; o.live = false; o.live = o.outer && !o.done && (word === 'else' || holds(rest)); o.done ||= o.live }
    else if (word === 'endif') on.pop()
    else if (word === 'define' && live()) { const [, name, args, as] = /^(\w+)(\([^)]*\))?\s*(.*)$/.exec(rest)!; now[name] = args ? '' : as.trim(); if (args) out.push(`float ${name}; {float ${args.slice(1, -1).split(',').join('; float ')}; ${as};}`) }
  }
  return { text: out.join('\n'), now }
}
const TYPE = String.raw`(?:void|bool|int|uint|float|[iub]?vec[234]|mat[234](?:x[234])?|[iu]?sampler\w+|[A-Z]\w+)`
const GIVEN = new Set(`if else for while do return break continue discard in out inout const uniform varying attribute struct precision highp mediump lowp true false flat layout location centroid smooth invariant switch case default
  void bool int uint float vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 sampler2D samplerCube sampler2DShadow samplerCubeShadow sampler2DArray sampler3D sampler2DArrayShadow
  radians degrees sin cos tan asin acos atan sinh cosh tanh pow exp log exp2 log2 sqrt inversesqrt abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize faceforward reflect refract
  matrixCompMult outerProduct transpose determinant inverse lessThan lessThanEqual greaterThan greaterThanEqual equal notEqual any all not dFdx dFdy fwidth texture texture2D textureCube textureLod textureGrad textureSize texelFetch texture2DLodEXT textureCubeLodEXT texture2DProj
  round trunc roundEven isnan isinf floatBitsToInt floatBitsToUint intBitsToFloat uintBitsToFloat unpackHalf2x16 packHalf2x16
  gl_Position gl_FragColor gl_FragCoord gl_PointSize gl_PointCoord gl_FrontFacing gl_FragDepth gl_VertexID gl_InstanceID UNROLLED_LOOP_INDEX
  receiveShadow modelMatrix modelViewMatrix projectionMatrix viewMatrix normalMatrix cameraPosition isOrthographic position normal uv color instanceMatrix instanceColor toneMapping linearToOutputTexel luminance`.split(/\s+/))
/** Every name that is used and that nothing has said a word about. */
function unknown(text: string, given: Defines): string[] {
  const { text: code, now } = kept(whole(text), given)
  const known = new Set(GIVEN)
  // "float a = 1.0, b;" and "vec3 of( vec2 p, float q )" alike: whatever stands behind a type, and behind a comma after that
  for (const m of code.matchAll(new RegExp(String.raw`\b${TYPE}\s+(\w+)(?=([^;{]*))`, 'g'))) {
    known.add(m[1])
    let deep = 0
    const flat = [...m[2]].filter((c) => { if ('([{'.includes(c)) deep++; const top = !deep; if (')]}'.includes(c)) deep--; return top }).join('')
    for (const n of flat.matchAll(/,\s*(\w+)/g)) known.add(n[1])
  }
  for (const m of code.matchAll(/\bstruct\s+(\w+)/g)) known.add(m[1])
  const wrong = new Set<string>()
  const read = (part: string, seen: string[]) => {
    for (const [, name] of part.matchAll(/(?<![\w.])([A-Za-z_]\w*)/g)) {
      if (known.has(name) || seen.includes(name)) continue
      if (name in now) read(String(now[name]), [...seen, name])
      else wrong.add(name)
    }
  }
  read(code.replace(/\.\s*[A-Za-z_]\w*/g, '.'), [])
  return [...wrong]
}
/** What a mesh of the game has, by day, in the shade, and where there is no haze. */
const BASE: Defines = { USE_COLOR: '', PI: '3.14', NUM_DIR_LIGHTS: 2, NUM_POINT_LIGHTS: 0, NUM_SPOT_LIGHTS: 0, NUM_RECT_AREA_LIGHTS: 0, NUM_HEMI_LIGHTS: 1, NUM_SPOT_LIGHT_MAPS: 0, NUM_SPOT_LIGHT_COORDS: 0, NUM_DIR_LIGHT_SHADOWS: 0, NUM_POINT_LIGHT_SHADOWS: 0, NUM_SPOT_LIGHT_SHADOWS: 0, NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS: 0, NUM_LIGHT_PROBES: 0, NUM_CLIPPING_PLANES: 0, UNION_CLIPPING_PLANES: 0 }
const LIGHTS: Record<string, Defines> = {
  plain: BASE,
  fog: { ...BASE, USE_FOG: '' },
  shadows: { ...BASE, USE_FOG: '', USE_SHADOWMAP: '', SHADOWMAP_TYPE_PCF: '', NUM_DIR_LIGHT_SHADOWS: 1 },
  finishes: { ...BASE, USE_COLOR_ALPHA: '', USE_FOG: '', USE_SHADOWMAP: '', SHADOWMAP_TYPE_PCF: '', NUM_DIR_LIGHT_SHADOWS: 1 },
}
const faces = () => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
const ALL: Record<string, () => T.Material> = {
  walls: faces,
  'the Colosseum today': () => roomy(faces()),
  'the Colosseum in the year 80': () => shaded(roomy(faces()), true),
  'under its cloth, unpainted': () => shaded(roomy(faces()), false),
  'around a great building': () => hazier(faces(), false),
  'a tall one': () => hazier(faces(), true),
  'inside a great building': () => roomy(hazier(faces(), false)),
  'inside a tall one': () => roomy(hazier(faces(), true)),
}
for (const [name, make] of Object.entries(ALL))
  it(`says what it uses: ${name}`, () => {
    for (const [light, defines] of Object.entries(LIGHTS))
      for (const family of light === 'finishes' ? [undefined, ...FAMILIES.keys()] : [undefined]) {
        const m = make()
        const given = { ...defines, ...(m.defines as Defines) }
        const s = made(m, { defines: m.defines ?? {}, vertexAlphas: light === 'finishes', family })
        for (const part of ['vertexShader', 'fragmentShader'] as const) {
          expect(unknown(s[part], given), `${light} ${family} ${part}`).toEqual([])
          // and what it asks for has to be sent to it
          const { text } = kept(whole(s[part]), given)
          for (const [, uniform] of text.matchAll(new RegExp(String.raw`^\s*uniform\s+(?:(?:low|medium|high)p\s+)?${TYPE}\s+(\w+)`, 'gm'))) if (!GIVEN.has(uniform) && !/Shadow(Map|Matrix)/.test(uniform)) expect(Object.keys(s.uniforms), `${light} ${part}`).toContain(uniform)
        }
        // what one part reads, the other has to write
        const varyings = (t: string) => [...kept(whole(t), given).text.matchAll(/^\s*varying\s+(?:highp\s+)?\w+\s+(\w+)/gm)].map((x) => x[1])
        const there = varyings(s.vertexShader)
        for (const v of varyings(s.fragmentShader)) expect(there, `${light} varying`).toContain(v)
      }
  })
it('would have seen the haze that nobody had declared', () => {
  const m = hazier(faces(), false)
  const s = made(roomy(hazier(faces(), false)), { defines: m.defines })
  expect(unknown(s.vertexShader.replace('uniform float hazeTall;', ''), { ...BASE, USE_FOG: '', ...(m.defines as Defines) })).toEqual(['hazeTall'])
})
