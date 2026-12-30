// How brightly each bulb round the frame is lit. `mood` matches Bulbs.Mood.

uniform int mood = 0;
uniform bool calm = false;
// The Golden Mile: how much of the front is lit so far. Below 0 on every other machine.
uniform float front = -1.0;
// The Big Tuppence: how much it's each side's moment, left then right. Below 0 on every other machine.
uniform vec2 sides = vec2(-1.0);

// The switch-on: every bulb its own colour, and the colours go round.
vec3 party_colour(float i) {
	vec3 turn = vec3(0.0, 0.33, 0.67) + i * 0.19 - (calm ? 0.0 : TIME * 0.35);
	return clamp(abs(fract(turn) * 6.0 - 3.0) - 1.0, 0.08, 1.0);
}

float brightness(float i) {
	if (mood == 4) {
		return calm ? 1.0 : 0.7 + 0.5 * step(0.5, fract(i * 0.5 + floor(TIME * 5.0) * 0.5));
	}
	if (mood == 3) {
		return mod(i, 9.0) == 4.0 ? 0.7 : 0.04;
	}
	if (mood == 2 && !calm) {
		return sin(TIME * 31.0 + i * 12.9898) * sin(TIME * 17.0 + i * 4.1) > 0.1 ? 1.0 : 0.08;
	}
	if (mood == 0 && front >= 0.0) {
		return i + 0.5 < front * 38.0 ? 1.15 : 0.16 + (calm ? 0.0 : 0.08 * sin(TIME * 2.0 + i));
	}
	if (mood == 0 && sides.x >= 0.0) {
		return mix(0.14, 1.25, i < 18.5 ? sides.x : sides.y);
	}
	if (calm) {
		return 0.85;
	}
	if (mood == 1) {
		return mod(i - floor(TIME * 16.0), 3.0) < 0.5 ? 1.25 : 0.35;
	}
	float wave = 0.5 + 0.5 * cos((i - TIME * 5.0) * TAU / 6.0);
	return mix(0.42, 1.0, wave);
}
