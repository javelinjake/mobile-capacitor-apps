shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled, blend_mix, depth_draw_never, cull_disabled;
// A neon sign in a gap between two pins: a horseshoe of tube with an arrow pointing down through it.

uniform vec3 colour : source_color = vec3(1.0, 0.4, 0.7);
uniform float on = 0.0;
// A coin has just gone through it.
uniform float flash = 0.0;

float line(vec2 at, vec2 a, vec2 b) {
	vec2 along = b - a;
	return length(at - a - along * clamp(dot(at - a, along) / dot(along, along), 0.0, 1.0));
}

void fragment() {
	vec2 at = (UV - 0.5) * vec2(1.5, -1.2);
	// The horseshoe, open at the bottom.
	vec2 bend = at - vec2(0.0, 0.08);
	float tube = bend.y > 0.0 ? abs(length(bend) - 0.42) : min(line(at, vec2(-0.42, 0.08), vec2(-0.42, -0.34)), line(at, vec2(0.42, 0.08), vec2(0.42, -0.34)));
	// Two chevrons, falling.
	float drop = on > 0.0 ? fract(TIME * 0.9) * 0.16 : 0.0;
	for (int i = 0; i < 2; i++) {
		float y = 0.14 - float(i) * 0.22 - drop;
		tube = min(tube, min(line(at, vec2(-0.17, y + 0.13), vec2(0.0, y)), line(at, vec2(0.17, y + 0.13), vec2(0.0, y))));
	}
	float glass = 1.0 - smoothstep(0.028, 0.045, tube);
	float core = 1.0 - smoothstep(0.0, 0.03, tube);
	float bright = max(on, flash * 1.6);
	float halo = exp(-tube * 9.0) * 0.75 * bright;
	vec3 lit = mix(colour, vec3(1.0), core * 0.75) * (1.0 + flash);
	// Unlit, it's a dull tube you can just make out.
	ALBEDO = mix(vec3(0.30, 0.26, 0.42), lit, clamp(bright, 0.0, 1.0));
	ALPHA = clamp(max(glass * mix(0.45, 1.0, clamp(bright, 0.0, 1.0)), halo), 0.0, 1.0) * smoothstep(0.75, 0.55, abs(at.x)) * smoothstep(0.6, 0.5, abs(at.y));
}
