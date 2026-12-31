// How everything that isn't earth is drawn: painted clay, knitted wool, wood and tin, with no pictures on any of it.
// The colours, the dark corners and what each surface is made of come with the shape (see art/kit.py).

#include "res://look/clay.gdshaderinc"

uniform vec3 lamp = vec3(0.0, 1000.0, 0.0);
uniform float lamp_reach = 4.0;
uniform float daylight = 1.0;
uniform vec4 tint : source_color = vec4(1.0);
uniform float contact = 0.0; // 1 for something half in the wall
uniform float bright = 1.0;
uniform float flash = 0.0;

varying vec3 spot;
varying vec3 out_way;

void fragment() {
	vec3 way = normalize(out_way);
	vec3 paint = calm(COLOR.rgb * tint.rgb, 0.12);
	float gloss = COLOR.a;
	float open = UV2.x;
	int kind = int(UV2.y + 0.5);
	vec3 to_eye = normalize(CAMERA_POSITION_WORLD - spot);

	if (kind == 1) {
		// Rows of little Vs, fading out when they're too small to see.
		vec2 at = UV * vec2(40.0, 34.0);
		float across = fract(at.x) - 0.5;
		float row = fract(at.y - abs(across) * 1.3) * 2.0 - 1.0;
		float stitch = sqrt(max(1.0 - row * row, 0.0)) * (1.0 - pow(abs(across) * 2.0, 5.0) * 0.7);
		float seen = 1.0 - smoothstep(0.3, 0.9, max(fwidth(at.x), fwidth(at.y)));
		paint *= mix(0.94, 0.72 + 0.34 * stitch, seen);
	} else if (kind == 2) {
		float grain = sin(UV.x * 90.0 + sin(UV.y * 9.0) * 2.0) * 0.5 + sin(UV.x * 210.0 + sin(UV.y * 5.0 + 1.0) * 3.0) * 0.5;
		paint *= 1.0 + 0.09 * grain * (1.0 - smoothstep(0.2, 0.9, fwidth(UV.x * 90.0)));
	}

	float fresnel = pow(1.0 - clamp(dot(way, to_eye), 0.0, 1.0), 3.0);
	vec3 sky = mix(vec3(0.70, 0.67, 0.76), vec3(0.90, 0.95, 1.05), daylight);
	float fill = 0.64 + 0.24 * way.y + 0.14 * way.z;
	vec3 light = sky * fill * 0.82;
	vec3 to_lamp = lamp - spot;
	float far = max(length(to_lamp), 0.001);
	float reach = 1.0 - smoothstep(lamp_reach * 0.15, lamp_reach * 1.5, far);
	vec3 glow = clay_light(way, to_lamp / far, vec3(1.0, 0.86, 0.62), paint, reach * 0.45);

	// A soft window of light on anything shiny, from up and to the left.
	vec3 mirror = reflect(-to_eye, way);
	float window = smoothstep(0.80 - gloss * 0.06, 0.97, dot(mirror, normalize(vec3(-0.45, 0.72, 0.62))));
	vec3 shine = vec3(1.0, 0.98, 0.94) * window * gloss * gloss * 0.55;
	if (kind == 3) {
		// Bright metal is mostly what it's reflecting: pale sky over dark ground.
		float bands = 0.5 + 0.5 * sin(mirror.y * 4.0 + mirror.x * 2.5 + 0.6);
		paint *= mix(0.42, 0.98, bands * bands * (3.0 - 2.0 * bands));
		shine += sky * fresnel * 0.4;
		glow *= 0.45;
	}
	float shut = mix(1.0, 0.35 + 0.65 * smoothstep(-0.12, 0.10, spot.z), contact);
	open *= shut;
	vec3 dimmed = gloom(far, lamp_reach, daylight);
	vec3 rim = sky * fresnel * (0.10 + 0.22 * gloss) * open * max(way.y * 0.5 + 0.7, 0.0);

	ALBEDO = paint * open * bright * dimmed;
	EMISSION = (paint * open * (light + glow) + shine * open + rim) * bright * dimmed;
	if (kind == 4) {
		ALBEDO = vec3(0.0);
		EMISSION = paint * 1.05;
	}
	EMISSION = mix(EMISSION, vec3(1.0, 0.96, 0.8), flash);
	NORMAL = normalize((VIEW_MATRIX * vec4(way, 0.0)).xyz);
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	AO = 0.0;
}

void light() {
	if (LIGHT_IS_DIRECTIONAL) {
		DIFFUSE_LIGHT += clay_light(NORMAL, LIGHT, LIGHT_COLOR / PI, ALBEDO, ATTENUATION);
	}
}
