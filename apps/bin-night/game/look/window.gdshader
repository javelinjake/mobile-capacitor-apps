shader_type spatial;
render_mode blend_mix, depth_draw_never, unshaded, shadows_disabled;
// The glass in a house's window. With the light off it's mostly sky.

uniform float lit = 0.0;

varying vec2 at;

void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xy;
}

void fragment() {
	float slant = (UV.x + (1.0 - UV.y)) * 0.5;
	vec3 sky = mix(vec3(0.07, 0.10, 0.26), vec3(0.22, 0.31, 0.62), slant);
	float streak = smoothstep(0.06, 0.0, abs(fract(slant * 1.1 + 0.15) - 0.55)) * 0.45 + smoothstep(0.03, 0.0, abs(fract(slant * 1.1 + 0.15) - 0.68)) * 0.35;
	ALBEDO = sky + vec3(0.35, 0.42, 0.65) * streak;
	ALPHA = mix(0.62, 0.05, lit) + streak * 0.35;
}
