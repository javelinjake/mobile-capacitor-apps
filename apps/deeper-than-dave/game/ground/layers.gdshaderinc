// Which kind of ground is where. ground/layers.gd works out the same thing for the sounds and the clods.

const int BANDS = 8;
// How deep each band starts, which tile it is, and how it's tinted. Only the ones near the camera are sent.
uniform float band_top[BANDS];
uniform int band_kind[BANDS];
uniform vec3 band_tint[BANDS];
uniform float metres_down = 0.0; // the world is shifted up every kilometre

float join_wave(float x, float band) {
	return sin(x * 0.55 + band * 2.1) * 0.22 + sin(x * 1.37 + band * 4.7) * 0.11 + sin(x * 3.1 + band * 1.3) * 0.035;
}

// The band here, and how far it is to the joins above and below.
int band_at(vec3 spot, out float above, out float below) {
	float deep = metres_down - spot.y;
	int found = 0;
	above = 9.0;
	below = 9.0;
	for (int n = 1; n < BANDS; n++) {
		float top = band_top[n] + join_wave(spot.x + spot.z * 0.7, band_top[n]);
		if (deep >= top) {
			found = n;
			above = deep - top;
		} else {
			below = min(below, top - deep);
		}
	}
	return found;
}
