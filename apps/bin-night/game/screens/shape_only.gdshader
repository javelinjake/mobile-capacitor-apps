shader_type canvas_item;
// A picture with nothing left but its outline.

void fragment() {
	COLOR = vec4(0.169, 0.216, 0.408, texture(TEXTURE, UV).a * 0.9);
}
