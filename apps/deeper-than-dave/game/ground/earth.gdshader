shader_type spatial;
render_mode cull_disabled, specular_disabled;
// Cut earth, and the holes in it. `dug` says how far each spot is from the nearest dug edge. Where a dot of the
// screen lands on earth, that's the cut face. Where it lands on air, the shader looks on into the hole until it meets
// a wall, the floor or the back, so every edge is as sharp as the screen.

#include "res://look/clay.gdshaderinc"
#include "res://ground/layers.gdshaderinc"

uniform sampler2DArray earth : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2DArray earth_shape : repeat_enable, filter_linear_mipmap;
uniform sampler2D dug : repeat_disable, filter_linear_mipmap;
uniform float dug_top = 8.0;
// The rooms he's found near here: middle and half size.
uniform vec4 rooms[2];
// A room falling in: from where, how far it's got, and whether it is. And the room it's in.
uniform vec4 cave = vec4(0.0);
uniform vec4 cave_room = vec4(0.0);
// The lamp on his hat, how far it reaches, and which way he's looking.
uniform vec3 lamp = vec3(0.0);
uniform float lamp_reach = 4.0;
uniform vec2 lamp_way = vec2(1.0, 0.0);
uniform float daylight = 1.0; // how much of the sky gets down here
// The bit the next swing goes at: middle, size, and how cracked it is (under 0 for none).
uniform vec4 piece = vec4(0.0, 0.0, 0.0, -1.0);

// Where he's standing and where the bucket is, for their shadows.
uniform vec2 him_at = vec2(0.0, 1000.0);
uniform vec2 pail_at = vec2(0.0, 1000.0);

const float TILE = 4.0;
const float FACE = -0.1;
const float LAWN = -0.1;
const vec2 DUG = vec2(12.8, 16.0);
const vec3 LAMP = vec3(1.0, 0.84, 0.58);
const float BACK = 1.05; // how far in the back of a tunnel is
const float ROOM = 1.95;
const int LOOKS = 6;
// How far along and up the sun is for each metre towards you.
const vec2 SUN = vec2(-0.446, 0.920);

varying vec3 spot;

// How far inside the earth, in metres. Below nought is air.
float inside(vec2 at, float blur) {
	vec2 uv = vec2(at.x / DUG.x + 0.5, (dug_top - at.y) / DUG.y);
	float found = (textureLod(dug, uv, blur).r * 255.0 - 128.0) / 300.0;
	if (cave.w > 0.5) {
		// What hasn't fallen in yet.
		vec2 off = abs(at - cave_room.xy) - cave_room.zw;
		float left = length(at - cave.xy) - cave.z + 0.10 * sin(at.x * 7.0) + 0.08 * sin(at.y * 9.0 + at.x * 3.0);
		found = max(found, min(left, 0.05 - max(off.x, off.y)));
	}
	return found;
}

float roomy(vec2 at, float edge) {
	float found = 0.0;
	for (int n = 0; n < 2; n++) {
		vec2 off = abs(at - rooms[n].xy) - rooms[n].zw;
		found = max(found, 1.0 - smoothstep(-edge, edge, max(off.x, off.y)));
	}
	return found;
}

// How far back the hole goes here. It's scooped: shallow by the edges, deepest in the middle.
float scooped(vec2 at) {
	float open = smoothstep(0.10, -0.17, inside(at, 2.0) * 0.45 + inside(at, 3.0) * 0.55);
	return mix(0.34 + (BACK - 0.34) * open, ROOM, roomy(at, 0.02));
}

void vertex() {
	// One flat sheet, stopping at the lawn.
	spot = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	spot.y = min(spot.y, LAWN);
	VERTEX = (inverse(MODEL_MATRIX) * vec4(spot, 1.0)).xyz;
	NORMAL = vec3(0.0, 0.0, 1.0);
}

float pill(vec2 at, vec2 low, float tall, float wide) {
	return length(vec2(at.x - low.x, max(max(at.y - low.y - tall, low.y - at.y), 0.0))) - wide;
}

// His shadow and the bucket's, thrown on whatever's behind them. Softer the further it falls.
float shaded(vec3 at) {
	float fall = 0.12 - at.z;
	vec2 from = at.xy + SUN * fall;
	float him = min(pill(from, him_at + vec2(0.0, 0.20), 0.70, 0.22), length(from - him_at - vec2(0.0, 1.22)) - 0.24);
	float off = min(him, length(from - pail_at) - 0.17);
	float soft = 0.03 + 0.11 * fall;
	return mix(0.52, 1.0, smoothstep(-soft, soft, off));
}

vec2 scatter(vec2 at) {
	return fract(sin(vec2(dot(at, vec2(127.1, 311.7)), dot(at, vec2(269.5, 183.3)))) * 43758.5453);
}

// How near a crack is, on ground about to give.
float cracks(vec2 at) {
	vec2 grid = at * 8.5;
	vec2 cell = floor(grid);
	float near = 9.0;
	float next = 9.0;
	for (int y = -1; y <= 1; y++) {
		for (int x = -1; x <= 1; x++) {
			vec2 one = cell + vec2(float(x), float(y));
			float gap = length(one + 0.1 + 0.8 * scatter(one) - grid);
			if (gap < near) {
				next = near;
				near = gap;
			} else if (gap < next) {
				next = gap;
			}
		}
	}
	return next - near;
}

void fragment() {
	// Where this dot of the screen meets the cut face, and which way it's looking.
	vec3 eye = CAMERA_POSITION_WORLD;
	vec3 look = (spot - eye) / (eye.z - spot.z);
	vec3 at = spot;
	float dot_size = max(fwidth(at.x), fwidth(at.y)) * 0.75;

	float above, below;
	int band = band_at(at, above, below);
	float layer = float(band_kind[band]);
	// Each band starts its tile somewhere else, so stones don't line up.
	vec2 slide = vec2(band_top[band] * 0.37, band_top[band] * 0.13);
	vec2 flat_at = vec2(at.x, metres_down - at.y) / TILE + slide;
	vec2 across_x = dFdx(flat_at);
	vec2 across_y = dFdy(flat_at);
	vec3 grit = texture(earth_shape, vec3(flat_at * 1.9, 15.0)).xyz;

	// The edge follows the lumps in the ground a little, so it looks cut and not drawn.
	float edge = inside(at.xy, 0.0) + (grit.x + grit.y - 1.0) * 0.022;
	float face = smoothstep(-dot_size, dot_size, edge);

	vec3 paint = vec3(0.0);
	vec3 way = vec3(0.0, 0.0, 1.0);
	float open = 1.0;
	vec3 where = at;

	vec2 lean_x = vec2(inside(at.xy + vec2(0.05, 0.0), 0.5), inside(at.xy - vec2(0.05, 0.0), 0.5));
	vec2 lean_y = vec2(inside(at.xy + vec2(0.0, 0.05), 0.5), inside(at.xy - vec2(0.0, 0.05), 0.5));
	vec2 to_air = -normalize(vec2(lean_x.x - lean_x.y, lean_y.x - lean_y.y) + vec2(0.00001));

	if (face > 0.001) {
		paint = texture(earth, vec3(flat_at, layer)).rgb;
		vec3 lean = texture(earth_shape, vec3(flat_at, layer)).xyz;
		way = normalize(vec3((lean.xy * 2.0 - 1.0) * 0.55, 1.0));
		// The very edge is chamfered, and catches the light on its top left.
		float lip = 1.0 - smoothstep(0.0, 0.035, edge);
		way = normalize(way + vec3(to_air * lip * 0.9, 0.0));
		paint = mix(paint, paint * 1.10 + 0.07, 1.0 - smoothstep(0.02, 0.08, edge));
		// Just outside it the face goes a bit dark and soft, so the hole stands out like a room in a doll's house.
		float ring = smoothstep(0.03, 0.10, edge) * (1.0 - smoothstep(0.08, 0.40, edge));
		paint *= 1.0 - ring * 0.20;
	}

	if (face < 0.999) {
		// On into the hole a step at a time, until there's something there.
		float gone = 0.0;
		float was = 0.0;
		float side = 0.0;
		float wall = 0.0;
		for (int n = 1; n <= LOOKS; n++) {
			float next = ROOM * pow(float(n) / float(LOOKS), 1.35);
			vec2 now = at.xy + look.xy * next;
			float air = -inside(now, 0.0);
			float back = scooped(now);
			if (air < 0.0) {
				// Through the floor or a wall. How far between the last look and this one.
				float had = max(-inside(at.xy + look.xy * was, 0.0), 0.001);
				gone = mix(was, next, had / (had - air));
				wall = 1.0;
				break;
			}
			if (next >= back) {
				gone = back;
				break;
			}
			was = next;
			gone = next;
		}
		where = vec3(at.xy + look.xy * gone, FACE - gone);
		float room = roomy(where.xy, 0.05);
		vec2 deep_x = vec2(scooped(where.xy + vec2(0.06, 0.0)), scooped(where.xy - vec2(0.06, 0.0)));
		vec2 deep_y = vec2(scooped(where.xy + vec2(0.0, 0.06)), scooped(where.xy - vec2(0.0, 0.06)));
		vec3 back_way = normalize(vec3((deep_x.x - deep_x.y) / 0.12, (deep_y.x - deep_y.y) / 0.12, 1.0));
		vec2 out_x = vec2(inside(where.xy + vec2(0.05, 0.0), 0.5), inside(where.xy - vec2(0.05, 0.0), 0.5));
		vec2 out_y = vec2(inside(where.xy + vec2(0.0, 0.05), 0.5), inside(where.xy - vec2(0.0, 0.05), 0.5));
		vec3 side_way = normalize(vec3(-(out_x.x - out_x.y), -(out_y.x - out_y.y), 0.015));
		vec3 dug_way = normalize(mix(back_way, side_way, wall));

		// The same ground, seen on whichever side it's on, with the marks of the spade in it.
		int inner = band_at(where, above, below);
		float kind = float(band_kind[inner]);
		vec2 shift = vec2(band_top[inner] * 0.37, band_top[inner] * 0.13);
		vec3 share = pow(abs(dug_way), vec3(4.0));
		share /= share.x + share.y + share.z;
		vec2 front = vec2(where.x, metres_down - where.y) / TILE + shift;
		vec2 on_side = vec2(where.z, metres_down - where.y) / TILE + shift;
		vec2 on_top = where.xz / TILE + shift;
		// How big a dot of the screen is here can't be left to the phone: it jumps where the back meets a wall.
		vec3 dirt = textureGrad(earth, vec3(front, kind), across_x, across_y).rgb * share.z + textureGrad(earth, vec3(on_side, kind), across_x, across_y).rgb * share.x + textureGrad(earth, vec3(on_top, kind), across_x, across_y).rgb * share.y;
		vec3 dent = textureGrad(earth_shape, vec3(front, 15.0), across_x, across_y).xyz * share.z + textureGrad(earth_shape, vec3(on_side, 15.0), across_x, across_y).xyz * share.x + textureGrad(earth_shape, vec3(on_top, 15.0), across_x, across_y).xyz * share.y;
		vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), dug_way) + vec3(0.0001, 0.0, 0.0));
		dug_way = normalize(dug_way + (across * (dent.x * 2.0 - 1.0) + cross(dug_way, across) * (dent.y * 2.0 - 1.0)) * 0.9);

		// Darker than the face all over, darker further in, and darkest in the corners.
		float shut = smoothstep(-0.02, -0.26, inside(where.xy, 2.0));
		float dark = mix(0.50, 0.84, shut) * (1.0 - 0.30 * smoothstep(0.1, 1.0, gone)) * mix(0.72, 1.08, clamp(dent.z * 1.25, 0.0, 1.0));
		// Out of the sun, where the cut face is between it and here.
		dark *= mix(0.66, 1.0, smoothstep(0.10, -0.10, inside(where.xy + SUN * gone * 0.8, 1.5)));
		dark = mix(dark, 0.9, room);
		dirt = mix(dirt, dirt * dirt * 1.2, 0.35);
		paint = mix(dirt, paint, face);
		way = normalize(mix(dug_way, way, face));
		open = mix(dark, 1.0, face);
		where = mix(where, at, face);
	}
	paint = calm(paint * band_tint[band], 0.15);

	// A thin dark line where two kinds meet, with a paler one under it.
	paint *= mix(0.74, 1.0, smoothstep(0.0, 0.05, min(above, below)));
	paint *= 1.0 + 0.10 * smoothstep(0.04, 0.08, above) * (1.0 - smoothstep(0.08, 0.28, above));

	// Everything stays readable however far down; the lamp and the sky do the rest.
	vec3 sky = mix(vec3(0.64, 0.60, 0.68), vec3(0.84, 0.90, 1.0), daylight);
	float fill = 0.62 + 0.24 * way.y + 0.16 * way.z;
	vec3 to_lamp = lamp - where;
	float far = max(length(to_lamp), 0.001);
	float reach = 1.0 - smoothstep(lamp_reach * 0.12, lamp_reach * 1.5, far);
	// Brighter where he's looking.
	float ahead = dot(normalize(-to_lamp.xy + vec2(0.0001)), lamp_way);
	reach *= 0.72 + 0.55 * smoothstep(0.1, 0.95, ahead);
	vec3 light = sky * fill * mix(0.80, 0.76, face);
	vec3 glow = clay_light(way, to_lamp / far, LAMP, paint, reach * mix(1.15, 0.34, face) * (1.0 - 0.42 * dot(paint, vec3(0.33))));

	open *= shaded(where);
	vec3 dimmed = gloom(far, lamp_reach, daylight);
	vec3 made = paint * open * (light + glow) * dimmed;

	// What the next swing goes at: lit up, with a line round it, cracking as it gives.
	if (piece.w >= 0.0) {
		float off = max(length(at.xy - piece.xy) - piece.z, -edge);
		if (off < 0.08) {
			// A pale line with a dark one round it, so it shows on any kind of ground.
			float held = 1.0 - smoothstep(-dot_size, dot_size, off);
			float line = 1.0 - smoothstep(0.013, 0.013 + dot_size * 2.0, abs(off));
			float ring = 1.0 - smoothstep(0.012, 0.012 + dot_size * 2.0, abs(off - 0.027));
			float crack = piece.w > 0.02 ? 1.0 - smoothstep(0.02 + 0.10 * piece.w, 0.05 + 0.14 * piece.w, cracks(at.xy)) : 0.0;
			crack *= smoothstep(piece.z * (1.2 - 1.2 * piece.w), 0.0, length(at.xy - piece.xy) - piece.z * piece.w * 1.1);
			made *= 1.0 + 0.16 * held;
			open *= 1.0 - 0.75 * crack * held;
			made *= 1.0 - 0.75 * crack * held;
			made *= 1.0 - 0.72 * ring * face;
			made = mix(made, vec3(1.0, 0.95, 0.72), line * 0.95 * face);
			open *= 1.0 - max(line, ring * 0.72) * face;
		}
	}

	ALBEDO = paint * open * dimmed;
	EMISSION = made;
	NORMAL = normalize((VIEW_MATRIX * vec4(way, 0.0)).xyz);
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	AO = 0.0;
	// So that what's in a room shows through the hole and not through the earth beside it.
	vec4 seen = PROJECTION_MATRIX * VIEW_MATRIX * vec4(where, 1.0);
	DEPTH = seen.z / seen.w * 0.5 + 0.5;
}

void light() {
	if (LIGHT_IS_DIRECTIONAL) {
		DIFFUSE_LIGHT += clay_light(NORMAL, LIGHT, LIGHT_COLOR / PI, ALBEDO, 1.0);
	}
}
