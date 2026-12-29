shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, ambient_light_disabled;
// The glow round a bulb, always facing the player.

#include "lights.gdshaderinc"

varying flat float lit;

void vertex() {
	lit = brightness(CUSTOM0.w);
	vec2 out_from_middle = (VERTEX - CUSTOM0.xyz).xy;
	VERTEX = CUSTOM0.xyz + INV_VIEW_MATRIX[0].xyz * out_from_middle.x + INV_VIEW_MATRIX[1].xyz * out_from_middle.y;
}

void fragment() {
	float apart = length(UV - 0.5) * 2.0;
	float glow = pow(clamp(1.0 - apart, 0.0, 1.0), 2.6);
	ALBEDO = vec3(1.0, 0.52, 0.16) * glow * lit * lit * 0.42;
}
