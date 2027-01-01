shader_type canvas_item;
// The whole hole from the side, drawn from two small maps: what colour the ground is at each depth, and where it's
// been dug.

uniform sampler2D strata : filter_nearest, repeat_disable;
uniform sampler2DArray earth : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D dug : filter_linear, repeat_disable;
uniform vec2 size = vec2(390.0, 720.0);
uniform float deep = 60.0; // metres from top to bottom
uniform float wide = 24.0; // metres across
uniform vec2 yours = vec2(0.36, 5.6); // where the middle of your hole is across the picture, and half its map in metres
uniform float his = 0.76;
uniform float daves = 50.0;
uniform float drawn = 1.0; // how much of the map is there yet

float hash(vec2 at) {
	return fract(sin(dot(at, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 at) {
	vec2 cell = floor(at);
	vec2 in_ = fract(at);
	in_ = in_ * in_ * (3.0 - 2.0 * in_);
	return mix(mix(hash(cell), hash(cell + vec2(1, 0)), in_.x), mix(hash(cell + vec2(0, 1)), hash(cell + vec2(1, 1)), in_.x), in_.y);
}

// Above nought is dug.
float hole(vec2 at) {
	float x = (at.x - yours.x) * wide / (yours.y * 2.0) + 0.5;
	float here = x > 0.0 && x < 1.0 && at.y < drawn ? texture(dug, vec2(x, at.y)).r * 2.0 - 1.0 : -1.0;
	float y = at.y * deep;
	float mid = (at.x - his) * wide + 0.25 * sin(y * 0.31) + 0.18 * sin(y * 0.83 + 1.0);
	float half_ = 0.82 + 0.10 * sin(y * 1.7) + 0.35 * exp(-pow((y - daves + 0.6) / 0.9, 2.0));
	float end = min(1.0, (daves - y) * 1.6);
	float there = min((half_ - abs(mid)) * 1.3, end) * step(0.0, y);
	return max(here, there);
}

void fragment() {
	vec2 at = UV;
	float y = at.y * deep;
	float wave = 0.010 * sin(at.x * 11.0 + y * 0.6) + 0.006 * sin(at.x * 23.0 + y * 1.3);
	vec4 here = texture(strata, vec2(0.5, at.y + wave * min(1.0, y / 3.0) * 0.6));
	// Close to, the ground's its real size. For a deep hole it's drawn bigger than it is, or it'd be a blur.
	float tile = max(4.0, deep * 0.22);
	vec2 on = vec2(at.x * size.x / size.y * deep, y) / tile;
	float kind = floor(here.a * 255.0 + 0.5);
	vec3 paint = texture(earth, vec3(on, kind)).rgb * here.rgb * 2.0;
	vec2 dot_ = 1.4 / size;
	float in_ = hole(at);
	float left = hole(at - vec2(dot_.x * 5.0, dot_.y * 3.0));
	float edge = fwidth(in_) + 0.02;
	float open = smoothstep(-edge, edge, in_);
	// Lit from one side, dark enough to see from the other end of a kilometre.
	float lit = smoothstep(0.75, -0.1, left);
	vec3 inside = mix(paint * 0.30, vec3(0.10, 0.06, 0.04), 0.35) * (0.80 + 0.9 * lit);
	float ring = smoothstep(-0.7, -0.05, in_) * (1.0 - open);
	paint = mix(paint, vec3(0.10, 0.06, 0.04), ring * ring * 0.65);
	paint = mix(paint, inside, open);
	COLOR = vec4(paint, 1.0);
}
