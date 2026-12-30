shader_type canvas_item;
// Just the outline of a picture, for a prize you haven't won.

void fragment() {
	COLOR = vec4(0.89, 0.81, 0.77, texture(TEXTURE, UV).a);
}
