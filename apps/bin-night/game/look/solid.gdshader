shader_type spatial;
render_mode specular_schlick_ggx;
// Anything that's just painted. Its colours, and how much light gets into the corners, are in the shape.

uniform float rough = 0.7;
uniform float gloss = 0.35;
uniform vec4 tint : source_color = vec4(1.0);
uniform float glow = 0.0;
// How much of the night's between you and it.
uniform float haze = 0.0;
uniform vec4 haze_tone : source_color = vec4(0.16, 0.22, 0.45, 1.0);

void fragment() {
	vec3 colour = COLOR.rgb * tint.rgb;
	ALBEDO = colour * mix(0.35, 1.0, COLOR.a) * (1.0 - haze) * (1.0 - min(glow, 1.0) * 0.9);
	AO = COLOR.a;
	ROUGHNESS = rough;
	SPECULAR = gloss * (1.0 - haze);
	EMISSION = colour * glow + haze_tone.rgb * haze;
}
