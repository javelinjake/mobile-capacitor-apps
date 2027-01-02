shader_type spatial;
render_mode specular_schlick_ggx;
// Anything with a picture on it that joins up with itself: boards, bricks, tiles, slabs, gravel, grass and soil.
// What colour it is comes from the shape.

uniform sampler2D look : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D feel : filter_linear_mipmap, repeat_enable;
uniform float bumpy = 1.0;
// How wet it is, when it's raining.
uniform float wet = 0.0;

varying vec3 across;
varying vec3 down;
varying float flat_on_top;

void vertex() {
	// Which way the picture runs over whatever this is facing.
	vec3 n = abs(NORMAL);
	vec3 u = n.x > n.y && n.x > n.z ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
	vec3 v = n.y > n.x && n.y > n.z ? vec3(0.0, 0.0, 1.0) : vec3(0.0, -1.0, 0.0);
	across = (MODELVIEW_MATRIX * vec4(u, 0.0)).xyz;
	down = (MODELVIEW_MATRIX * vec4(v, 0.0)).xyz;
	flat_on_top = clamp(NORMAL.y, 0.0, 1.0);
}

void fragment() {
	vec3 touch = texture(feel, UV).rgb;
	float shiny = touch.b + wet * (0.35 + 0.35 * flat_on_top);
	vec3 colour = texture(look, UV).rgb * COLOR.rgb * (1.0 - 0.28 * wet);
	ALBEDO = colour * mix(0.30, 1.0, COLOR.a);
	AO = COLOR.a;
	ROUGHNESS = clamp(1.0 - shiny, 0.12, 1.0);
	SPECULAR = mix(0.25, 0.6, wet);
	NORMAL = normalize(NORMAL + (across * (touch.r * 2.0 - 1.0) + down * (1.0 - touch.g * 2.0)) * bumpy);
}
