shader_type spatial;
render_mode specular_schlick_ggx, shadows_disabled, depth_draw_never;
// Rain that's got nowhere to go. It's a flat card, and this says where the edge is.

uniform vec2 size = vec2(3.0, 2.0);
uniform vec3 ripple[4];
uniform float rain = 1.0;

varying vec3 at;

float luck(vec2 p) {
	return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5);
}

float ring(vec2 p, vec3 r) {
	float k = length(p - r.xy) - r.z * 1.1;
	return sin(k * 26.0) * exp(-k * k * 22.0) * clamp(1.0 - r.z * 0.5, 0.0, 1.0) * step(0.001, r.z);
}

float drop(vec2 p, float t) {
	vec2 cell = floor(p * 3.4);
	float l = luck(cell);
	vec2 c = (cell + 0.25 + 0.5 * vec2(l, fract(l * 17.0))) / 3.4;
	float when = fract(t * (0.9 + l * 0.5) + l);
	float k = length(p - c) - when * 0.17;
	return sin(k * 90.0) * exp(-k * k * 900.0) * (1.0 - when);
}

void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = (UV - 0.5) * 2.0;
	float wobble = 0.10 * sin(at.x * 2.7 + 1.0) + 0.08 * sin(at.z * 5.0 + at.x * 1.3) + 0.05 * sin(at.x * 7.0);
	float away = pow(pow(abs(p.x), 4.0) + pow(abs(p.y), 2.6), 0.28) + wobble;
	float inside = smoothstep(0.98, 0.90, away);
	vec2 q = at.xz;
	float h = ring(q, ripple[0]) + ring(q, ripple[1]) + ring(q, ripple[2]) + ring(q, ripple[3]) + (drop(q, TIME) + drop(q * 1.3 + 7.7, TIME * 1.1)) * rain;
	NORMAL = normalize(NORMAL + (VIEW_MATRIX * vec4(h * 0.35, 0.0, h * 0.25, 0.0)).xyz);
	ALBEDO = vec3(0.05, 0.08, 0.16);
	ROUGHNESS = 0.05;
	SPECULAR = 0.8;
	float far = smoothstep(1.5, -1.5, at.z);
	EMISSION = mix(vec3(0.06, 0.09, 0.20), vec3(0.20, 0.27, 0.50), far) + vec3(0.5, 0.6, 0.85) * max(h, 0.0) * 0.5;
	ALPHA = inside * 0.88;
}
