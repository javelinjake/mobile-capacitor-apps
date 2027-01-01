shader_type spatial;
render_mode cull_disabled, specular_disabled;
// A painted picture thrown back on to the shapes it was painted from, so people can stand in it: behind the fence,
// between the legs of the winch, with their shadows on the grass.

uniform sampler2D picture : filter_linear_mipmap, repeat_disable;
uniform mat4 eye; // the camera it was painted from
uniform float shade = 0.36; // how dark a shadow gets
uniform vec4 tint : source_color = vec4(1.0);

varying vec4 seen;

void vertex() {
	seen = eye * MODEL_MATRIX * vec4(VERTEX, 1.0);
}

void fragment() {
	vec2 at = seen.xy / seen.w * vec2(0.5, -0.5) + 0.5;
	vec3 paint = texture(picture, at).rgb * tint.rgb;
	ALBEDO = paint * shade;
	EMISSION = paint * (1.0 - shade);
	NORMAL = vec3(0.0, 0.0, 1.0);
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}

void light() {
	if (LIGHT_IS_DIRECTIONAL) {
		DIFFUSE_LIGHT += vec3(ATTENUATION);
	}
}
