shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled, blend_add, depth_draw_never, cull_disabled;
// A soft round glow behind something.

uniform vec3 colour : source_color = vec3(1.0);
uniform float strong = 0.55;

void fragment() {
	float near = max(1.0 - length(UV - 0.5) * 2.0, 0.0);
	ALBEDO = colour * strong * near * near;
}
