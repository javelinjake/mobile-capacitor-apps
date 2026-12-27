import { MOST_CRESTS } from '../swell'
import { decimal, HEAD } from './shared'
import { WATER } from './water'

/** Units up for each unit of height in the rules, so a wall stands about as high as half its width. */
const STEEP = 17

/*
 * The whole picture: sand, water over it, froth on that, and what stands in it. `uGrid` is the height of the sand, the
 * depth of water (below nothing where the sand is higher than the water beside it), how damp it is and how much froth
 * there is. `uSand` is what has been piled up or dug. This runs for every pixel of every picture, so nothing is worked
 * out for sand under deep water or for water on dry sand.
 */
export const BEACH = `${HEAD}
uniform sampler2D uGrid, uSand, uNoise, uStanding, uUp, uShade, uLitter;
uniform vec2 uScreen;
uniform float uTime, uTallest, uLean, uFine;
uniform vec2 uCrests[${MOST_CRESTS}];
const float STEEP = ${decimal(STEEP)};
const vec2 GRID = vec2(39.0, 62.0);
const vec3 EYE = normalize(vec3(0.0, 0.42, 0.9));
const vec3 HALFWAY = normalize(SUN + EYE);

/* The bumps at a place, one square of them this many units across. It says how sharp to be, which cannot be left to the
   chip where some pixels skip it. */
vec4 roughAt(vec2 p, float size) { return textureLod(uNoise, p / size, max(0.0, uFine - log2(size))); }

/* Smooth between squares, and smooth where they join, so nothing ever shows the grid. */
vec4 smoothly(sampler2D from, vec2 p) {
  vec2 at = p / 10.0 - 0.5; vec2 cell = floor(at); vec2 part = at - cell; vec2 rest = 1.0 - part;
  vec2 w0 = rest * rest * rest / 6.0;
  vec2 w1 = (4.0 - 6.0 * part * part + 3.0 * part * part * part) / 6.0;
  vec2 w3 = part * part * part / 6.0; vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 h0 = (cell - 0.5 + w1 / g0) / GRID, h1 = (cell + 1.5 + w3 / g1) / GRID;
  return (textureLod(from, h0, 0.0) * g0.x + textureLod(from, vec2(h1.x, h0.y), 0.0) * g1.x) * g0.y
    + (textureLod(from, vec2(h0.x, h1.y), 0.0) * g0.x + textureLod(from, h1, 0.0) * g1.x) * g1.y;
}
vec4 gridAt(vec2 p) { return textureLod(uGrid, p / 10.0 / GRID, 0.0); }
float inside(float x) { return smoothstep(-9.0, 1.0, x) * smoothstep(399.0, 389.0, x); }
${WATER}
/* Walls and hollows shade the sand beside them: how much sun gets here, and how far down in a hollow it is. */
vec2 shadedBy(vec2 p, float height, float within) {
  float shadow = 1.0, round_ = 0.0;
  vec2 toSun = SUN.xy / length(SUN.xy); float climb = SUN.z / length(SUN.xy);
  for (int index = 1; index <= 5; index++) {
    float away = float(index) * (2.2 + float(index) * 0.75);
    vec2 to = p + toSun * away;
    float there = gridAt(to).r;
    shadow = min(shadow, 1.0 - smoothstep(-0.8, 2.6 + away * 0.08, (there - height) * STEEP - away * climb) * inside(to.x));
    if (index == 3 || index == 5) round_ += there + gridAt(p - toSun * away).r + gridAt(p + toSun.yx * vec2(1.0, -1.0) * away).r + gridAt(p - toSun.yx * vec2(1.0, -1.0) * away).r;
  }
  return vec2(shadow, clamp((round_ / 8.0 - height) * 0.75 * within, -0.12, 0.42));
}

struct Sand { vec3 colour; float shadow; };

/* Sand in the light there is. q is the place, a little to one side when it is seen through ripples. */
Sand sandAt(vec2 p, vec2 q, vec4 here, vec2 slope, float piled, float within, float depth, vec2 shade) {
  float onLand = smoothstep(118.0, 134.0, p.y);
  vec4 slow = roughAt(q, 330.0), fine = roughAt(q, 96.0);
  float grain = roughAt(q, 128.0).r;
  float worked = smoothstep(0.10, 0.45, abs(piled)), dug = smoothstep(0.12, 0.7, -piled), heaped = smoothstep(0.10, 0.6, piled);
  /* Lumps where somebody has been at it with a spade, and the marks the wind leaves where they have not. */
  vec2 bumpy = vec2(roughAt(q + vec2(0.9, 0.0), 96.0).a - fine.a, roughAt(q + vec2(0.0, 0.9), 96.0).a - fine.a) * mix(0.9, 4.6, worked);
  float wind = cos(q.y * 0.62 + q.x * 0.10 + slow.g * 26.0) * (1.0 - worked) * (1.0 - smoothstep(0.1, 0.5, here.b)) * smoothstep(0.42, 0.62, slow.a) * onLand;
  bumpy += vec2(0.018, 0.11) * wind;
  vec2 speck = vec2(grain - 0.5, roughAt(q + 78.0, 128.0).r - 0.5) * 0.24;

  float damp = clamp(max(here.b * 1.25, smoothstep(-0.05, 0.02, depth) * 0.95), 0.0, 1.0);
  damp = max(damp, dug * 0.55);
  vec3 dry = mix(fromScreen(vec3(0.955, 0.855, 0.665)), fromScreen(vec3(0.932, 0.815, 0.610)), smoothstep(0.30, 0.72, slow.g));
  dry *= 0.90 + grain * 0.18;
  dry = mix(dry, dry * vec3(0.55, 0.47, 0.42), step(0.962, grain) * 0.8);
  dry = mix(dry, vec3(0.95, 0.90, 0.80), step(grain, 0.028) * 0.5);
  /* Higher ground is paler and hollows are darker, which is the only sign of a gully from above. */
  dry *= 1.0 + clamp((here.r - piled - (p.y - 130.0) * 0.0035) * 0.24, -0.20, 0.13) * onLand;
  float moist = clamp(damp + heaped * 0.16 * (1.0 - damp), 0.0, 1.0);
  vec3 bed = mix(dry, dry * vec3(0.55, 0.46, 0.36), moist * 0.92);
  /* The litter joins up with itself at the sides, so it is told how sharp to be as well. */
  vec4 litter = textureLod(uLitter, vec2(q.x / 390.0, (q.y - 130.0) / 490.0), max(0.0, uFine - 8.0));
  bed = mix(bed, fromScreen(litter.rgb / max(litter.a, 0.001)) * mix(1.0, 0.75, damp), litter.a * (1.0 - smoothstep(0.03, 0.14, abs(piled))) * step(130.0, q.y) * step(q.y, 620.0));

  vec2 shaded = shadedBy(p, here.r, within * onLand);
  float shadow = min(shaded.x, shade.r);
  vec3 normal = normalize(vec3(-slope - bumpy * (1.0 - damp * 0.5) - speck * (1.0 - damp * 0.6), 1.0));
  float sun = min(max(dot(normal, SUN), 0.0) / SUN.z, 1.5);
  vec3 colour = bed * (sunlight() * 0.70 * sun * shadow + skylight() * (1.0 - shaded.y) * shade.g * 0.95);
  /* Wet sand shines. */
  float shine = pow(max(dot(normalize(vec3(-slope * 0.6 - bumpy * 0.15, 1.0)), HALFWAY), 0.0), 26.0);
  colour += (sunlight() * shine * 0.16 * shadow + skylight() * 0.10) * smoothstep(0.35, 0.9, damp) * (1.0 - dug * 0.5) * (1.0 - smoothstep(-0.01, 0.02, depth));
  return Sand(colour, shadow);
}

void main() {
  vec2 p = placeOf(gl_FragCoord.xy);
  vec2 screen = gl_FragCoord.xy / uScreen;
  vec4 standing = textureLod(uStanding, screen, 0.0);
  float solid = standing.a;
  float down = textureLod(uUp, screen, 0.0).r * uTallest * TILT, up = down / TILT;
  vec2 shade = textureLod(uShade, screen, 0.0).rg;

  const float NUDGE = 2.6;
  float within = inside(p.x);
  float piled = smoothly(uSand, p).r * within;
  /* Away from anything that has been built, the water wanders a little, or its edge would be as straight as the squares. */
  float open = 1.0 - smoothstep(0.02, 0.12, abs(piled));
  vec2 w = p + (vec2(roughAt(p + 129.0, 430.0).g, roughAt(p + 204.0, 340.0).g) - 0.5) * vec2(16.0, 26.0) * open;
  vec4 here = smoothly(uGrid, w);
  vec4 right = smoothly(uGrid, w + vec2(NUDGE, 0.0)), below = smoothly(uGrid, w + vec2(0.0, NUDGE));
  vec2 slope = vec2(right.r - here.r, below.r - here.r) * within / NUDGE * STEEP;
  vec2 deeper = vec2(right.g - here.g, below.g - here.g) / NUDGE;

  /* The sea is never quite still. */
  float lap = (sin(uTime * 1.1 + p.x * 0.016) * 0.5 + sin(uTime * 0.73 - p.x * 0.031) * 0.5) * 0.045 * (1.0 - smoothstep(120.0, 146.0, p.y));
  float ragged = (roughAt(p, 210.0).g - 0.5) * 0.05 + (roughAt(p, 60.0).a - 0.5) * 0.022;
  float depth = here.g + lap + ragged * smoothstep(0.5, 0.0, abs(here.g));

  /* What stands here is in front of the sand, and the sea can come up it. */
  vec4 foot = solid > 0.0 ? gridAt(p + vec2(0.0, down)) : here;
  float d = mix(depth, foot.g - up / STEEP, solid);
  float wetness = smoothstep(0.0, mix(0.022, 0.05, solid), d);
  bool hasWater = wetness > 0.0;
  Sea sea;
  if (hasWater) sea = seaAt(p, depth, slope + deeper * STEEP, solid);

  vec2 q = p + (hasWater ? sea.face.xy * clamp(depth, 0.0, 0.8) * 9.0 : vec2(0.0));
  Sand sand = Sand(vec3(0.0), shade.r);
  if (solid < 1.0) sand = sandAt(p, q, here, slope, piled, within, depth, shade);
  float soaked = 1.0 - smoothstep(-0.02, 0.28, up / STEEP - max(foot.g, 0.0) - foot.b * 0.12);
  vec3 stood = fromScreen(standing.rgb) * mix(1.0, 0.62, soaked * smoothstep(0.02, 0.3, max(foot.g, foot.b)));
  vec3 colour = mix(sand.colour, stood, solid);

  if (hasWater) {
    /* How far to the edge: the depth over how fast it changes. A film left on flat sand has no edge. */
    float fromEdge = mix(depth / max(length(deeper), 0.0035), d * STEEP * 1.6, solid);
    colour = mix(colour, coverWith(sea, colour, p, d, fromEdge, here.a, solid, sand.shadow, shade.g), wetness);
  }
  /* A wave leaves a line of bubbles on the sand it has just been over. */
  if (wetness < 1.0 && here.a > 0.12 && solid < 1.0) {
    float lace = roughAt(p, 92.0).b, bubbles = roughAt(p, 33.0).b;
    float left = (1.0 - wetness) * (1.0 - solid) * smoothstep(0.12, 0.7, here.a) * smoothstep(0.26, 0.10, lace * 0.6 + bubbles * 0.4);
    colour = mix(colour, frothAt(bubbles, 1.0, sand.shadow), left * 0.55);
  }
  outColour = vec4(toScreen(colour), 1.0);
}`
