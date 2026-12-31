shader_type spatial;
render_mode cull_disabled, specular_schlick_ggx;
// One hosta. art/leaf.py says what's in the two pictures, and art/plants.py what's in COLOR.

uniform sampler2D shape : filter_linear_mipmap, repeat_disable;
uniform sampler2D holes : filter_linear_mipmap, repeat_disable;
// How much of the plant's been eaten, from 0 to 1.
uniform float eaten = 0.0;
// Whether something's eating it now.
uniform float nibble = 0.0;
uniform vec3 main : source_color = vec3(0.3, 0.55, 0.3);
uniform vec3 deep : source_color = vec3(0.15, 0.35, 0.2);
uniform vec3 edge : source_color = vec3(0.9, 0.9, 0.7);
// How far in the edge colour comes, from 0 to 1, and how streaky it is.
uniform float edge_width = 0.0;
uniform float streaks = 0.0;
// A blue hosta has a dusty bloom on it, so it's less shiny.
uniform float shine = 0.5;

varying vec3 leaf;

void vertex() {
	leaf = COLOR.rgb;
	float up = UV.x * UV.x;
	float sway = sin(TIME * 1.25 + COLOR.g * 6.283) * 0.012 + sin(TIME * 0.7 + COLOR.g * 11.0) * 0.010;
	VERTEX.y += sway * up + nibble * 0.010 * sin(TIME * 31.0 + COLOR.g * 40.0) * up;
	VERTEX.x += sway * up * 0.5;
}

float chance(float n) {
	return fract(sin(n * 127.1) * 43758.5453);
}

void fragment() {
	// The outside leaves go first, and every one's got something out of it before long.
	float gone = pow(clamp(eaten, 0.0, 1.0), mix(0.45, 2.1, leaf.r));
	float left = texture(holes, UV2).r - gone;
	if (left < 0.0 && UV.x > 0.005) {
		discard;
	}
	vec4 look = texture(shape, UV);
	float side = abs(UV.y * 2.0 - 1.0);
	float vein = floor(pow(side, 0.88) * 9.0 + 0.5) * sign(UV.y - 0.5);
	vec3 colour = mix(deep, main, clamp(0.30 + 0.62 * leaf.b + 0.22 * UV.x, 0.0, 1.0));
	float margin = smoothstep(edge_width + 0.03, edge_width - 0.03, look.a);
	float streak = step(chance(vein + floor(leaf.g * 97.0)), streaks);
	colour = mix(colour, edge * (0.90 + 0.2 * leaf.b), max(margin, streak));
	colour *= mix(0.62, 1.04, look.b);
	// Brown round the bites, and a pale rim where the skin's been rasped off.
	float bite = smoothstep(0.05, 0.0, left) * step(0.004, gone);
	colour = mix(colour, vec3(0.20, 0.11, 0.035), bite * 0.85);
	if (!FRONT_FACING) {
		colour = mix(colour, vec3(0.45, 0.58, 0.42), 0.35);
	}
	ALBEDO = colour * mix(0.35, 1.0, COLOR.a);
	AO = COLOR.a;
	NORMAL_MAP = vec3(look.rg, 1.0);
	NORMAL_MAP_DEPTH = 0.85;
	ROUGHNESS = mix(0.72, 0.36, shine);
	SPECULAR = 0.42 * mix(0.5, 1.0, shine);
	// Light comes through them.
	BACKLIGHT = colour * 0.22;
}
