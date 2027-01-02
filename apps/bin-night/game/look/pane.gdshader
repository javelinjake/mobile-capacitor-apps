shader_type spatial;
render_mode blend_mix, depth_draw_never, shadows_disabled, specular_schlick_ggx;
// A greenhouse's glass: you see through it, apart from where the moon's in it.

void fragment() {
	float edge = pow(1.0 - clamp(abs(dot(NORMAL, VIEW)), 0.0, 1.0), 3.0);
	float streak = smoothstep(0.55, 0.9, sin((VERTEX.x + VERTEX.y * 0.8) * 2.3) * 0.5 + 0.5) * 0.10;
	ALBEDO = vec3(0.55, 0.70, 0.95);
	ROUGHNESS = 0.08;
	SPECULAR = 0.7;
	ALPHA = 0.10 + edge * 0.35 + streak;
}
