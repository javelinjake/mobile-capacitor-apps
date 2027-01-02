shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;
// The room behind a window. Nought's pitch dark and one's got the light on.

uniform float lit = 0.0;
uniform vec4 paper : source_color = vec4(0.9, 0.72, 0.5, 1.0);
// Somebody's left the telly on.
uniform float telly = 0.0;
uniform float pattern = 0.0;

varying vec3 at;
varying vec3 face;

void vertex() {
	at = VERTEX;
	face = NORMAL;
}

void fragment() {
	vec3 wall = paper.rgb;
	if (abs(face.z) > 0.5) {
		vec2 p = at.xy * vec2(9.0, 8.0);
		float motif = pattern < 0.5 ? step(0.72, sin(p.x * 3.1416)) : step(0.80, sin(p.x * 2.2 + floor(p.y) * 1.6) * cos(p.y * 3.1416));
		wall *= 1.0 - 0.13 * motif;
	} else if (face.y > 0.5) {
		wall *= vec3(0.55, 0.42, 0.38);
	} else if (face.y < -0.5) {
		wall = vec3(1.0, 0.93, 0.78);
	} else {
		wall *= 0.80;
	}
	// The bulb's hanging in the middle, near the top.
	float near = 1.0 - smoothstep(0.0, 1.1, length(at - vec3(0.0, 0.30, -0.55)));
	vec3 warm = mix(wall, vec3(1.0), 0.30) * vec3(1.0, 0.87, 0.60) * (0.80 + 0.55 * near);
	float flicker = 0.55 + 0.25 * sin(TIME * 7.3) * sin(TIME * 3.1) + 0.2 * step(0.6, fract(TIME * 0.37));
	vec3 blue = wall * vec3(0.30, 0.48, 0.95) * flicker * (0.35 + 0.4 * (0.5 - at.y));
	vec3 dark = vec3(0.045, 0.065, 0.16) * (0.7 + 0.6 * wall);
	ALBEDO = mix(mix(dark, blue, telly), warm, lit);
}
