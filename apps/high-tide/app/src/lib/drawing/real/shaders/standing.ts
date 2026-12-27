import { HEAD, RELIEF_AT } from './shared'

export const MOST_OPENINGS = 12

/*
 * What stands on the beach, lit. Each pixel looks from the player's side down to the first height in its way, a few times
 * over for clean edges. Drawn once, and again only when something falls. Alpha says how much of the pixel it covers, and
 * `outUp` how high up it was hit, which is also how far down the beach its foot is.
 */
export const STANDING = `${HEAD}${RELIEF_AT}
uniform sampler2D uNoise;
uniform float uTallest;
uniform int uLooks;
layout(location = 1) out vec4 outUp;
uniform vec4 uOpenings[${MOST_OPENINGS}];
uniform float uBottoms[${MOST_OPENINGS}];
uniform int uHowMany;

struct Skin { vec2 top, side; float upright; };
vec4 roughAt(Skin skin, float size, vec2 on) {
  return mix(texture(uNoise, skin.top / size + on), texture(uNoise, skin.side / size + on), skin.upright);
}
float shadowAt(vec3 from) {
  float lit = 1.0; float along = 1.2;
  float flat_ = length(SUN.xy);
  for (int index = 0; index < 60; index++) {
    vec3 at = from + SUN * along;
    if (at.z > uTallest) break;
    float over = reliefAt(at.xy).r - at.z;
    lit = min(lit, 1.0 - smoothstep(-0.06 * along - 0.2, 0.10 * along + 0.3, over));
    along += 0.5 + along * 0.025;
  }
  return lit;
}
float opennessAt(vec3 from) {
  float shut = 0.0;
  for (int index = 0; index < 10; index++) {
    float angle = float(index) * 2.399963; float away = 1.6 + float(index) * 1.0;
    float over = reliefAt(from.xy + vec2(cos(angle), sin(angle)) * away).r - from.z;
    shut += clamp(over / away, 0.0, 1.4) * (index < 5 ? 1.0 : 0.8);
  }
  return exp(-shut * 0.20);
}

/* Its light, and how high up it was hit: less than nothing when there is only sand. */
vec4 lookAt(vec2 p) {
  float furthest = uTallest * TILT;
  float before = furthest, hit = -1.0;
  const int LOOKS = 90;
  for (int index = 1; index <= LOOKS; index++) {
    float down = furthest * (1.0 - float(index) / float(LOOKS));
    float height = reliefAt(p + vec2(0.0, down)).r;
    if (height > 0.35 && height * TILT >= down) { hit = down; break; }
    before = down;
  }
  if (hit < 0.0) return vec4(0.0, 0.0, 0.0, -1.0);
  float under = hit;
  for (int index = 0; index < 6; index++) {
    float middle = (before + under) * 0.5;
    float height = reliefAt(p + vec2(0.0, middle)).r;
    if (height > 0.35 && height * TILT >= middle) under = middle; else before = middle;
  }
  vec2 foot = p + vec2(0.0, under);
  vec2 there = reliefAt(foot);
  /* On a side, the height it was hit at. On a top, the top. */
  float z = min(under / TILT, there.r);
  float slopeX = reliefAt(foot + vec2(0.75, 0.0)).r - reliefAt(foot - vec2(0.75, 0.0)).r;
  float slopeY = reliefAt(foot + vec2(0.0, 0.75)).r - reliefAt(foot - vec2(0.0, 0.75)).r;
  vec3 normal = normalize(vec3(-slopeX / 1.5, -slopeY / 1.5, 1.0));
  float upright = 1.0 - smoothstep(0.25, 0.7, normal.z);

  float isShell = smoothstep(0.75, 0.95, there.g);
  float isRock = smoothstep(0.25, 0.45, there.g) * (1.0 - isShell);
  /* Rough all over, the same way up a side as across a top: one pattern for each, and as much of it as is needed. */
  Skin skin = Skin(foot, vec2(foot.x + foot.y * 0.35, z * 1.15 + foot.y * 0.2), upright);
  vec4 fine = roughAt(skin, 74.0, vec2(0.0));
  vec4 fine2 = roughAt(skin, 74.0, vec2(0.006, 0.0));
  vec4 fine3 = roughAt(skin, 74.0, vec2(0.0, 0.006));
  vec4 broad = roughAt(skin, 260.0, vec2(0.37));
  vec2 rough = vec2(fine2.a - fine.a, fine3.a - fine.a) * mix(2.0, 3.6, isRock) * (1.0 - isShell);
  normal = normalize(normal + vec3(rough.x, rough.y, 0.0) + vec3(roughAt(skin, 41.0, vec2(0.0)).r - 0.5, roughAt(skin, 41.0, vec2(0.31)).r - 0.5, 0.0) * 0.26 * (1.0 - isShell));

  float grain = roughAt(skin, 60.0, vec2(0.0)).r;
  vec3 sand = mix(fromScreen(vec3(0.91, 0.75, 0.50)), fromScreen(vec3(0.82, 0.63, 0.39)), broad.g);
  sand *= 0.86 + grain * 0.26;
  sand *= mix(1.0, 0.70, step(0.94, grain)) ;
  /* The rings a bucket leaves, and darker sand near the ground, where it is still wet. */
  sand *= 1.0 - upright * 0.10 * smoothstep(0.35, 0.9, sin(z * 1.5 + fine.g * 5.0));
  sand *= mix(0.90, 1.05, smoothstep(0.0, 14.0, z));
  vec3 rock = mix(fromScreen(vec3(0.47, 0.45, 0.43)), fromScreen(vec3(0.66, 0.62, 0.56)), smoothstep(0.3, 0.7, broad.g));
  rock *= 0.72 + fine.a * 0.55;
  rock = mix(rock, fromScreen(vec3(0.30, 0.36, 0.22)), (1.0 - smoothstep(1.5, 7.0, z + fine.g * 4.0)) * 0.75);
  rock = mix(rock, fromScreen(vec3(0.80, 0.78, 0.72)), smoothstep(0.70, 0.78, fine.a) * (1.0 - smoothstep(6.0, 13.0, z)) * 0.6);
  vec3 shell = mix(fromScreen(vec3(0.97, 0.90, 0.84)), fromScreen(vec3(0.90, 0.64, 0.58)), smoothstep(0.35, 0.65, fine.g));
  vec3 colour = mix(mix(sand, rock, isRock), shell, isShell);

  float hole = 0.0;
  for (int index = 0; index < uHowMany; index++) {
    vec4 opening = uOpenings[index];
    if (abs(foot.y - opening.y) > 5.0 || upright < 0.3) continue;
    float across = abs(p.x - opening.x) / opening.z;
    float arch = opening.w - opening.z * 0.9 * (1.0 - sqrt(max(0.0, 1.0 - across * across)));
    hole = max(hole, smoothstep(1.08, 0.88, across) * smoothstep(arch + 0.5, arch - 0.5, z) * smoothstep(uBottoms[index] - 0.5, uBottoms[index] + 0.3, z));
  }
  colour = mix(colour, colour * vec3(0.13, 0.10, 0.09), hole);

  vec3 at = vec3(foot, z + 0.4) + normalize(vec3(-slopeX, -slopeY, 0.6)) * 0.7;
  float sun = max(dot(normal, SUN), 0.0) / SUN.z;
  sun = min(sun, 1.45) * shadowAt(at);
  float open = opennessAt(vec3(foot, z + 0.4));
  vec3 bounce = vec3(0.34, 0.25, 0.14) * (1.0 - normal.z) * mix(1.0, 0.25, uNight);
  vec3 lit = colour * (sunlight() * 0.70 * sun + (skylight() * (0.55 + 0.45 * normal.z) + bounce) * open);
  return vec4(lit, clamp(under / max(furthest, 0.001), 0.0, 1.0));
}

void main() {
  vec4 sum = vec4(0.0); float up = 0.0;
  for (int index = 0; index < uLooks; index++) {
    float turn = float(index) * 1.5708 + 0.46;
    vec4 seen = lookAt(placeOf(gl_FragCoord.xy + (uLooks > 1 ? vec2(cos(turn), sin(turn)) * 0.38 : vec2(0.0))));
    if (seen.a >= 0.0) { sum += vec4(seen.rgb, 1.0); up += seen.a; }
  }
  float shown = max(sum.a, 1.0);
  outColour = vec4(toScreen(sum.rgb / shown), sum.a / float(uLooks));
  outUp = vec4(up / shown, 0.0, 0.0, 1.0);
}`

/** The shade it all throws on the sand: red for sunlight that gets there, green for how open to the sky it is. */
export const SHADE = `${HEAD}${RELIEF_AT}
uniform float uTallest;
void main() {
  vec2 p = placeOf(gl_FragCoord.xy);
  float lit = 1.0; float along = 0.8;
  for (int index = 0; index < 70; index++) {
    vec3 at = vec3(p, 0.2) + SUN * along;
    if (at.z > uTallest) break;
    float over = reliefAt(at.xy).r - at.z;
    lit = min(lit, 1.0 - smoothstep(-0.05 * along - 0.2, 0.12 * along + 0.3, over));
    along += 0.5 + along * 0.025;
  }
  float shut = 0.0;
  for (int index = 0; index < 14; index++) {
    float angle = float(index) * 2.399963; float away = 1.5 + float(index) * 1.25;
    shut += clamp(reliefAt(p + vec2(cos(angle), sin(angle)) * away).r / away, 0.0, 1.2);
  }
  outColour = vec4(lit, exp(-shut * 0.13), 0.0, 1.0);
}`
