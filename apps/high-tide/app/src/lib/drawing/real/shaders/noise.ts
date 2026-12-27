import { decimal, HEAD } from './shared'

/*
 * One square of randomness that joins up with itself, made once and used for everything: red is grains, green is slow
 * bumps, blue is the threads between bubbles, and alpha is finer bumps.
 */
export const NOISE_SIZE = 512
export const NOISE = `${HEAD}
uint mixed(uvec2 v) {
  v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u;
  return v.x;
}
float random(ivec2 at, int size, int salt) {
  ivec2 wrapped = ((at % size) + size) % size;
  return float(mixed(uvec2(wrapped) + uvec2(uint(salt) * 7919u, uint(salt) * 104729u)) & 0xFFFFu) / 65535.0;
}
float bumps(vec2 at, int size, int salt) {
  ivec2 cell = ivec2(floor(at)); vec2 part = fract(at); part = part * part * part * (part * (part * 6.0 - 15.0) + 10.0);
  return mix(mix(random(cell, size, salt), random(cell + ivec2(1, 0), size, salt), part.x),
    mix(random(cell + ivec2(0, 1), size, salt), random(cell + ivec2(1, 1), size, salt), part.x), part.y);
}
float layers(vec2 uv, int size, int salt) {
  float sum = 0.0, weight = 0.5; 
  for (int layer = 0; layer < 5; layer++) { sum += weight * bumps(uv * float(size), size, salt + layer); size *= 2; weight *= 0.5; }
  return sum / 0.97;
}
float threads(vec2 uv, int size, int salt) {
  vec2 at = uv * float(size); ivec2 cell = ivec2(floor(at)); float first = 9.0, second = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 near = cell + ivec2(x, y);
    float away = distance(at, vec2(near) + vec2(random(near, size, salt), random(near, size, salt + 1)));
    if (away < first) { second = first; first = away; } else if (away < second) second = away;
  }
  return second - first;
}
void main() {
  vec2 uv = gl_FragCoord.xy / ${decimal(NOISE_SIZE)};
  float grain = random(ivec2(gl_FragCoord.xy), ${NOISE_SIZE}, 3);
  vec2 bend = vec2(layers(uv, 6, 40), layers(uv, 6, 50)) - 0.5;
  float lace = threads(uv + bend * 0.10, 14, 60) * 0.62 + threads(uv + bend * 0.06, 31, 70) * 0.38;
  outColour = vec4(grain, layers(uv, 5, 10), clamp(lace, 0.0, 1.0), layers(uv, 24, 20));
}`
