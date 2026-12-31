shader_type spatial;
render_mode specular_schlick_ggx;
// Anything with a picture on it that joins up with itself: grass, boards, bricks and slabs.

uniform sampler2D look : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D feel : filter_linear_mipmap, repeat_enable;
uniform float bumpy = 1.0;

varying vec3 across;
varying vec3 down;

void vertex() {
	// Which way the picture runs over whatever this is facing.
	vec3 n = abs(NORMAL);
	vec3 u = n.x > n.y && n.x > n.z ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
	vec3 v = n.y > n.x && n.y > n.z ? vec3(0.0, 0.0, 1.0) : vec3(0.0, -1.0, 0.0);
	across = (MODELVIEW_MATRIX * vec4(u, 0.0)).xyz;
	down = (MODELVIEW_MATRIX * vec4(v, 0.0)).xyz;
}

void fragment() {
	vec3 touch = texture(feel, UV).rgb;
	vec3 colour = texture(look, UV).rgb * COLOR.rgb;
	ALBEDO = colour * mix(0.35, 1.0, COLOR.a);
	AO = COLOR.a;
	ROUGHNESS = 1.0 - touch.b;
	SPECULAR = 0.25;
	NORMAL = normalize(NORMAL + (across * (touch.r * 2.0 - 1.0) + down * (1.0 - touch.g * 2.0)) * bumpy);
}
