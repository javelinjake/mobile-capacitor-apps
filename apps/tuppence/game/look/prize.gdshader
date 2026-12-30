shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled;
// A shiny prize, or the seagull. UV.x says which part this is: 0 body, 1 its second colour, 2 black,
// 3 the glint in an eye, 4 and 5 two more colours. See art/models.py.

#include "light.gdshaderinc"

uniform vec3 body : source_color = vec3(1.0, 0.78, 0.16);
uniform vec3 second : source_color = vec3(0.94, 0.54, 0.14);
uniform vec3 third : source_color = vec3(1.0);
uniform vec3 fourth : source_color = vec3(1.0);
// 1 for a prize you haven't won yet.
uniform float missing = 0.0;
uniform bool in_machine = true;
// Some things shine by themselves.
uniform float glow = 0.0;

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
	vec3 paint = part < 0.5 ? body : part < 1.5 ? second : part < 2.5 ? vec3(0.012) : part < 3.5 ? vec3(1.0) : part < 4.5 ? third : fourth;
	paint = mix(paint, vec3(0.30, 0.22, 0.20), missing);
	vec3 where = in_machine ? world : vec3(0.0, 2.0, 5.0);
	float open = in_machine ? shade_at(world, FRAGCOORD.xy) : 1.0;
	float under = mix(0.55, 1.0, smoothstep(-0.42, 0.1, low));
	// They let a little light through, so the dark side stays warm.
	vec3 soft = lit_from(n) * 1.05 + paint * 0.16;
	float edge = 0.04 + 0.5 * pow(clamp(1.0 + dot(view, n), 0.0, 1.0), 4.0);
	vec3 gloss = reflected(where, reflect(view, n), 0.35) * edge * (1.0 - missing);
	bool glint = part > 2.5 && part < 3.5;
	vec3 light = glint ? vec3(1.0 - missing) : paint * (soft * under * 1.25 + glow) + gloss;
	ALBEDO = film(light * mix(0.4, 1.0, open)) * house_light;
}
