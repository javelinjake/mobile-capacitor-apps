import type { Shared } from './shared'
import { BackSide, Mesh, ShaderMaterial, SphereGeometry } from 'three'
import { share } from './shared'

/** The sky itself, for when the camera is low enough to see it: a wash of colour, slow clouds, and stars later on. */
export function createDome(shared: Shared): Mesh {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {},
    vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyLow;
      uniform sampler2D uNoise;
      uniform float uTime;
      uniform float uRain;
      uniform float uNight;
      void main() {
        vec3 way = normalize(vAt);
        float up = clamp(way.y, 0.0, 1.0);
        vec3 colour = mix(uSkyLow, uSkyTop, smoothstep(0.0, 0.55, up));
        vec2 at = way.xz / (up + 0.18) * 0.16 + vec2(uTime * 0.0016, 0.0);
        float puff = texture2D(uNoise, at).r * 0.62 + texture2D(uNoise, at * 2.7 + 0.3).g * 0.38;
        float cloud = smoothstep(0.56 - uRain * 0.3, 0.72 - uRain * 0.12, puff) * smoothstep(0.02, 0.16, up);
        vec3 lit = mix(vec3(1.0, 0.98, 0.95), uSkyLow, 0.35 + uNight * 0.6) * (1.0 - uRain * 0.28);
        colour = mix(colour, lit, cloud * (0.8 - uNight * 0.45));
        float star = step(0.9972, texture2D(uNoise, floor(way.xz / (up + 0.3) * 130.0) / 256.0 + 0.002).a) * uNight * (1.0 - cloud) * smoothstep(0.08, 0.3, up) * (1.0 - uRain);
        gl_FragColor = vec4(colour + star * 0.8, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  share(material, shared)
  const dome = new Mesh(new SphereGeometry(80, 24, 16), material)
  dome.renderOrder = -10
  dome.frustumCulled = false
  return dome
}
