shader_type spatial;
render_mode blend_mix, cull_disabled, specular_schlick_ggx, shadows_disabled;
// Next door's greenhouse. `broken` is how many of the panes are out, from 0 to 1.

uniform float broken = 0.0;

void fragment() {
	if (fract(sin(dot(floor(COLOR.rgb * 400.0), vec3(12.9, 78.2, 37.7))) * 43758.5) < broken) {
		discard;
	}
	ALBEDO = COLOR.rgb;
	ALPHA = 0.34;
	ROUGHNESS = 0.08;
	SPECULAR = 0.9;
}
