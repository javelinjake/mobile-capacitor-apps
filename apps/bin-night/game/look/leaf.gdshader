shader_type spatial;
render_mode cull_disabled, specular_schlick_ggx;
// Leaves, grass, string and paper: thin things you can see both sides of. They move about a bit in the wind,
// and more the higher up they are.

uniform float sway = 0.0;
uniform float glow = 0.0;
uniform float haze = 0.0;
uniform vec4 haze_tone : source_color = vec4(0.16, 0.22, 0.45, 1.0);
// Where he is, so the grass can get out of his way.
uniform vec3 fox = vec3(0.0, -100.0, 0.0);
uniform float parts = 0.0;

void vertex() {
	vec3 where = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float t = TIME * 1.3 + where.x * 0.7;
	float high = max(VERTEX.y, 0.0);
	VERTEX.x += (sin(t) + 0.5 * sin(t * 2.7 + where.z * 3.0 + where.y * 5.0)) * sway * high;
	VERTEX.z += 0.4 * sin(t * 1.9 + where.y * 4.0) * sway * high;
	if (parts > 0.0) {
		vec2 away = where.xz - fox.xz;
		float near = exp(-dot(away, away) * 5.0) * smoothstep(0.5, 0.0, fox.y);
		VERTEX.x += sign(away.x) * near * high * 1.1;
		VERTEX.y *= 1.0 - near * 0.45;
	}
}

void fragment() {
	// The light comes through them, so the back's as bright as the front.
	NORMAL = FRONT_FACING ? NORMAL : normalize(mix(-NORMAL, NORMAL, 0.6));
	ALBEDO = COLOR.rgb * mix(0.35, 1.0, COLOR.a) * (1.0 - haze);
	AO = COLOR.a;
	ROUGHNESS = 0.62;
	SPECULAR = 0.3 * (1.0 - haze);
	EMISSION = COLOR.rgb * glow + haze_tone.rgb * haze;
}
