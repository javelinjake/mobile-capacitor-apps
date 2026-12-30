shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled, cull_disabled, depth_draw_never;
// A flat picture with see-through edges.

uniform sampler2D picture : source_color, filter_linear_mipmap, repeat_disable;

void fragment() {
	vec4 seen = texture(picture, UV);
	ALBEDO = seen.rgb;
	ALPHA = seen.a;
}
