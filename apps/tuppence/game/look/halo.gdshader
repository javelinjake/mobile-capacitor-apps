shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, ambient_light_disabled;
// The glow round a bulb, always facing the player.

varying flat float lit;

void vertex() {
	lit = INSTANCE_CUSTOM.r;
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0], INV_VIEW_MATRIX[1], INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	float apart = length(UV - 0.5) * 2.0;
	float glow = pow(clamp(1.0 - apart, 0.0, 1.0), 2.6);
	ALBEDO = vec3(1.0, 0.52, 0.16) * glow * lit * lit * 0.42;
}
