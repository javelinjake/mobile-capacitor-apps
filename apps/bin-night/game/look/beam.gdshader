shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled;
// The light you can see in the air, up to as high as a lamp can see. Faint till it comes on.

uniform vec2 size = vec2(4.0, 2.6);
uniform vec4 tone : source_color = vec4(1.0, 0.92, 0.70, 1.0);
uniform float feel = 0.0;
uniform float on = 0.0;

void fragment() {
	float from = min(UV.x, 1.0 - UV.x) * size.x;
	float up = 1.0 - UV.y;
	float fade = pow(1.0 - up, 1.2);
	float dash = step(0.5, fract(up * size.y * 2.2 - TIME * 0.25));
	float line = smoothstep(0.045, 0.030, from) * smoothstep(0.0, 0.01, from) * dash;
	vec3 quiet = vec3(0.45, 0.56, 0.95);
	float dust = 0.92 + 0.08 * sin(UV.x * 37.0 + TIME * 0.6) * sin(UV.y * 21.0 - TIME * 0.4);
	vec3 c = quiet * (line * 0.55 + 0.05) * fade;
	c += tone.rgb * smoothstep(0.0, 0.25, from) * (0.06 * feel + 0.26 * on) * (0.35 + 0.65 * fade) * dust;
	ALBEDO = c;
}
