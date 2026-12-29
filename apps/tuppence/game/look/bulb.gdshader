shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled;
// One warm glass bulb: a bright middle, a deeper edge and a glint.

#include "lights.gdshaderinc"

varying flat float lit;
varying flat vec3 party;

void vertex() {
	lit = brightness(CUSTOM0.w);
	party = party_colour(CUSTOM0.w);
}

void fragment() {
	float middle = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	vec3 off = mix(vec3(0.30, 0.12, 0.05), vec3(0.62, 0.36, 0.16), middle);
	vec3 on = mix(vec3(1.0, 0.45, 0.10), vec3(1.0, 0.93, 0.66), smoothstep(0.1, 0.75, middle));
	if (mood == 4) {
		on = mix(party, vec3(1.0), smoothstep(0.5, 1.0, middle) * 0.7);
	}
	float glint = smoothstep(0.93, 0.98, dot(NORMAL, normalize(vec3(-0.35, 0.55, 0.75))));
	ALBEDO = mix(off, on, clamp(lit, 0.0, 1.0)) + glint * 0.5;
}
