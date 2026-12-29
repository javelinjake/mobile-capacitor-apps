shader_type spatial;
render_mode unshaded, depth_draw_never, shadows_disabled, ambient_light_disabled, cull_disabled;
// Sea water. `shape` says which: 0 is the top of a flood, 1 is a wave rolling down the machine, and
// 2 is water going over the front.

uniform int shape = 0;
uniform float fade = 1.0;
uniform vec3 deep : source_color = vec3(0.05, 0.42, 0.56);
uniform vec3 light : source_color = vec3(0.22, 0.76, 0.80);

varying vec3 place;
varying float lift;

float ripples(vec2 at) {
	return sin(at.x * 2.1 + TIME * 3.1 + sin(at.y * 1.7)) * 0.5 + sin(at.y * 3.3 - TIME * 2.3 + sin(at.x * 2.6)) * 0.5;
}

void vertex() {
	lift = 0.0;
	if (shape == 1) {
		// UV.y runs from the back of the wave to the front. It rears up and curls over.
		float t = UV.y;
		lift = pow(smoothstep(0.0, 0.72, t), 2.0) * (1.0 - smoothstep(0.82, 1.0, t));
		float ragged = 0.12 * sin(VERTEX.x * 2.7 + TIME * 6.0) + 0.08 * sin(VERTEX.x * 5.9 - TIME * 8.0);
		VERTEX.y += lift * (1.75 + ragged);
		VERTEX.z += lift * lift * 0.75;
	} else if (shape == 0) {
		VERTEX.y += ripples(VERTEX.xz) * 0.09;
	}
	place = VERTEX;
}

void fragment() {
	float shimmer = ripples(place.xz * 1.8);
	vec3 water = mix(deep, light, clamp(0.15 + shimmer * 0.25 + lift * 0.55, 0.0, 1.0));
	float foam = 0.0;
	float there = 0.62;
	if (shape == 1) {
		float lace = 0.5 + 0.5 * sin(place.x * 9.0 + shimmer * 3.0 + TIME * 4.0);
		foam = smoothstep(0.93, 1.08, lift + lace * 0.16) + smoothstep(0.80, 0.97, UV.y + lace * 0.10) * 0.75 + smoothstep(0.93, 1.0, lace) * 0.25;
		// Thin and glassy at the back, thick where it rears up, and gone to froth at the very front.
		there = mix(0.10, 0.80, smoothstep(0.05, 0.6, UV.y)) * smoothstep(0.0, 0.2, UV.y) * (1.0 - smoothstep(0.93, 1.0, UV.y + lace * 0.05));
	} else if (shape == 0) {
		foam = smoothstep(0.90, 1.0, sin(place.x * 3.0 + shimmer * 2.0) * sin(place.z * 2.4 + TIME)) * 0.5;
		there = 0.66;
	} else {
		// Ropes of white water, none the same width, sliding down.
		float wander = sin(place.x * 1.9 + sin(place.x * 5.3) * 0.8 + TIME * 0.7);
		float ropes = sin(place.x * 9.0 + wander * 2.4) * 0.6 + sin(place.x * 21.0 - wander * 1.7) * 0.4;
		float fall = sin(UV.y * 9.0 - TIME * 11.0 + sin(place.x * 4.0) * 2.0) * 0.5 + 0.5;
		foam = smoothstep(0.15, 1.1, ropes + fall * 0.45) * 0.75 + smoothstep(0.12, 0.0, UV.y) * 0.9 + smoothstep(0.72, 1.0, UV.y + ropes * 0.08) * 0.8;
		there = 0.72;
	}
	ALBEDO = mix(water, vec3(0.96, 1.0, 0.99), clamp(foam, 0.0, 1.0));
	ALPHA = clamp(there + foam * 0.35, 0.0, 0.96) * fade;
}
