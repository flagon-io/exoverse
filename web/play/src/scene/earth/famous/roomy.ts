/** Paint for a place with rooms in it that is as large as a hill: each face knows how much of the sky it sees, and whether the sun can get to it at all. */
import * as T from 'three'

/** The same paint, for a geometry with a `room` for every corner: the share of the sky, from 0 to 1, and 1 where the sun may shine. */
export function roomy(of: T.MeshLambertMaterial): T.MeshLambertMaterial {
  const m = of.clone()
  m.defines = { ...of.defines }
  m.userData = { ...of.userData }
  m.onBeforeCompile = (shader, renderer) => {
    // what was done to the one it comes from holds for it too
    of.onBeforeCompile.call(m, shader, renderer)
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute vec2 room;\nvarying vec2 vRoom;\nvoid main() {\n  vRoom = room;')
    const lights = T.ShaderChunk.lights_fragment_begin
    const cut = lights.indexOf('directionalLight = directionalLights[ i ];')
    // only the first of them is the sun. The others stand for light that comes from all around, and that has to come in somewhere
    const own = lights.slice(cut).replace('RE_Direct( directLight,', `// a wall that the sun only just grazes would be in stripes, from its own shadow
		directLight.color *= UNROLLED_LOOP_INDEX == 0 ? roomSun * smoothstep( 0.07, 0.2, dot( geometryNormal, directLight.direction ) ) : vRoom.x;
		RE_Direct( directLight,`)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying vec2 vRoom;\nvoid main() {')
      .replace('#include <lights_fragment_begin>', `float roomSun = vRoom.y;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        // shadows end somewhere: past that a room is dark, instead of lit through its walls
        vec2 roomRim = abs(vDirectionalShadowCoord[0].xy / vDirectionalShadowCoord[0].w - 0.5);
        roomSun *= mix(1.0, 1.0 - smoothstep(0.4, 0.49, max(roomRim.x, roomRim.y)), step(vRoom.x, 0.92));
      #endif
      ${lights.slice(0, cut)}${own}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n    reflectedLight.indirectDiffuse *= vRoom.x;')
  }
  m.customProgramCacheKey = () => 'roomy ' + T.Material.prototype.customProgramCacheKey.call(m)
  return m
}
