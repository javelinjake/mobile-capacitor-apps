shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled;
// A cannonball: black iron with the arcade in it. Or, with `hot` at 1, a meteor with the fire still in.

#include "light.gdshaderinc"

uniform float hot = 0.0;

varying vec3 world;
varying vec3 normal;
varying vec3 local;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	normal = normalize(mat3(MODEL_MATRIX) * NORMAL);
	local = VERTEX;
}

float lump(vec3 at) {
	return sin(at.x * 11.0 + sin(at.y * 7.0)) * sin(at.y * 13.0 + 1.3) * sin(at.z * 12.0 + sin(at.x * 9.0));
}

void fragment() {
	float rough = lump(local) + 0.5 * lump(local * 2.3);
	vec3 n = normalize(normal + (hot > 0.5 ? 0.35 : 0.05) * rough * normalize(local + 0.001));
	vec3 view = normalize(world - CAMERA_POSITION_WORLD);
	float edge = 0.10 + 0.6 * pow(clamp(1.0 + dot(view, n), 0.0, 1.0), 4.0);
	vec3 iron = lit_from(n) * vec3(0.045, 0.045, 0.055) + reflected(world, reflect(view, n), 0.45) * edge * 0.8;
	float crack = smoothstep(0.10, 0.0, abs(rough));
	vec3 rock = lit_from(n) * vec3(0.20, 0.11, 0.09) + mix(vec3(0.9, 0.12, 0.02), vec3(3.0, 1.5, 0.3), crack) * (0.25 + crack);
	ALBEDO = film(mix(iron, rock, hot)) * house_light;
}
