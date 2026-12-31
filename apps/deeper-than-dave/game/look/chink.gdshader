shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled;
// Light getting out through the cracks, where there's a room the other side of the wall.

uniform vec2 wide = vec2(2.0);
uniform vec4 colour : source_color = vec4(1.0, 0.87, 0.54, 1.0);

vec2 scatter(vec2 at) {
	return fract(sin(vec2(dot(at, vec2(127.1, 311.7)), dot(at, vec2(269.5, 183.3)))) * 43758.5453);
}

void fragment() {
	vec2 at = (UV - 0.5) * wide;
	vec2 far = abs(at) - wide * 0.5 + 0.45;
	float inside = 1.0 - smoothstep(-0.55, 0.45, max(far.x, far.y));
	vec2 grid = at * 1.7;
	vec2 cell = floor(grid);
	float near = 9.0;
	float next = 9.0;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 one = cell + vec2(float(x), float(y));
			float gap = length(one + 0.15 + 0.7 * scatter(one) - grid);
			if (gap < near) {
				next = near;
				near = gap;
			} else if (gap < next) {
				next = gap;
			}
		}
	}
	float crack = next - near;
	float line = 1.0 - smoothstep(0.012, 0.05, crack);
	float spill = 1.0 - smoothstep(0.0, 0.42, crack);
	float breathe = 0.78 + 0.22 * sin(TIME * 1.7 + at.x * 0.8);
	ALBEDO = colour.rgb * (line * 0.75 + spill * spill * 0.28) * inside * breathe;
}
