shader_type spatial;
render_mode specular_schlick_ggx;
// A slug or a snail. art/creatures.py says what UV2 is: how far along the body, and whether it's painted or
// has skin on.

uniform sampler2D skins : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D wrinkles : filter_linear_mipmap, repeat_enable;
const float LONG = 0.68;
uniform float row = 0.0;
// How far it's crawled, in body lengths, so the ripples go at the right speed.
uniform float crawled = 0.0;
// Which way it's turning, and how curled up it is in somebody's fingers.
uniform float bend = 0.0;
uniform float curl = 0.0;
// Its head going up and down as it eats.
uniform float bob = 0.0;
// Stalks out, or pulled in.
uniform float stalks = 1.0;
uniform float dark = 0.0;

varying vec2 body;
varying vec3 along;
varying vec3 round_it;

void vertex() {
	body = UV2;
	float u = UV2.x;
	vec3 at = VERTEX;
	// The stalks go back in when it's cross.
	if (UV2.y > 0.5 && at.z < -0.24 && at.y > 0.02) {
		vec3 home = vec3(at.x * 0.5, 0.062, -0.285);
		at = mix(home, at, stalks);
	}
	// Ripples run up it from the tail, and it's a bit longer and thinner at the front of each one.
	float ripple = sin((u * 2.6 - crawled * 2.2) * 6.283);
	at.z += ripple * 0.012;
	at.y *= 1.0 + ripple * 0.055;
	at.x *= 1.0 - ripple * 0.030;
	// The head swings about looking for things.
	float front = smoothstep(0.62, 1.0, u);
	at.x += sin(crawled * 7.0) * 0.022 * front;
	at.y += bob * front * 0.05;
	// Bent round the way it's going.
	float turned = (u - 0.45) * bend;
	float c = cos(turned);
	float s = sin(turned);
	vec3 n = NORMAL;
	float spine = -(u - 0.5) * LONG;
	vec2 off = vec2(at.x, at.z - spine);
	at.x = off.x * c + off.y * s - (u - 0.45) * turned * 0.30;
	at.z = spine + off.y * c - off.x * s;
	n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
	// Held up, it curls into a comma.
	float a = (u - 0.5) * curl * 2.7;
	float ca = cos(a);
	float sa = sin(a);
	if (abs(curl) > 0.01) {
		float r = LONG / (curl * 2.7);
		float h = r - at.y;
		at = vec3(at.x, r - h * ca, -h * sa + (at.z - spine));
		n.yz = vec2(n.y * ca + n.z * sa, n.z * ca - n.y * sa);
	}
	VERTEX = at;
	NORMAL = normalize(n);
	along = (MODELVIEW_MATRIX * vec4(0.0, 0.0, -1.0, 0.0)).xyz;
	round_it = cross(along, (MODELVIEW_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec3 colour = COLOR.rgb;
	vec3 n = NORMAL;
	float rough = 0.34;
	if (body.y < 0.5) {
		colour = texture(skins, vec2(UV.x, (row + clamp(UV.y, 0.02, 0.98)) / 7.0)).rgb;
		vec3 w = texture(wrinkles, UV).rgb;
		n = normalize(n + (normalize(along) * (w.r * 2.0 - 1.0) + normalize(round_it) * (w.g * 2.0 - 1.0)) * 0.75);
		rough = mix(0.40, 0.24, w.b);
	}
	// Your eyes get used to the dark, and it's them you're looking for.
	ALBEDO = colour * mix(0.4, 1.0, COLOR.a) * (1.0 + 0.45 * dark);
	AO = COLOR.a;
	NORMAL = n;
	ROUGHNESS = rough;
	SPECULAR = 0.62;
	// Wet all over, so the edges pick up the sky.
	float rim = pow(1.0 - clamp(dot(n, VIEW), 0.0, 1.0), mix(3.0, 1.8, dark));
	EMISSION = (mix(vec3(0.10, 0.11, 0.12), vec3(0.20, 0.29, 0.42), dark) * rim + colour * vec3(0.10, 0.13, 0.20) * dark) * COLOR.a;
}
