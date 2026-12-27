import { TILT } from '../../tilt'
import { RELIEF } from '../relief'

const LONGEST = RELIEF.rows / RELIEF.columns * 390

/** A number as a shader has to have it, with a point in it. */
export const decimal = (value: number) => Number.isInteger(value) ? `${value}.0` : String(value)

/** Two triangles' worth of screen from one, with nothing to send. */
export const COVER = `#version 300 es
void main() {
  vec2 at = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
}`

/**
 * What every picture starts with. Places are in the beach's own units, and `uFrame` says where they fall: the beach's left
 * and top in pixels, units to a pixel, and how many pixels high the picture is.
 */
export const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec4 uFrame;
uniform float uNight;
layout(location = 0) out vec4 outColour;

const float TILT = ${decimal(TILT)};
/* Afternoon sun, low on the left and a little out to sea. Shadows fall to the right and slightly towards the player. */
const vec3 SUN = normalize(vec3(-0.68, -0.27, 0.62));

vec2 placeOf(vec2 pixel) { return (vec2(pixel.x, uFrame.w - pixel.y) - uFrame.xy) * uFrame.z; }
vec3 fromScreen(vec3 colour) { return colour * colour * (0.305306011 * colour + 0.682171111) + 0.012522878 * colour; }
vec3 toScreen(vec3 colour) { return max(1.055 * pow(max(colour, vec3(0.0)), vec3(0.416666667)) - 0.055, vec3(0.0)); }
vec3 sunlight() { return mix(vec3(1.06, 0.98, 0.84), vec3(0.22, 0.29, 0.44), uNight); }
vec3 skylight() { return mix(vec3(0.36, 0.42, 0.50), vec3(0.10, 0.145, 0.26), uNight); }
`

/** The heights of what stands on the beach. */
export const RELIEF_AT = `
uniform sampler2D uRelief;
vec2 reliefAt(vec2 p) {
  vec2 uv = vec2(p.x / 390.0, (p.y - ${decimal(RELIEF.top)}) / ${decimal(LONGEST)});
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec2(0.0);
  return texture(uRelief, uv).rg;
}
`
