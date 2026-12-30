// Shared by everything drawn inside the machine: the light, the soft shade coins cast, and the way
// Blender's film turns bright light into colour, so what's drawn live matches what was rendered.

// Three square maps side by side: what the machine looks like from its middle, sharp, soft and as
// plain light. See art/shine.py.
uniform sampler2D shine : filter_linear, repeat_disable;
// The coins from straight above. `heights` is how high the top one is; `soft_heights` is the same,
// blurred a little (red) and a lot (green).
uniform sampler2D heights : filter_linear, repeat_disable;
uniform sampler2D soft_heights : filter_linear, repeat_disable;

// White is the arcade as usual, black is a power cut. Set on each material rather than shared by all of them:
// Godot's shared ones use up more room than some phones allow a shader.
uniform vec3 house_light = vec3(1.0);
// How much coins shade what's under them. Less while they're all floating about, or it's all rings.
uniform float shade_by = 1.0;

const float BRIGHTEST = 12.0;
const vec4 PLAN = vec4(-5.0, -0.5, 10.0, 9.6); // left, back, wide, deep
const float TALLEST = 4.0;

vec3 film(vec3 light) {
	// The Khronos neutral curve: true colours up to 0.8, then a gentle roll to white.
	float low = min(light.r, min(light.g, light.b));
	light -= low < 0.08 ? low - 6.25 * low * low : 0.04;
	float peak = max(light.r, max(light.g, light.b));
	if (peak < 0.76) {
		return light;
	}
	float rolled = 1.0 - 0.0576 / (peak + 0.24 - 0.76);
	light *= rolled / peak;
	return mix(vec3(rolled), light, 1.0 / (0.15 * (peak - rolled) + 1.0));
}

vec2 folded(vec3 way) {
	way /= abs(way.x) + abs(way.y) + abs(way.z);
	vec2 spot = way.xz;
	if (way.y < 0.0) {
		spot = (1.0 - abs(way.zx)) * vec2(way.x < 0.0 ? -1.0 : 1.0, way.z < 0.0 ? -1.0 : 1.0);
	}
	const float edge = 4.0 / 256.0;
	return (spot * 0.5 + 0.5) * (1.0 - 2.0 * edge) + edge;
}

vec3 look_up(vec2 spot, float tile) {
	vec3 stored = textureLod(shine, vec2((spot.x + tile) / 3.0, spot.y), 0.0).rgb;
	return stored * stored * BRIGHTEST;
}

// A reflection seen from `from`: the walls are close, so it matters where in the machine you are.
vec3 inside_box(vec3 from, vec3 way) {
	const vec3 low = vec3(-6.0, -1.5, -2.0);
	const vec3 high = vec3(6.0, 11.0, 13.0);
	const vec3 middle = vec3(0.0, 1.2, 5.0);
	vec3 safe = way + vec3(0.0001);
	vec3 far = max((high - from) / safe, (low - from) / safe);
	return from + way * min(far.x, min(far.y, far.z)) - middle;
}

vec3 reflected(vec3 from, vec3 way, float rough) {
	vec2 spot = folded(normalize(inside_box(from, way)));
	return mix(look_up(spot, 0.0), look_up(spot, 1.0), clamp(rough, 0.0, 1.0));
}

vec3 lit_from(vec3 normal) {
	return look_up(folded(normal), 2.0);
}

// How much light gets past the coins around a spot. 1 is all of it.
float shade_at(vec3 at, vec2 dot_at) {
	vec2 spot = (at.xz - PLAN.xy) / PLAN.zw;
	vec2 blurred = textureLod(soft_heights, spot, 0.0).rg * TALLEST;
	// Heights come in steps, and so does the walk towards the lamp below. A little grain hides the edges.
	float grain = fract(52.9829189 * fract(dot(floor(dot_at), vec2(0.06711056, 0.00583715)))) - 0.5;
	at.y += grain * 0.02;
	// Something well above, like a coin in the air, barely darkens what's under it.
	float near_by = 1.0 - 0.75 * smoothstep(0.7, 1.9, blurred.r - at.y);
	float close = clamp((blurred.r - at.y - 0.02) * 5.0, 0.0, 0.62) * near_by;
	float wide = clamp((blurred.g - at.y + 0.06) * 0.50, 0.0, 0.40);
	// A soft shadow from the lamps at the front, a little to the left.
	float hidden = 0.0;
	const vec2 lamp = vec2(-0.45, 0.62);
	for (int i = 1; i <= 3; i++) {
		float along = (float(i) + grain) * 0.17;
		float over = textureLod(heights, spot + lamp * along / PLAN.zw, 0.0).r * TALLEST;
		float above = over - at.y - along * 0.42 - 0.03;
		hidden += clamp(above * 5.0, 0.0, 1.0) * (1.0 - 0.8 * smoothstep(0.7, 1.9, above));
	}
	float inside = (1.0 - smoothstep(2.1, 2.5, at.y)) * step(abs(at.x), 5.05) * step(at.z, 8.9);
	return mix(1.0, (1.0 - close) * (1.0 - wide) * (1.0 - hidden * 0.20), inside * shade_by);
}
