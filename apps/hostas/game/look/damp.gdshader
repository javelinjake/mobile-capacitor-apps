shader_type spatial;
render_mode blend_mix, unshaded, shadows_disabled;
// Where you've watered the tiny worms in. You can nearly see them.

varying vec2 at;

void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

float chance(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void fragment() {
	vec2 p = (UV - 0.5) * 2.0;
	float r = length(p) + 0.03 * sin(atan(p.y, p.x) * 7.0);
	vec2 cell = floor(UV * 34.0);
	vec2 spot = fract(UV * 34.0) - 0.5 - 0.3 * vec2(sin(TIME * 0.9 + chance(cell) * 40.0), cos(TIME * 0.8 + chance(cell.yx) * 40.0));
	float worm = smoothstep(0.16, 0.06, length(spot * vec2(1.0, 0.45))) * step(0.72, chance(cell + 3.0));
	float edge = smoothstep(1.0, 0.92, r);
	// It stops at the edging.
	edge *= smoothstep(3.34, 3.28, abs(at.x)) * smoothstep(5.1, 5.0, at.y) * smoothstep(-6.3, -6.2, at.y);
	ALBEDO = mix(vec3(0.02, 0.05, 0.05), vec3(0.62, 0.95, 0.85), clamp(worm, 0.0, 1.0));
	ALPHA = edge * (0.30 + 0.34 * worm);
}
