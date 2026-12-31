shader_type spatial;
render_mode cull_back, specular_disabled;

#include "res://look/toy.gdshaderinc"

// An arm or a leg. It's made a metre long, hanging down, and bent here to go from `top` to `end` by way of `bend`.
uniform vec3 top = vec3(0.0);
uniform vec3 bend = vec3(0.0, -0.25, 0.0);
uniform vec3 end = vec3(0.0, -0.5, 0.0);

void vertex() {
	float t = clamp(-VERTEX.y, 0.0, 1.0);
	float past = -VERTEX.y - t;
	vec3 along = normalize(mix(bend - top, end - bend, t) + vec3(0.0, -0.0001, 0.0));
	vec3 at = mix(mix(top, bend, t), mix(bend, end, t), t) + along * past;
	vec3 straight_on = normalize(end - top + vec3(0.0, -0.0001, 0.0));
	vec3 side = normalize(cross(straight_on, vec3(0.05, 0.1, 1.0)));
	side = normalize(side - along * dot(side, along));
	vec3 front = cross(along, side);
	VERTEX = at + side * VERTEX.x + front * VERTEX.z;
	NORMAL = normalize(side * NORMAL.x - along * NORMAL.y + front * NORMAL.z);
	spot = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	out_way = MODEL_NORMAL_MATRIX * NORMAL;
}
