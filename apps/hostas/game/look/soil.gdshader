shader_type spatial;
render_mode specular_schlick_ggx;
// The bed. `slime` is where slugs have been, the same grid they smell their way along, smoothed out.

uniform sampler2D look : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D feel : filter_linear_mipmap, repeat_enable;
uniform sampler2D slime : filter_linear, repeat_disable;
// How much light the plants keep off it.
uniform sampler2D under : filter_linear, repeat_disable;
uniform vec2 corner = vec2(-3.84, -5.9);
uniform vec2 size = vec2(7.68, 10.24);
// 1 for toy cars, which leave tyre marks.
uniform float tyres = 0.0;
// 1 in the dark, when it glows a bit so you can see where they've been outside the torch.
uniform float dark = 0.0;

varying vec2 at;

void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
}

// Four looks at the grid, placed so its squares don't show.
float smooth_slime(vec2 uv) {
	vec2 cells = vec2(48.0, 64.0);
	vec2 p = uv * cells - 0.5;
	vec2 whole = floor(p);
	vec2 f = p - whole;
	vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
	vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
	vec2 w3 = f * f * f / 6.0;
	vec2 w2 = 1.0 - w0 - w1 - w3;
	vec2 low = w0 + w1;
	vec2 high = w2 + w3;
	vec2 a = (whole - 0.5 + w1 / low) / cells;
	vec2 b = (whole + 1.5 + w3 / high) / cells;
	return low.y * (low.x * texture(slime, a).r + high.x * texture(slime, vec2(b.x, a.y)).r)
		+ high.y * (low.x * texture(slime, vec2(a.x, b.y)).r + high.x * texture(slime, b).r);
}

void fragment() {
	vec2 uv = at / 4.7;
	vec4 soil = texture(look, uv);
	vec3 touch = texture(feel, uv).rgb;
	vec2 grid = (at - corner) / size;
	float shade = texture(under, grid).r;
	float wet = smooth_slime(grid + (touch.rg - 0.5) * 0.008);
	// It fills the dips first and breaks up over the tops as it dries.
	float film = smoothstep(0.14, 0.42, wet - (soil.a - 0.5) * 0.22);
	vec3 bump = vec3(touch.r * 2.0 - 1.0, 0.0, 1.0 - touch.g * 2.0);
	vec3 colour = soil.rgb * 1.28;
	float rough = 1.0 - touch.b;
	float gloss = 0.22;
	if (tyres > 0.5) {
		float tread = step(0.5, fract((at.x + at.y) * 9.0)) * 0.5 + step(0.5, fract((at.x - at.y) * 9.0)) * 0.5;
		colour = mix(colour, colour * mix(0.28, 0.62, tread), film);
		bump *= 1.0 - film * 0.5;
	} else {
		colour = mix(colour, colour * 0.60 + vec3(0.15, 0.18, 0.19), film * 0.75);
		bump *= 1.0 - film * 0.72;
		rough = mix(rough, 0.20, film);
		gloss = mix(gloss, 0.95, film);
		// Thick down the middle, and a bright line where it's drying at the edge.
		float rim = smoothstep(0.0, 0.5, film) * smoothstep(1.0, 0.5, film);
		EMISSION = vec3(0.040, 0.085, 0.125) * (film * (0.5 + 0.8 * soil.a) + rim * 0.9) * dark;
	}
	ALBEDO = colour * mix(0.35, 1.0, shade);
	AO = shade;
	ROUGHNESS = rough;
	SPECULAR = gloss;
	NORMAL = normalize((VIEW_MATRIX * vec4(normalize(vec3(bump.x, 1.0, bump.z)), 0.0)).xyz);
}
