shader_type spatial;
render_mode cull_disabled, specular_disabled;

#include "res://look/clay.gdshaderinc"

const int POINTS = 40;
uniform vec3 spots[POINTS];
uniform float thick = 0.026;
uniform vec3 lamp = vec3(0.0);
uniform float lamp_reach = 4.0;
uniform float daylight = 1.0;

varying vec3 spot;
varying vec3 out_way;
varying float along;
varying float round_;

vec3 on_line(float t) {
	float at = clamp(t, 0.0, 1.0) * float(POINTS - 1);
	int n = min(int(at), POINTS - 2);
	return mix(spots[n], spots[n + 1], at - float(n));
}

void vertex() {
	vec3 here = on_line(VERTEX.y);
	vec3 up = normalize(on_line(VERTEX.y + 0.01) - on_line(VERTEX.y - 0.01) + vec3(0.0, 0.0001, 0.0));
	vec3 side = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
	vec3 front = cross(side, up);
	round_ = atan(VERTEX.z, VERTEX.x);
	out_way = side * VERTEX.x + front * VERTEX.z;
	along = here.y;
	VERTEX = here + out_way * thick;
	NORMAL = out_way;
	spot = VERTEX;
}

void fragment() {
	vec3 way = normalize(out_way);
	float twist = sin(along * 62.0 + round_ * 2.0);
	vec3 paint = vec3(0.93, 0.80, 0.55) * (0.86 + 0.16 * twist);
	vec3 sky = mix(vec3(0.70, 0.67, 0.76), vec3(0.90, 0.95, 1.05), daylight);
	vec3 to_lamp = lamp - spot;
	float far = max(length(to_lamp), 0.001);
	float reach = 1.0 - smoothstep(lamp_reach * 0.15, lamp_reach * 1.5, far);
	ALBEDO = paint;
	EMISSION = paint * (sky * (0.66 + 0.2 * way.z) + clay_light(way, to_lamp / far, vec3(1.0, 0.86, 0.62), paint, reach * 0.4));
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}

void light() {
	if (LIGHT_IS_DIRECTIONAL) {
		DIFFUSE_LIGHT += clay_light(NORMAL, LIGHT, LIGHT_COLOR / PI, ALBEDO, ATTENUATION);
	}
}
