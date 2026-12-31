shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled;
// The beam from the lamp on his hat, and the dust hanging in it. It's a sheet a little way into the hole, so solid
// ground hides it.

uniform vec2 from = vec2(0.0);
uniform vec2 way = vec2(1.0, 0.0);
uniform float reach = 3.0;
uniform float strong = 1.0;

varying vec2 spot;

void vertex() {
	spot = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xy;
}

vec2 scatter(vec2 at) {
	return fract(sin(vec2(dot(at, vec2(127.1, 311.7)), dot(at, vec2(269.5, 183.3)))) * 43758.5453);
}

// Specks, each wandering about in its own square.
float specks(vec2 at, float small) {
	vec2 cell = floor(at);
	vec2 luck = scatter(cell);
	vec2 off = 0.5 + 0.32 * vec2(sin(TIME * (0.3 + luck.x * 0.5) + luck.y * 40.0), cos(TIME * (0.25 + luck.y * 0.4) + luck.x * 40.0));
	float size = small * (0.5 + luck.x);
	float twinkle = 0.55 + 0.45 * sin(TIME * (0.9 + luck.y) + luck.x * 60.0);
	return (1.0 - smoothstep(size * 0.4, size, length(at - cell - off))) * twinkle * step(0.35, luck.y);
}

void fragment() {
	vec2 off = spot - from;
	float along = dot(off, way);
	float across = abs(dot(off, vec2(-way.y, way.x)));
	float wide = 0.07 + max(along, 0.0) * 0.42;
	float beam = (1.0 - smoothstep(wide * 0.25, wide, across)) * smoothstep(-0.05, 0.12, along);
	float far = length(off) / reach;
	beam *= pow(clamp(1.0 - far, 0.0, 1.0), 1.6);
	float round_ = pow(clamp(1.0 - far * 1.1, 0.0, 1.0), 2.0);
	vec2 drift = spot + vec2(0.0, TIME * 0.02);
	float dust = specks(drift * 4.5, 0.075) + 0.7 * specks(drift * 7.3 + 9.0, 0.09);
	vec2 edge = smoothstep(vec2(0.0), vec2(0.12), UV) * smoothstep(vec2(0.0), vec2(0.12), 1.0 - UV);
	vec3 warm = vec3(1.0, 0.80, 0.50);
	ALBEDO = warm * (beam * 0.42 + round_ * 0.10 + dust * (0.12 * round_ + 0.75 * beam + 0.05)) * strong * edge.x * edge.y;
}
