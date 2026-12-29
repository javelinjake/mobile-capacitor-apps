shader_type canvas_item;
render_mode unshaded, blend_disabled;
// Blurs the heights twice over: a little in red, for the crease where two coins meet, and a lot in
// green, for the dark at the bottom of a pile.

uniform sampler2D heights : filter_linear, repeat_disable;

void fragment() {
	const vec2 wide = vec2(1.0 / 10.0, 1.0 / 9.6);
	float little = texture(heights, UV).r * 0.2;
	float lots = little;
	for (int i = 0; i < 8; i++) {
		float turn = float(i) * 0.7853982;
		vec2 way = vec2(cos(turn), sin(turn)) * wide;
		little += texture(heights, UV + way * 0.16).r * 0.06 + texture(heights, UV + way * 0.30).r * 0.04;
		lots += texture(heights, UV + way * 0.55).r * 0.055 + texture(heights, UV + way * 1.05).r * 0.045;
	}
	COLOR = vec4(little, lots, 0.0, 1.0);
}
