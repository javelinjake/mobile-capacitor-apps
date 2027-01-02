shader_type spatial;
render_mode cull_disabled, specular_disabled;
// Washing. It hangs from the top, so the bottom moves the most.

uniform float glow = 0.05;

void vertex() {
	vec3 where = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float t = TIME * 1.1 + where.x * 1.3;
	float k = UV2.x * UV2.x;
	VERTEX.z += (sin(t) * 0.11 + sin(t * 2.3 + where.y * 2.0) * 0.04) * k;
	VERTEX.x += sin(t * 0.8) * 0.025 * k;
	NORMAL = normalize(NORMAL + vec3(0.0, -0.25 * sin(t) * k, 0.0));
}

void fragment() {
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
	ALBEDO = COLOR.rgb * mix(0.55, 1.0, COLOR.a);
	AO = COLOR.a;
	ROUGHNESS = 0.95;
	EMISSION = COLOR.rgb * glow;
}
