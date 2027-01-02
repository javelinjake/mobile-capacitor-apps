shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled;
// How loud that was, going outwards.

uniform vec4 tone : source_color = vec4(0.79, 0.82, 1.0, 1.0);
uniform float age = 1.0;

void fragment() {
	float d = length(UV - 0.5) * 2.0;
	float at = 0.25 + 0.75 * (1.0 - pow(1.0 - age, 2.5));
	float thick = mix(0.12, 0.02, age);
	float ring = smoothstep(thick, 0.0, abs(d - at * 0.95)) + 0.45 * smoothstep(thick, 0.0, abs(d - at * 0.68));
	ALBEDO = tone.rgb * ring * (1.0 - age) * 0.9 * step(d, 1.0);
}
