shader_type spatial;
render_mode cull_back, specular_disabled;

#include "res://look/clay.gdshaderinc"
#include "res://ground/layers.gdshaderinc"

uniform sampler2DArray earth : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2DArray earth_shape : repeat_enable, filter_linear_mipmap;
// The lamp on his hat.
uniform vec3 lamp = vec3(0.0);
uniform float lamp_reach = 4.0;
uniform float daylight = 1.0; // how much of the sky gets down here
uniform float eyes = 0.0;

const float TILE = 4.0;
const vec3 LAMP = vec3(1.0, 0.84, 0.58);

varying vec3 spot;
varying vec3 out_way;
varying vec3 marks;

void vertex() {
	spot = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	out_way = NORMAL;
	marks = COLOR.rgb;
}

void fragment() {
	vec3 way = normalize(out_way);
	float above, below;
	int band = band_at(spot, above, below);
	float layer = float(band_kind[band]);
	// Each band starts its tile somewhere else, so stones don't line up.
	vec2 slide = vec2(band_top[band] * 0.37, band_top[band] * 0.13);
	float face = marks.z;
	float edge = marks.y;

	vec3 paint;
	vec2 flat_at = vec2(spot.x, -spot.y + metres_down) / TILE + slide;
	float shut = 1.0;
	if (face > 0.985) {
		paint = texture(earth, vec3(flat_at, layer)).rgb;
		vec3 lean = texture(earth_shape, vec3(flat_at, layer)).xyz;
		way = normalize(way + vec3(lean.xy * 2.0 - 1.0, 0.0) * 0.55);
	} else {
		// Where he's dug: the same ground from whichever side it's on, smoothed by the spade and with its marks in.
		vec3 side = pow(abs(way), vec3(4.0));
		side /= side.x + side.y + side.z;
		vec2 left_at = vec2(spot.z, -spot.y + metres_down) / TILE + slide;
		vec2 top_at = spot.xz / TILE + slide;
		float soft = 2.2 * (1.0 - face) * (1.0 - eyes * 0.6);
		paint = texture(earth, vec3(flat_at, layer), soft).rgb * side.z + texture(earth, vec3(left_at, layer), soft).rgb * side.x + texture(earth, vec3(top_at, layer), soft).rgb * side.y;
		vec3 dent = texture(earth_shape, vec3(flat_at * 1.25, 15.0)).xyz * side.z + texture(earth_shape, vec3(left_at * 1.25, 15.0)).xyz * side.x + texture(earth_shape, vec3(top_at * 1.25, 15.0)).xyz * side.y;
		vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), way) + vec3(0.0001, 0.0, 0.0));
		vec3 up = cross(way, across);
		way = normalize(way + (across * (dent.x * 2.0 - 1.0) + up * (dent.y * 2.0 - 1.0)) * 0.7 * (1.0 - face));
		paint = mix(paint, paint * paint * 1.15, 0.30 * (1.0 - face));
		if (eyes > 0.5) {
			// Close to, the same ground again but finer, so it doesn't go to a blur.
			vec3 fine = texture(earth, vec3(flat_at * 4.7, layer)).rgb * side.z + texture(earth, vec3(left_at * 4.7, layer)).rgb * side.x + texture(earth, vec3(top_at * 4.7, layer)).rgb * side.y;
			vec3 usual = textureLod(earth, vec3(flat_at, layer), 7.0).rgb;
			paint *= mix(vec3(1.0), clamp(fine / max(usual, vec3(0.04)), 0.45, 1.8), 0.75);
			vec3 small = texture(earth_shape, vec3(flat_at * 4.7, layer)).xyz * side.z + texture(earth_shape, vec3(left_at * 4.7, layer)).xyz * side.x + texture(earth_shape, vec3(top_at * 4.7, layer)).xyz * side.y;
			way = normalize(way + (across * (small.x * 2.0 - 1.0) + up * (small.y * 2.0 - 1.0)) * 0.9);
		}
		shut = mix(clamp(dent.z * 1.25, 0.0, 1.1), 1.0, 0.5 + face * 0.5);
	}
	paint *= band_tint[band];
	if (eyes > 0.5) {
		// The lawn, from on top of it.
		float blades = fract(sin(dot(floor(spot.xz * vec2(90.0, 34.0)), vec2(12.9898, 78.233))) * 43758.5453);
		float lawn = smoothstep(0.55, 0.8, out_way.y) * smoothstep(-0.17, -0.12, spot.y);
		paint = mix(paint, mix(vec3(0.36, 0.66, 0.17), vec3(0.62, 0.88, 0.31), blades), lawn);
	}

	// A thin dark line where two kinds meet, with a paler one under it.
	float join = min(above, below);
	paint *= mix(0.74, 1.0, smoothstep(0.0, 0.06, join));
	paint *= 1.0 + 0.10 * smoothstep(0.05, 0.09, above) * (1.0 - smoothstep(0.09, 0.30, above));

	// The freshly cut lip is paler. Just outside it the face goes dark and soft, so the hole stands out like a
	// room in a doll's house.
	float rim = face * (1.0 - smoothstep(0.03, 0.17, edge));
	float ring = face * smoothstep(0.08, 0.22, edge) * (1.0 - smoothstep(0.18, 0.98, edge));
	paint = mix(paint, paint * 1.12 + 0.10, rim);
	paint *= 1.0 - ring * ring * 0.62;

	// In the hole, corners are dark, and so is anything a long way in.
	float open = marks.x;
	open = mix(0.26, 0.94, open * open * (3.0 - 2.0 * open)) * shut;
	open *= 1.0 - 0.22 * smoothstep(0.2, 2.0, -0.1 - spot.z);
	open = mix(open, 1.0, face);

	// Everything stays readable however far down; the lamp and the sky do the rest.
	vec3 sky = mix(vec3(0.64, 0.60, 0.68), vec3(0.84, 0.90, 1.0), daylight);
	float fill = 0.66 + 0.18 * way.y + 0.16 * way.z;
	vec3 to_lamp = lamp - spot;
	float far = length(to_lamp);
	float reach = (1.0 - smoothstep(lamp_reach * 0.15, lamp_reach * 1.5, far)) * (1.0 - eyes * 0.3);
	vec3 light = sky * fill * mix(0.66, 0.74, face);
	vec3 glow = clay_light(way, to_lamp / far, LAMP, paint, reach * mix(0.66, 0.30, face) * (1.0 - 0.42 * dot(paint, vec3(0.33))));
	ALBEDO = paint * open;
	EMISSION = paint * open * (light + glow) * (1.0 + eyes * 0.35);
	NORMAL = normalize((VIEW_MATRIX * vec4(way, 0.0)).xyz);
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	AO = 0.0;
}

void light() {
	// The one lamp that throws shadows. Everything else is worked out above.
	if (LIGHT_IS_DIRECTIONAL) {
		DIFFUSE_LIGHT += clay_light(NORMAL, LIGHT, LIGHT_COLOR / PI, ALBEDO, ATTENUATION);
	}
}
