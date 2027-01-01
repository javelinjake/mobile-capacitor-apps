shader_type spatial;
render_mode unshaded, depth_draw_never, shadows_disabled;
// A puff of dust, always facing you: five soft balls, paler on top, that come apart as it goes.

uniform vec4 tint = vec4(1.0);
uniform float left = 1.0;
uniform float turn = 0.0;

void vertex() {
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * length(MODEL_MATRIX[0]), INV_VIEW_MATRIX[1] * length(MODEL_MATRIX[1]), INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}

void fragment() {
	vec2 at = UV * 2.0 - 1.0;
	float full = 0.0;
	float light = 0.0;
	for (int n = 0; n < 5; n++) {
		float angle = turn + float(n) * 2.4;
		float far = n == 0 ? 0.0 : 0.30 + 0.14 * (1.0 - left);
		vec2 off = at - vec2(cos(angle), sin(angle)) * far;
		float size = 0.52 - 0.055 * float(n);
		float ball = 1.0 - smoothstep(size * 0.15, size, length(off));
		light += ball * (0.5 - off.y / size * 0.5);
		full += ball;
	}
	light /= max(full, 0.001);
	ALBEDO = tint.rgb * mix(0.66, 1.08, light);
	ALPHA = min(full, 1.0) * smoothstep(0.0, 0.7, left) * 0.52;
}
