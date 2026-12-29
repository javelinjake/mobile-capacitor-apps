shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled, cull_disabled;
// Seen from straight above: how high each spot is, for the soft shade between coins.

varying float high;

void vertex() {
	// A coin still falling casts no shade; it shrinks to nothing here until it lands.
	VERTEX *= 1.0 - step(0.5, INSTANCE_CUSTOM.z);
	high = (MODEL_MATRIX * vec4(VERTEX, 1.0)).y / 4.0;
}

void fragment() {
	ALBEDO = vec3(clamp(high, 0.0, 1.0));
}
