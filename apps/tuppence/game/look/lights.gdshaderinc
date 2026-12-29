// How brightly each bulb round the frame is lit. `mood` matches Bulbs.Mood.

uniform int mood = 0;
uniform bool calm = false;

float brightness(float i) {
	if (mood == 3) {
		return mod(i, 9.0) == 4.0 ? 0.7 : 0.04;
	}
	if (mood == 2 && !calm) {
		return sin(TIME * 31.0 + i * 12.9898) * sin(TIME * 17.0 + i * 4.1) > 0.1 ? 1.0 : 0.08;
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
