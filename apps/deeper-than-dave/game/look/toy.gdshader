shader_type spatial;
render_mode cull_back, specular_disabled;

#include "res://look/toy.gdshaderinc"

void vertex() {
	spot = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	out_way = MODEL_NORMAL_MATRIX * NORMAL;
}
