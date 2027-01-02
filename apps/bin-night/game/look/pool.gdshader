shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled;
// The bit of ground a light's watching. Before it comes on it's a dashed line, and it fills up as the light
// makes its mind up.

uniform vec2 size = vec2(4.0, 3.0);
uniform vec4 tone : source_color = vec4(1.0, 0.89, 0.62, 1.0);
uniform vec4 alarm : source_color = vec4(1.0, 0.41, 0.29, 1.0);
uniform float feel = 0.0;
uniform float on = 0.0;

void fragment() {
	vec2 p = (UV - 0.5) * size;
	vec2 from = size * 0.5 - abs(p);
	// You see the ground nearly edge on, so the long sides are drawn a good deal fatter.
	float across = from.x / 0.055;
	float deep = from.y / 0.16;
	bool side = across < deep;
	float edge = min(from.x, from.y);
	float dash = step(0.40, fract((side ? p.y * 1.7 : p.x * 2.4) + TIME * 0.25));
	float in_line = min(across, deep);
	float line = smoothstep(0.0, 0.15, in_line) * smoothstep(1.0, 0.85, in_line) * dash;
	float fill = smoothstep(feel * size.y, feel * size.y - 0.05, size.y * (1.0 - UV.y)) * step(0.001, feel) * step(0.0, edge);
	vec3 quiet = vec3(0.62, 0.72, 1.0) * 0.85;
	vec3 c = mix(quiet, tone.rgb, clamp(feel * 1.5, 0.0, 1.0)) * line * (0.75 + 0.25 * feel);
	c += vec3(0.05, 0.06, 0.11) * step(0.0, edge);
	c += mix(tone.rgb, alarm.rgb, smoothstep(0.55, 1.0, feel)) * fill * (0.20 + 0.14 * feel);
	float soft = smoothstep(0.0, 0.55, edge);
	c = mix(c, tone.rgb * (0.10 * soft + 0.35 * line), on);
	ALBEDO = c;
}
