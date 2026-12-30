shader_type spatial;
render_mode unshaded, depth_draw_never, shadows_disabled, ambient_light_disabled, cull_disabled, blend_premul_alpha;
// One puff of smoke, spark or feather: a soft round spot that always faces the player.

uniform vec4 colour : source_color = vec4(1.0);
// 1 adds light, like a spark. 0 covers what's behind it, like smoke.
uniform float glows = 0.0;
// 0 is a soft puff, 1 has a hard edge.
uniform float hard = 0.0;

void vertex() {
	float wide = length(MODEL_MATRIX[0].xyz);
	vec3 middle = MODEL_MATRIX[3].xyz;
	vec3 spot = middle + (INV_VIEW_MATRIX[0].xyz * VERTEX.x + INV_VIEW_MATRIX[1].xyz * VERTEX.y) * wide;
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(spot, 1.0);
}

void fragment() {
	float apart = length(UV - 0.5) * 2.0;
	float there = mix(pow(clamp(1.0 - apart, 0.0, 1.0), 1.4), 1.0 - smoothstep(0.86, 1.0, apart), hard) * colour.a;
	ALBEDO = colour.rgb * there;
	ALPHA = there * (1.0 - glows);
}
