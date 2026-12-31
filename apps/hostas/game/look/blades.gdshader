shader_type spatial;
render_mode cull_disabled, specular_disabled;
// Clumps of grass. The tips move a bit.

void vertex() {
	VERTEX.x += sin(TIME * 1.4 + VERTEX.x * 3.0 + VERTEX.z * 2.0) * 0.035 * smoothstep(0.03, 0.3, VERTEX.y);
}

void fragment() {
	ALBEDO = COLOR.rgb * mix(0.3, 1.0, COLOR.a);
	AO = COLOR.a;
	ROUGHNESS = 0.9;
	// Lit from above whichever side you're looking at.
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
}
