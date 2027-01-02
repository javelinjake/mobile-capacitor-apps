shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// Curtains.

uniform vec4 tone : source_color = vec4(0.7, 0.5, 0.5, 1.0);
uniform float lit = 0.0;

void vertex() {
	VERTEX.z += sin(VERTEX.x * 30.0) * 0.03;
}

void fragment() {
	float fold = 0.72 + 0.28 * sin(UV.x * 30.0 - 1.57 + sin(UV.y * 5.0) * 0.3);
	vec3 dark = tone.rgb * vec3(0.16, 0.20, 0.42);
	vec3 warm = tone.rgb * vec3(1.10, 0.92, 0.72);
	ALBEDO = mix(dark, warm, lit) * fold;
}
