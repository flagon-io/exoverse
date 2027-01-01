/**
 * The ground itself: grass over the hills in two greens, bare earth where it gets steep, and rock where nothing holds on to it, in town as
 * well. How steep it is comes from a picture of its own (land.ts), so it is the same from near and far, and whatever lies on the ground
 * gives way in the same places (`yields`).
 */
import * as T from 'three'
import type { Point } from '@/rules/home/plan'
import { folded, soilGlsl } from '@/engine/paint/soil'
import { ACROSS, CELL, cut, LAND, landHome, lay, rocks, SHOWN, soilMap, STAGED, stoneTint } from './land'

const EDGES = 128
/** Squares around the middle that get larger further out: how large, how many from the middle to the edge, and how much of the middle is left to the last ones. */
const RINGS: [cell: number, count: number, hole: number, drop: number][] = [[16, 80, 0, 0], [32, 60, 38, 0.25], [64, 40, 29, 1], [128, 34, 19, 3], [2048, 30, 1, 12]]

export function buildGround(leaf: T.Color, meadow: T.Color, snow: T.Color) {
  const [points, index]: [number[], number[]] = [[], []]
  for (const [cell, count, hole, drop] of RINGS) {
    const first = points.length / 3
    const n = count * 2 + 1
    for (let j = -count; j <= count; j++) for (let i = -count; i <= count; i++) points.push(i * cell, -drop, j * cell)
    for (let j = -count; j < count; j++)
      for (let i = -count; i < count; i++) {
        if (i >= -hole && i < hole && j >= -hole && j < hole) continue
        const a = first + (j + count) * n + i + count
        index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
      }
  }
  const geometry = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)).setIndex(index)
  const uniforms = { edges: { value: Array.from({ length: EDGES }, () => new T.Vector4()) }, edgeCount: { value: 0 }, meadow: { value: meadow }, white: { value: snow }, lying: { value: 0 }, packed: { value: 0 }, soil: { value: soilMap }, cut, stoneTint }
  const rock = rocks()
  const material = new T.MeshLambertMaterial({ color: leaf, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 8 })
  material.onBeforeCompile = (shader) => {
    lay(shader as never, { lies: true })
    Object.assign(shader.uniforms, LAND, rock.uniforms, STAGED, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `varying vec3 spot;
        ${SHOWN}
        /** Next to a tile that stands there the ground goes on for a little and then dives under the map, so that no slit is left between them. */
        float under(vec2 spot) {
          if (staged < 0.5) return 0.0;
          vec2 t = tileAt(spot);
          float far = 1e4;
          for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec2 c = floor(t) + vec2(i, j);
            if (shownOn(c) > 0.0) far = min(far, length(max(abs(t - c - 0.5) - 0.5, 0.0) * shownWide));
          }
          return far <= 0.0 ? 0.0 : 6.0 + 50.0 * smoothstep(0.0, 90.0, far) + 0.3 * min(far, 2000.0);
        }
        void main() {`)
      .replace(
        '#include <beginnormal_vertex>',
        // a little steeper than it is, or the sun would hardly tell a hill from a lawn
        `vec2 here = (modelMatrix * vec4(position, 1.0)).xz;
        vec2 tilt = vec2(landLift(here - vec2(24.0, 0.0)) - landLift(here + vec2(24.0, 0.0)), landLift(here - vec2(0.0, 24.0)) - landLift(here + vec2(0.0, 24.0))) / 48.0;
        vec3 objectNormal = normalize(vec3(tilt.x * 2.2, 1.0, tilt.y * 2.2));`,
      )
      .replace('#include <begin_vertex>', `vec3 transformed = position;\ntransformed.y -= 0.05 + 0.35 * smoothstep(60.0, 420.0, distance(here, cameraPosition.xz)) + under(here);\nspot = vec3(here, 0.0).xzy;`)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `varying vec3 spot;
        uniform vec4 edges[${EDGES}];
        uniform int edgeCount;
        uniform vec3 meadow, white;
        uniform float lying, cut, packed;
        uniform sampler2D soil;
        uniform vec3 risen, stoneTint;
        ${rock.glsl}
        ${soilGlsl('turf')}
        float grain(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
        float wash(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          // where a house has a basement, or a drawing of its own, there is no ground
          bool within = false;
          for (int i = 0; i < ${EDGES}; i++) {
            if (i >= edgeCount) break;
            vec4 e = edges[i];
            if ((e.y > spot.z) != (e.w > spot.z) && spot.x < (e.z - e.x) * (spot.z - e.y) / (e.w - e.y) + e.x) within = !within;
          }
          if (within || (cut > 0.5 && distance(spot.xz, risen.xy) > risen.z)) discard;`,
      )
      .replace(
        '#include <color_fragment>',
        `vec2 fixedAt = ${folded('spot.xz - landHome', 40960)};
        // two greens that run into each other as wide and as softly as on a painted backdrop
        diffuseColor.rgb = mix(diffuseColor.rgb, meadow, smoothstep(0.35, 0.65, wash(fixedAt / 210.0) * 0.7 + wash(fixedAt / 64.0) * 0.3));
        // out of town the ground has the color it has there
        vec4 own = texture2D(soil, (spot.xz - landStart) / SOILWIDE);
        diffuseColor.rgb = mix(diffuseColor.rgb, own.rgb, own.a);
        // tufts and clumps, most of them where one stands
        diffuseColor.rgb = soiled(diffuseColor.rgb, fixedAt, max(fwidth(fixedAt.x), fwidth(fixedAt.y)));
        // where it is steep the green gives way to earth and loose stones, and that to bare rock
        float bare = bareOf(spot.xz);
        float rim = fwidth(bare) + 0.008;
        float earth = smoothstep(EARTHY - rim, EARTHY + rim, bare), stone = smoothstep(ROCKY - rim, ROCKY + rim, bare);
        float finest = max(fwidth(fixedAt.x), fwidth(fixedAt.y));
        if (earth > 0.0) {
          vec3 scree = mix(diffuseColor.rgb, stoneTint * vec3(0.9, 0.76, 0.6), 0.8);
          float pebble = wash(fixedAt / 1.7);
          scree *= 1.0 + (0.16 * smoothstep(0.66, 0.7, pebble) - 0.14 * smoothstep(0.34, 0.3, pebble)) * (1.0 - smoothstep(0.25, 0.9, finest));
          diffuseColor.rgb = mix(diffuseColor.rgb, scree, earth);
        }
        // rock lies in beds, which run around a hill at one height, however steep it is there. How high that is comes from the land itself,
        // since the squares it is drawn with get larger further out
        float high = landLift(spot.xz), higher = fwidth(high);
        // most of the ground is a lawn, and working out the rock for it takes as long as everything else here. A dot may only ask its neighbors
        // where all of them come by, so how fine a bed is goes by how steep it is, and by how far the waves in it bend at the most places
        if (stone > 0.0) {
        float layered = mix(0.35, 1.0, smoothstep(0.12, 0.4, 1.0 - min(stoneTint.r, min(stoneTint.g, stoneTint.b)) / max(stoneTint.r, 0.01)));
        float bed = (high + 7.0 * wash(fixedAt / 70.0) + 1.6 * wash(fixedAt / 11.0)) / 6.5;
        float thick = (high + 26.0 * wash(fixedAt / 170.0)) / 44.0;
        float fine_ = (higher + 0.15 * finest) / 6.5, wide_ = (higher + 0.1 * finest) / 44.0;
        float tone = (rockGrain(vec2(floor(bed), 3.0)) - 0.5) * (1.0 - smoothstep(0.25, 0.7, fine_)) * 0.16 + (rockGrain(vec2(floor(thick), 8.0)) - 0.5) * (1.0 - smoothstep(0.25, 0.7, wide_)) * 0.2;
        vec3 granite = stoneTint * (1.0 + tone * mix(0.6, 1.3, layered)) * mix(vec3(0.93, 0.9, 0.93), vec3(1.07, 1.05, 1.02), smoothstep(0.45, 0.55, wash(fixedAt / 38.0)));
        float broken = smoothstep(0.42, 0.5, wash(fixedAt / 16.0 + floor(bed + 0.5) * 7.3));
        float seam = (1.0 - smoothstep(0.035, 0.035 + fine_ * 1.4, abs(fract(bed + 0.5) - 0.5))) * broken * (1.0 - smoothstep(0.1, 0.35, fine_)) * layered;
        float great = (1.0 - smoothstep(0.012, 0.012 + wide_ * 1.4, abs(fract(thick + 0.5) - 0.5))) * smoothstep(0.38, 0.46, wash(fixedAt / 60.0 + floor(thick + 0.5) * 3.1)) * (1.0 - smoothstep(0.08, 0.3, wide_));
        // joints go from one bed to the next, and begin somewhere else on every one
        float joint = abs(wash(fixedAt / 7.5 + floor(bed * 0.5) * vec2(5.7, 9.1)) - 0.5);
        float crack = (1.0 - smoothstep(0.012, 0.012 + finest * 0.32, joint)) * smoothstep(0.5, 0.56, wash(fixedAt / 19.0 + floor(bed * 0.5) * 11.0)) * (1.0 - smoothstep(0.3, 1.1, finest));
        granite *= 1.0 - 0.5 * max(max(seam, great), crack);
        diffuseColor.rgb = mix(diffuseColor.rgb, granite, stone);
        }
        // a pen's edge around it
        diffuseColor.rgb *= 1.0 - 0.5 * (1.0 - smoothstep(rim, rim * 2.2, abs(bare - ROCKY))) * (1.0 - smoothstep(0.02, 0.09, rim));
        // and on it a few broad strokes with an edge
        float stroke = wash(fixedAt / vec2(31.0, 19.0)) * 0.65 + wash(fixedAt / 7.0) * 0.35;
        float soft = 0.01 + fwidth(stroke);
        diffuseColor.rgb *= 1.0 + vec3(0.09, 0.07, 0.02) * smoothstep(0.6 - soft, 0.6 + soft, stroke) - vec3(0.09, 0.06, 0.05) * smoothstep(0.36 + soft, 0.36 - soft, stroke);
        diffuseColor.rgb = mix(diffuseColor.rgb, white, lying * (1.0 - 0.8 * stone));
        // where it never melts the wind has cut it: long low ridges that lie along the wind, each with a blue side
        if (packed > 0.5) {
          vec2 along = mat2(0.94, -0.34, 0.34, 0.94) * fixedAt;
          along += vec2(26.0, 9.0) * (vec2(wash(along / 47.0), wash(along / 31.0 + 9.0)) - 0.5);
          along += vec2(5.0, 2.4) * (vec2(wash(along / 9.0 + 3.0), wash(along / 7.0)) - 0.5);
          float cut_ = wash(along / vec2(58.0, 7.5)) * 0.62 + wash(along / vec2(19.0, 3.1)) * 0.38;
          float broad = wash(along / vec2(420.0, 120.0));
          float w = fwidth(cut_) + 0.004;
          float seen = 1.0 - smoothstep(0.05, 0.16, w);
          float shade = smoothstep(0.62 - w, 0.62 + w, cut_) * smoothstep(0.42, 0.5, broad) * seen;
          float lit = smoothstep(0.345 + w, 0.345 - w, cut_) * seen;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.8, 0.89, 1.0), shade * (1.0 - stone) * 0.9);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), lit * (1.0 - stone) * 0.55);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.93, 0.965, 1.0), smoothstep(0.5, 0.53, broad) * (1.0 - stone));
        }`.replace('SOILWIDE', (ACROSS * CELL).toFixed(1)),
      )
  }
  material.customProgramCacheKey = () => 'ground'
  const mesh = new T.Mesh(geometry, material)
  mesh.renderOrder = -40
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  return {
    mesh,
    /** Puts the fine squares where someone is. home: where the home is, so that nothing swims when the scene moves. */
    at(x: number, z: number, home: Point) {
      const [u, v] = [x - home[0], z - home[1]].map((n) => Math.round(n / 128) * 128)
      mesh.position.set(home[0] + u, 0, home[1] + v)
      landHome.value.set(...home)
    },
    /** Leaves out the ground there. There is room for so many edges: what matters most comes first. */
    open(holes: Point[][]) {
      const all: [number, number, number, number][] = []
      // half an outline would turn inside and outside around, so it is a whole hole or none
      for (const q of holes) if (all.length + q.length <= EDGES) q.forEach((p, i) => all.push([...p, ...q[(i + 1) % q.length]]))
      all.forEach((e, i) => uniforms.edges.value[i].set(...e))
      uniforms.edgeCount.value = all.length
    },
    /** packed: snow that never goes away, and that the wind has worked on. */
    snow: (k: number, packed = false) => void ((uniforms.lying.value = packed ? 1 : k * 0.85), (uniforms.packed.value = +packed)),
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
