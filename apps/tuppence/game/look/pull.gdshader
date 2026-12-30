shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, ambient_light_disabled, cull_disabled;
// The magnet pulling: rings that close in on the lip.

uniform float age = 0.0;

void fragment() {
	vec2 from = (UV - vec2(0.5, 1.0)) * vec2(9.6, 3.6);
	float far = length(from);
	float rings = pow(0.5 + 0.5 * cos((far + age * 5.0) * 4.6), 6.0);
	float fade = smoothstep(3.6, 1.2, far) * smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.55, 1.0, age));
	ALBEDO = vec3(1.0, 0.24, 0.30) * rings * fade * 0.55;
}
