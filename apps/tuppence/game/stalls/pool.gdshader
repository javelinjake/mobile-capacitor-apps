shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled, cull_disabled;
// The water in the hook a duck trough: a current going round, picture-book ripples, and soft at the edge.

uniform vec2 size = vec2(9.0, 12.0);
uniform float round = 4.4;
uniform vec3 deep : source_color = vec3(0.03, 0.40, 0.58);
uniform vec3 pale : source_color = vec3(0.20, 0.74, 0.82);

float edge(vec2 at) {
	vec2 corner = abs(at) - size * 0.5 + round;
	return length(max(corner, vec2(0.0))) + min(max(corner.x, corner.y), 0.0) - round;
}

void fragment() {
	vec2 at = (UV - 0.5) * size;
	float out_by = edge(at);
	if (out_by > -0.02) {
		discard;
	}
	float turn = atan(at.y * 0.75, at.x);
	float ring = length(at * vec2(1.0, 0.75));
	float flow = TIME * 0.55;
	float wave = sin(ring * 5.2 + sin(turn * 3.0 - flow * 1.6) * 1.4 + sin(turn * 7.0 - flow * 2.7) * 0.5);
	float streak = smoothstep(0.86, 0.98, wave) * (0.45 + 0.55 * sin(turn * 5.0 - flow * 3.0 + ring * 2.0));
	float dapple = sin(at.x * 2.3 + flow * 2.0 + sin(at.y * 1.9)) * sin(at.y * 2.7 - flow * 1.7 + sin(at.x * 1.4)) * 0.5 + 0.5;
	vec3 water = mix(deep, pale, 0.18 + 0.38 * dapple + 0.18 * smoothstep(-2.6, -0.2, out_by));
	water = mix(water, vec3(0.94, 1.0, 1.0), clamp(streak, 0.0, 1.0) * 0.55);
	// Froth where it meets the side, and the wall's shadow at the back.
	float froth = smoothstep(-0.20 - 0.07 * sin(turn * 23.0 - flow * 4.0), -0.05, out_by);
	water = mix(water, vec3(0.92, 1.0, 1.0), froth * 0.8);
	water *= mix(0.62, 1.0, smoothstep(-size.y * 0.5, -size.y * 0.5 + 1.9, at.y));
	ALBEDO = water;
}
