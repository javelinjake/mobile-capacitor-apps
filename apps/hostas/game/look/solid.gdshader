shader_type spatial;
render_mode specular_schlick_ggx;
// Anything that's just painted. Its colours, and how much light gets into the corners, are in the shape.

uniform float rough = 0.7;
uniform float gloss = 0.35;
uniform vec4 tint : source_color = vec4(1.0);
uniform float glow = 0.0;

void fragment() {
	vec3 colour = COLOR.rgb * tint.rgb;
	ALBEDO = colour * mix(0.35, 1.0, COLOR.a);
	AO = COLOR.a;
	ROUGHNESS = rough;
	SPECULAR = gloss;
	EMISSION = colour * glow;
}
