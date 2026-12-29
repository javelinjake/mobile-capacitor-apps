shader_type spatial;
render_mode unshaded, shadows_disabled, ambient_light_disabled;
// Coins. Each one reflects the inside of the machine, with its design stamped into it.

#include "light.gdshaderinc"

// Six coin faces: one column for each kind, fronts above backs. See art/coins.py.
uniform sampler2D faces : filter_linear_mipmap, repeat_disable;
// 0 is forty summers of thumbs, 1 is polished, 2 is polished again.
uniform float polish = 0.0;

varying flat vec3 across;
varying flat vec3 along;
varying flat vec3 up;
varying flat vec3 which; // the kind, a number that's different for every coin, and 1 while it's falling
varying vec3 local;
varying vec3 leaning;
varying vec3 world;

void vertex() {
	across = normalize(MODEL_MATRIX[0].xyz);
	up = normalize(MODEL_MATRIX[1].xyz);
	along = normalize(MODEL_MATRIX[2].xyz);
	// How much thicker than a plain coin it is says which one it is. See TELL in coin_view.gd.
	float tell = (length(MODEL_MATRIX[1].xyz) - 1.0) * 100.0;
	float falling = step(4.0, tell);
	tell -= falling * 4.0;
	which = vec3(floor(tell), (fract(tell) - 0.02) / 0.96, falling);
	local = VERTEX;
	leaning = NORMAL;
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float back = step(leaning.y, 0.0);
	float apart = length(local.xz);
	vec2 spot = local.xz / 0.93 * vec2(mix(1.0, -1.0, back), 1.0) + 0.5;
	vec2 tile = (clamp(spot, 0.004, 0.996) + vec2(which.x, back)) / vec2(3.0, 2.0);
	vec4 stamp = textureGrad(faces, tile, dFdx(local.xz) / vec2(2.8, 1.9), dFdy(local.xz) / vec2(2.8, 1.9));
	float on_face = 1.0 - smoothstep(0.405, 0.43, apart);
	vec2 lean = (stamp.rg * 2.0 - 1.0) * on_face * 1.15;
	lean.x *= mix(1.0, -1.0, back);

	vec3 inner = normalize(leaning + vec3(lean.x, 0.0, lean.y));
	vec3 normal = normalize(across * inner.x + up * inner.y + along * inner.z);
	// Nobody's coins are quite flat, and it stops a whole row flashing at once.
	normal = normalize(normal + (across * (which.y - 0.5) + along * (fract(which.y * 7.31) - 0.5)) * 0.09);
	vec3 view = normalize(world - CAMERA_POSITION_WORLD);

	float shine_up = clamp(polish * 0.5, 0.0, 1.0);
	// Before they're polished most are brown with a few bright ones among them; after, the other way round.
	float worn = mix(0.86, 0.10, shine_up) + (fract(which.y * 3.7) - 0.62) * mix(0.95, 0.35, shine_up) + (stamp.a - 0.5) * 0.9;
	worn = clamp(worn, 0.0, 1.0) * (1.0 - step(0.5, which.x) * 0.65);
	float deep = mix(1.0, stamp.b * 2.0, on_face * 0.85);

	vec3 bright = which.x < 0.5 ? vec3(0.90, 0.43, 0.185) : which.x < 1.5 ? vec3(0.80, 0.83, 0.87) : vec3(1.0, 0.60, 0.13);
	vec3 dull = which.x < 0.5 ? vec3(0.27, 0.120, 0.055) : which.x < 1.5 ? vec3(0.42, 0.44, 0.47) : vec3(0.62, 0.33, 0.06);
	vec3 metal = mix(bright, dull, worn);
	float facing = clamp(1.0 + dot(view, normal), 0.0, 1.0);
	metal = mix(metal, vec3(1.0), pow(facing, 5.0) * 0.55);

	float rough = clamp(mix(0.22, 1.0, worn) - shine_up * 0.2, 0.0, 1.0);
	float open = shade_at(world, FRAGCOORD.xy);
	vec3 light = reflected(world, reflect(view, normal), rough) * mix(0.35, 1.0, open);
	light = light * mix(0.98, 0.80, worn) + lit_from(normal) * mix(0.10, 0.30, worn);
	// In the air it catches the bulbs all round it.
	light *= 1.0 + which.z * 0.45;
	ALBEDO = film(light * metal * open * clamp(deep, 0.25, 1.5)) * house_light;
}
