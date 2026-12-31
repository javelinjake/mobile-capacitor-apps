shader_type canvas_item;
// Bands of earth, one after another, down the screen. 0 is out of the way above, 1 covers it, 2 is gone below.

uniform float much = 0.0;
uniform vec2 size = vec2(390.0, 844.0);

float edge(float x, float n) {
	return 0.022 * sin(x * 9.0 + n * 2.1) + 0.012 * sin(x * 23.0 + n * 4.7);
}

void fragment() {
	vec2 at = UV;
	float x = at.x * size.x / 390.0;
	vec3 bands[5] = { vec3(0.545, 0.749, 0.302), vec3(0.361, 0.251, 0.180), vec3(0.659, 0.427, 0.267), vec3(0.831, 0.647, 0.400), vec3(0.361, 0.251, 0.180) };
	vec4 paint = vec4(0.0);
	for (int n = 0; n < 5; n++) {
		float late = float(n) * 0.07;
		float down = clamp((much - late) / 0.72, 0.0, 1.0) * 1.12 - 0.05;
		float gone = clamp((much - 1.0 - late) / 0.72, 0.0, 1.0) * 1.12 - 0.05;
		float y = at.y + edge(x, float(n));
		if (y < down && y > gone) {
			float lip = smoothstep(0.0, 0.02, down - y);
			float stones = step(0.93, fract(sin(dot(floor(at * size / 9.0), vec2(12.9, 78.2))) * 43758.5));
			paint = vec4(bands[n] * (0.82 + 0.18 * lip) * (1.0 + 0.12 * stones), 1.0);
		}
	}
	COLOR = paint;
}
