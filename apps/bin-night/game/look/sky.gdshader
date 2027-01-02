shader_type spatial;
render_mode unshaded, shadows_disabled, depth_draw_never;
// The night: a moon, stars that twinkle, and a bit of thin cloud. It's on a big flat card behind everything.

uniform vec4 high : source_color = vec4(0.035, 0.055, 0.17, 1.0);
uniform vec4 low : source_color = vec4(0.20, 0.27, 0.55, 1.0);
uniform vec2 moon = vec2(0.5, 0.8);
uniform float moon_size = 0.055;
uniform vec2 moved = vec2(0.0);
uniform float tall = 1.0;
// It's raining, so there's no moon to speak of.
uniform float cloudy = 0.0;

float luck(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float mist(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(luck(i), luck(i + vec2(1.0, 0.0)), f.x), mix(luck(i + vec2(0.0, 1.0)), luck(i + vec2(1.0, 1.0)), f.x), f.y);
}

void fragment() {
	vec2 p = vec2(UV.x, (1.0 - UV.y) * tall);
	float up = clamp(p.y / tall, 0.0, 1.0);
	vec3 c = mix(low.rgb, high.rgb, pow(clamp(up * 1.15 - 0.05, 0.0, 1.0), 0.75));
	vec2 q = p + moved;
	// Stars, a few sizes.
	vec2 cell = floor(q * 26.0);
	float l = luck(cell);
	vec2 spot = (cell + 0.2 + 0.6 * vec2(luck(cell + 3.1), luck(cell + 7.7))) / 26.0;
	float away = length(q - spot) * 26.0;
	float star = smoothstep(0.075 * (0.4 + l), 0.0, away) * step(0.62, l) * (0.65 + 0.35 * sin(TIME * (1.0 + l * 3.0) + l * 40.0));
	c += vec3(0.80, 0.86, 1.0) * star * smoothstep(0.12, 0.5, up) * (1.0 - cloudy);
	// The moon.
	float d = length(p - moon);
	float disc = smoothstep(moon_size, moon_size * 0.965, d);
	vec2 m = (p - moon) / moon_size;
	float seas = smoothstep(0.35, 0.75, mist(m * 1.7 + 4.0)) * 0.16 + smoothstep(0.5, 0.8, mist(m * 4.1)) * 0.07;
	vec3 face = vec3(1.0, 0.955, 0.80) * (1.0 - seas) * (1.0 - 0.10 * smoothstep(0.4, 1.0, length(m + vec2(0.3, -0.2))));
	c += vec3(0.42, 0.48, 0.66) * exp(-d * 11.0) * 0.95 * (1.0 - cloudy * 0.6);
	c += vec3(0.95, 0.85, 0.55) * exp(-max(d - moon_size, 0.0) * 52.0) * 0.30 * (1.0 - cloudy);
	c = mix(c, face, disc * (1.0 - cloudy * 0.93));
	// Cloud, drifting over.
	vec2 s = q * vec2(3.0, 9.0) + vec2(TIME * 0.012, 0.0);
	float wisp = mist(s) * 0.6 + mist(s * 2.3 + 5.0) * 0.3 + mist(s * 5.1) * 0.1;
	float cover = smoothstep(mix(0.58, 0.18, cloudy), 0.95, wisp);
	c = mix(c, mix(vec3(0.20, 0.27, 0.50), vec3(0.30, 0.37, 0.60), exp(-d * 6.0)) * (1.0 - 0.35 * cloudy), cover * mix(0.40, 0.75, cloudy));
	ALBEDO = c;
}
