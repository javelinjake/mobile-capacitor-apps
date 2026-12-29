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
		// A wave out of a picture book: a scalloped white crest, a dark body with light running up it, and
		// froth at its feet. `down` is how far down the front of it you are.
		float down = smoothstep(0.76, 1.0, UV.y);
		float crest = 0.20 + 0.16 * abs(sin(place.x * 2.3 + TIME * 1.3)) + 0.07 * abs(sin(place.x * 5.7 - TIME * 2.1));
		float feet = 0.90 - 0.10 * abs(sin(place.x * 3.1 - TIME * 2.6));
		foam = (1.0 - smoothstep(crest - 0.03, crest + 0.03, down)) * smoothstep(0.60, 0.74, UV.y) + smoothstep(feet - 0.03, feet + 0.03, down);
		float streak = smoothstep(0.72, 0.95, sin(place.x * 6.5 + sin(place.x * 2.2) * 1.5 + down * 2.5 + TIME * 1.5));
		water = mix(light, deep, smoothstep(0.1, 0.95, down)) + vec3(0.10, 0.20, 0.18) * streak * (1.0 - down * 0.6);
		// Thin and glassy at the back, thick where it rears up.
		there = mix(0.05, 0.93, smoothstep(0.25, 0.72, UV.y)) * (1.0 - smoothstep(0.985, 1.0, UV.y));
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
