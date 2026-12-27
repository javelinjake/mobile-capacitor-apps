import { MOST_CRESTS } from '../swell'

/** The sea: waves on their way in, ripples, the colour of deep and shallow water, and froth. Goes in the beach's picture. */
export const WATER = `
/* A wave on its way in, how high it is here and how much of its top has broken. */
float crestAt(vec2 p, out float froth) {
  float sum = 0.0; froth = 0.0;
  float bend = (roughAt(vec2(p.x, 117.0), 900.0).g - 0.5) * 34.0;
  float side = clamp(1.0 + uLean * (p.x / 195.0 - 1.0), 0.2, 1.6);
  for (int index = 0; index < ${MOST_CRESTS}; index++) {
    vec2 crest = uCrests[index]; if (crest.y <= 0.0) continue;
    float away = p.y - crest.x - bend; float size = crest.y * side;
    /* Steep at the front and long behind. */
    sum += (away > 0.0 ? exp(-away * away / 60.0) : exp(-away * away / 700.0)) * size;
    froth += smoothstep(-26.0, 2.0, away) * smoothstep(9.0, 3.0, away) * smoothstep(0.32, 0.9, size);
  }
  return sum;
}

struct Sea { float swell, froth, front, crest; vec3 face; vec2 drift; };

/* The shape of the top of the water: the way it slopes, the swell, and two lots of ripples crossing. */
Sea seaAt(vec2 p, float depth, vec2 slope, float solid) {
  Sea sea;
  float atSea = 1.0 - smoothstep(112.0, 140.0, p.y);
  float on = 0.0;
  sea.swell = 0.0; sea.froth = 0.0;
  if (atSea > 0.0) {
    float unused;
    sea.swell = crestAt(p, sea.froth) * atSea;
    on = crestAt(p + vec2(0.0, 3.0), unused) * atSea;
    sea.froth *= atSea;
  }
  sea.drift = vec2(uTime * 0.011, uTime * 0.021);
  const vec2 ON = vec2(1.0, 0.0);
  vec2 one = p + sea.drift * 118.0, two = p - sea.drift.yx * 92.0;
  float a = roughAt(one, 118.0).a, b = roughAt(two, 71.0).g;
  vec2 ripple = vec2(roughAt(one + ON * 1.4, 118.0).a - a, roughAt(one + ON.yx * 1.4, 118.0).a - a) * 1.1
    + vec2(roughAt(two + ON * 0.85, 71.0).g - b, roughAt(two + ON.yx * 0.85, 71.0).g - b) * 2.4;
  ripple *= mix(0.35, 1.0, smoothstep(0.05, 1.1, depth));
  vec2 tilt = slope * 0.55 * smoothstep(0.0, 0.10, depth) * (1.0 - atSea) + vec2(0.0, (on - sea.swell) * 7.0) + ripple;
  sea.face = normalize(vec3(-tilt, 1.0));
  /* Its light and dark sides, front and back. */
  sea.crest = 1.0 + sea.swell * 0.55 - on * 0.30;
  /* White where it is steep, which is the front of a wave as it runs up the sand and not its back. */
  float steep = length(slope);
  sea.front = smoothstep(0.014, 0.046, steep / STEEP) * smoothstep(0.0, 0.06, depth) * (1.0 - atSea * 0.7) * (1.0 - solid)
    * (1.0 - 0.92 * smoothstep(0.15, 0.6, slope.y / max(steep, 0.001)));
  return sea;
}

/* Froth in the light there is. */
vec3 frothAt(float bubbles, float lean, float shadow) {
  return mix(vec3(0.93, 0.965, 0.97), vec3(0.36, 0.43, 0.54), uNight) * (0.66 + 0.34 * shadow) * (0.90 + 0.16 * bubbles) * mix(0.92, clamp(lean, 0.7, 1.15), 0.5);
}

/* Water over whatever is there already. d is how deep, and fromEdge how far it is to where it stops. */
vec3 coverWith(Sea sea, vec3 under, vec2 p, float d, float fromEdge, float foam, float solid, float shadow, float open) {
  /* Clear in the shallows, then green, then blue. */
  float thick = max(d, 0.0) + sea.swell * 0.35;
  vec3 through = exp(-thick * vec3(1.75, 0.62, 0.46));
  vec3 shallow = mix(fromScreen(vec3(0.36, 0.76, 0.76)), fromScreen(vec3(0.16, 0.36, 0.48)), uNight);
  vec3 deep = mix(fromScreen(vec3(0.03, 0.40, 0.55)), fromScreen(vec3(0.03, 0.14, 0.26)), uNight);
  vec3 body = mix(shallow, deep, smoothstep(0.25, 1.9, thick));
  float lean = clamp(dot(sea.face, SUN) / SUN.z, 0.35, 1.6);
  float light = mix(0.72, 1.0, shadow) * mix(0.85, 1.0, open) * mix(1.0, lean, 0.75) * sea.crest;
  vec3 colour = under * through + body * (1.0 - through) * light * mix(1.0, 0.8, uNight);
  /* Light gathered into threads on the bottom. */
  if (thick < 2.0) {
    float web = roughAt(p + sea.drift * 150.0, 88.0).b * 0.5 + roughAt(p - sea.drift.yx * 127.0, 67.0).b * 0.5;
    colour += sunlight() * pow(clamp(1.0 - web * 1.9, 0.0, 1.0), 3.0) * 0.34 * exp(-thick * 1.7) * smoothstep(0.03, 0.22, d) * shadow * (1.0 - solid * 0.7);
  }
  colour += skylight() * (0.09 + pow(1.0 - max(dot(sea.face, EYE), 0.0), 3.0) * 1.6) * smoothstep(0.0, 0.3, d);
  float glint = pow(max(dot(normalize(sea.face * vec3(1.6, 1.6, 1.0)), HALFWAY), 0.0), 230.0);
  colour += sunlight() * glint * 0.60 * shadow * smoothstep(0.05, 0.4, d);

  /* Froth: a bright line at the edge, lace behind it, and white water where it breaks. */
  vec2 ride = vec2(0.0, -uTime * 1.1) + sea.face.xy * 2.8;
  float lace = roughAt(p + ride, 92.0).b, bubbles = roughAt(p + ride, 33.0).b;
  float amount = clamp(foam * 1.15 + max(sea.froth, sea.front) * 0.95, 0.0, 1.0);
  float edge = smoothstep(0.0, 1.0, fromEdge) * (1.0 - smoothstep(1.6, mix(3.0, 7.5, roughAt(p, 150.0).g), fromEdge));
  float rim = edge * mix(0.75, 0.55, solid) * (0.70 + 0.30 * smoothstep(0.5, 0.1, bubbles));
  float net = smoothstep(amount * 0.62 + 0.02, amount * 0.62 - 0.14, lace * 0.75 + bubbles * 0.25) * smoothstep(0.03, 0.22, amount);
  float white = clamp(max(rim, net * (0.35 + 0.65 * amount)) + smoothstep(0.72, 1.0, amount) * 0.35, 0.0, 1.0);
  return mix(colour, frothAt(bubbles, lean, shadow), white * mix(0.94, 0.75, solid));
}
`
