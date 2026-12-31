// The one light everything lives in: soft, warm and a bit like modelling clay under a studio lamp.
// Shared by the ground, the people and everything they find. The phone renderer does its sums on the colours as
// they're written, so nothing here is turned to linear light and back.

// Light creeps a little way round a corner, and the turn from light to dark is warmer than either.
vec3 clay_light(vec3 way, vec3 to_light, vec3 colour, vec3 paint, float reach) {
	float facing = dot(way, to_light);
	float lit = clamp((facing + 0.35) / 1.35, 0.0, 1.0);
	lit *= lit * (1.5 - 0.5 * lit);
	vec3 warm = mix(vec3(1.0), clamp(paint * 1.6 + 0.35, 0.0, 1.6), (1.0 - smoothstep(0.0, 0.7, lit)) * 0.6);
	return colour * warm * lit * reach;
}

// Deep down there's only the lamp. What it doesn't reach is dimmer and bluer, but never too dark to make out.
vec3 gloom(float far, float reach, float day) {
	float lit = 1.0 - smoothstep(reach * 0.30, reach * 1.75, far);
	return mix(mix(vec3(0.50, 0.48, 0.60), vec3(1.12, 1.05, 0.95), lit), vec3(1.0), day);
}

// Takes the glare off anything nearly white, so it keeps its shape in the light.
vec3 calm(vec3 paint, float most) {
	return paint * (1.0 - most * smoothstep(0.55, 0.95, dot(paint, vec3(0.30, 0.59, 0.11))));
}
