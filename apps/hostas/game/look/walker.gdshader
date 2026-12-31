shader_type spatial;
render_mode specular_schlick_ggx;
// The hedgehog, the frog, the ducks and the toy cars. UV2 is which leg a point's on, from 0 to 1 round a
// stride, and how far that leg swings. Nothing for the rest of them.

uniform float stride = 0.0;
uniform float rough = 0.75;
uniform float gloss = 0.3;
uniform float dark = 0.0;
// The hedgehog fluffs up when he's eating.
uniform float fluff = 0.0;

void vertex() {
	float a = (stride + UV2.x) * 6.283;
	VERTEX.z += sin(a) * UV2.y;
	VERTEX.y += max(0.0, cos(a)) * UV2.y * 0.6;
	VERTEX += NORMAL * fluff * 0.012 * step(UV2.y, 0.001) * smoothstep(0.12, 0.3, VERTEX.y);
}

void fragment() {
	ALBEDO = COLOR.rgb * mix(0.35, 1.0, COLOR.a);
	AO = COLOR.a;
	ROUGHNESS = rough;
	SPECULAR = gloss;
	float rim = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 1.6);
	EMISSION = dark * COLOR.a * (vec3(0.13, 0.19, 0.28) * rim + COLOR.rgb * vec3(0.30, 0.36, 0.50));
}
