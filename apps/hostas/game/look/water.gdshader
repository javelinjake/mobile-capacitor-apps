shader_type spatial;
render_mode specular_schlick_ggx, shadows_disabled;
// The washing-up bowl's.

uniform float dark = 0.0;

void fragment() {
	vec2 p = VERTEX.xy * 14.0;
	vec2 w = vec2(sin(p.x * 1.7 + TIME * 1.1) + sin(p.y * 2.3 - TIME * 0.8), cos(p.y * 1.9 + TIME * 0.9) + sin(p.x * 2.6 + TIME * 0.7));
	NORMAL = normalize(NORMAL + vec3(w * 0.05, 0.0));
	ALBEDO = mix(vec3(0.10, 0.20, 0.20), vec3(0.03, 0.07, 0.10), dark);
	ROUGHNESS = 0.05;
	SPECULAR = 0.9;
	EMISSION = mix(vec3(0.05, 0.08, 0.10), vec3(0.015, 0.03, 0.07), dark) * (1.0 + w.x * 0.25);
}
