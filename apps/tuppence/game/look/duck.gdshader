shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled;
// A shiny rubber duck. UV.x says which part this is: 0 body, 1 beak, 2 eye, 3 glint.

#include "light.gdshaderinc"

uniform vec3 body : source_color = vec3(1.0, 0.78, 0.16);
uniform vec3 beak : source_color = vec3(0.94, 0.54, 0.14);
// 1 for a duck you haven't won yet.
uniform float missing = 0.0;
uniform bool in_machine = true;

varying vec3 world;
varying vec3 normal;
varying float part;
varying float low;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	normal = normalize(mat3(MODEL_MATRIX) * NORMAL);
	part = UV.x;
	low = VERTEX.y;
}

void fragment() {
	vec3 n = normalize(normal);
	vec3 view = normalize(world - CAMERA_POSITION_WORLD);
	vec3 paint = part < 0.5 ? body : part < 1.5 ? beak : part < 2.5 ? vec3(0.012) : vec3(1.0);
	paint = mix(paint, vec3(0.30, 0.22, 0.20), missing);
	vec3 where = in_machine ? world : vec3(0.0, 2.0, 5.0);
	float open = in_machine ? shade_at(world, FRAGCOORD.xy) : 1.0;
	float under = mix(0.55, 1.0, smoothstep(-0.42, 0.1, low));
	// Rubber lets a little light through, so the dark side stays warm.
	vec3 soft = lit_from(n) * 1.05 + paint * 0.16;
	float edge = 0.04 + 0.5 * pow(clamp(1.0 + dot(view, n), 0.0, 1.0), 4.0);
	vec3 gloss = reflected(where, reflect(view, n), 0.35) * edge * (1.0 - missing);
	vec3 light = part > 2.5 ? vec3(1.0 - missing) : paint * soft * under * 1.25 + gloss;
	ALBEDO = film(light * mix(0.4, 1.0, open)) * house_light;
}
