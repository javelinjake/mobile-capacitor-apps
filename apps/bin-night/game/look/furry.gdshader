shader_type spatial;
render_mode specular_schlick_ggx;
// Anything with fur, skin or feathers. Every point follows two bones: which ones, and how much of the second,
// is kept where a picture's place would be. `bone` is three rows for each of them.

uniform vec4 bone[75];
uniform vec4 tint : source_color = vec4(1.0);
uniform vec4 rim : source_color = vec4(0.62, 0.72, 1.0, 1.0);
uniform float rim_much = 0.55;
uniform float fur = 1.0;
uniform float fur_size = 1.0;
// Eyes that catch the light.
uniform float shine = 0.0;
// The light's on in the room they're in.
uniform float glow = 0.0;
// Nobody can see him: he goes a bit blue.
uniform float hidden = 0.0;

varying vec3 rest;
varying float bright;

float speckle(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float streak(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(speckle(i), speckle(i + vec2(1.0, 0.0)), f.x), mix(speckle(i + vec2(0.0, 1.0)), speckle(i + vec2(1.0, 1.0)), f.x), f.y);
}

void vertex() {
	rest = VERTEX;
	bright = UV2.y;
	int a = int(UV.x + 0.5) * 3;
	int b = int(UV.y + 0.5) * 3;
	vec4 x = mix(bone[a], bone[b], UV2.x);
	vec4 y = mix(bone[a + 1], bone[b + 1], UV2.x);
	vec4 z = mix(bone[a + 2], bone[b + 2], UV2.x);
	vec4 p = vec4(VERTEX, 1.0);
	VERTEX = vec3(dot(x, p), dot(y, p), dot(z, p));
	NORMAL = normalize(vec3(dot(x.xyz, NORMAL), dot(y.xyz, NORMAL), dot(z.xyz, NORMAL)));
}

void fragment() {
	float lie = streak(vec2(rest.x * 26.0, (rest.y + rest.z * 0.6) * 130.0) * fur_size);
	float fine = streak(vec2(rest.x * 70.0, (rest.y - rest.z * 0.5) * 300.0) * fur_size);
	vec3 colour = COLOR.rgb * tint.rgb * mix(1.0, 0.80 + 0.26 * lie + 0.14 * fine, fur * (1.0 - bright));
	colour = mix(colour, colour * vec3(0.62, 0.72, 1.05), hidden * 0.6);
	ALBEDO = colour * mix(0.42, 1.0, COLOR.a);
	AO = COLOR.a;
	ROUGHNESS = mix(0.85, 0.15, bright);
	SPECULAR = mix(0.15, 0.6, bright);
	float edge = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.6);
	vec3 up = (VIEW_MATRIX * vec4(0.25, 1.0, 0.1, 0.0)).xyz;
	float above = smoothstep(-0.25, 0.9, dot(NORMAL, normalize(up)));
	EMISSION = rim.rgb * edge * above * rim_much * (0.55 + 0.45 * lie) * (1.0 - bright) * COLOR.a + COLOR.rgb * bright * shine + colour * vec3(1.0, 0.86, 0.66) * glow * (0.55 + 0.45 * clamp(NORMAL.y + 0.4, 0.0, 1.0)) * COLOR.a;
}

void light() {
	float facing = dot(NORMAL, LIGHT);
	// Fur lets a bit of light round the corner.
	float soft = smoothstep(-0.35, 1.0, facing);
	DIFFUSE_LIGHT += soft * ATTENUATION * LIGHT_COLOR / PI * 1.15;
	if (bright > 0.5) {
		SPECULAR_LIGHT += pow(max(dot(NORMAL, normalize(LIGHT + VIEW)), 0.0), 60.0) * ATTENUATION * LIGHT_COLOR * 0.6;
	}
}
