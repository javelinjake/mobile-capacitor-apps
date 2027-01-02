shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled;
// Rain, on a card in front of the camera.

uniform float fast = 1.0;
uniform float across = 22.0;
uniform float much = 0.35;

float luck(float p) {
	return fract(sin(p * 127.1) * 43758.5453);
}

void fragment() {
	vec2 p = UV;
	p.x += p.y * 0.07;
	float lane = floor(p.x * across);
	float l = luck(lane);
	float y = fract(p.y * (1.3 + l) - TIME * fast * (1.5 + l) + l * 9.0);
	y = 1.0 - y;
	float x = abs(fract(p.x * across) - 0.3 - 0.4 * luck(lane + 5.0));
	float streak = smoothstep(0.05, 0.0, x) * smoothstep(0.80, 0.97, 1.0 - y) * smoothstep(1.0, 0.985, 1.0 - y);
	ALBEDO = vec3(0.60, 0.70, 0.95) * streak * much;
}
