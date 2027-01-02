shader_type spatial;
render_mode specular_schlick_ggx, shadows_disabled, depth_draw_always;
// A pond. The moon's in it, and it knows when he's been.

// Where something's gone in, and how long ago. Anything over two seconds has settled.
uniform vec3 ripple[4];
uniform vec4 deep : source_color = vec4(0.05, 0.13, 0.20, 1.0);
uniform float rain = 0.0;

varying vec3 at;

float ring(vec2 p, vec3 r) {
	float d = length(p - r.xy);
	float k = d - r.z * 1.1;
	return sin(k * 26.0) * exp(-k * k * 22.0) * clamp(1.0 - r.z * 0.5, 0.0, 1.0) * step(0.001, r.z);
}

float drop(vec2 p, float t) {
	vec2 cell = floor(p * 3.0);
	float luck = fract(sin(dot(cell, vec2(41.3, 289.1))) * 43758.5);
	vec2 c = (cell + 0.25 + 0.5 * vec2(luck, fract(luck * 17.0))) / 3.0;
	float when = fract(t * (0.9 + luck * 0.5) + luck);
	float k = length(p - c) - when * 0.20;
	return sin(k * 90.0) * exp(-k * k * 900.0) * (1.0 - when);
}

void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = at.xz;
	float h = ring(p, ripple[0]) + ring(p, ripple[1]) + ring(p, ripple[2]) + ring(p, ripple[3]);
	if (rain > 0.0) {
		h += drop(p, TIME) * rain + drop(p * 1.3 + 7.7, TIME * 1.1) * rain;
	}
	vec2 w = vec2(sin(p.x * 3.1 + TIME * 0.9) + 0.6 * sin(p.x * 5.3 + p.y * 7.0 - TIME * 1.3), cos(p.y * 6.1 + TIME * 0.7) + 0.6 * sin(p.y * 9.0 + p.x * 2.0 + TIME));
	vec3 n = normalize(NORMAL + (VIEW_MATRIX * vec4(w.x * 0.030 + h * 0.35, 0.0, w.y * 0.045 + h * 0.25, 0.0)).xyz);
	NORMAL = n;
	// What's upside down in it: sky, getting darker towards you.
	float far = smoothstep(1.5, -3.0, at.z);
	float band = smoothstep(0.35, 1.0, sin(p.y * 15.0 + w.x * 1.4 + h * 3.0) * 0.5 + 0.5);
	ALBEDO = deep.rgb;
	ROUGHNESS = 0.06;
	SPECULAR = 0.8;
	EMISSION = mix(vec3(0.03, 0.07, 0.15), vec3(0.15, 0.24, 0.48), far) * (0.75 + 0.35 * band) + vec3(0.5, 0.6, 0.85) * max(h, 0.0) * 0.5;
	ALPHA = mix(0.86, 0.97, far);
}
