shader_type spatial;
render_mode unshaded, depth_draw_never, shadows_disabled;

// A soft puff of dust, always facing you.

uniform vec4 tint = vec4(1.0);
uniform float left = 1.0;
uniform float turn = 0.0;

void vertex() {
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * length(MODEL_MATRIX[0]), INV_VIEW_MATRIX[1] * length(MODEL_MATRIX[1]), INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	vec2 at = UV * 2.0 - 1.0;
	float round_ = atan(at.y, at.x) + turn;
	float edge = 0.74 + 0.10 * sin(round_ * 3.0) + 0.07 * sin(round_ * 5.0 + 1.0);
	float full = 1.0 - smoothstep(edge * 0.2, edge, length(at));
	ALBEDO = tint.rgb * (0.82 - at.y * 0.14);
	ALPHA = full * full * left * 0.5;
}
