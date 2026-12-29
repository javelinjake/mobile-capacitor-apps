shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, ambient_light_disabled;
// Hangs a finished picture, rendered from the game's own camera, back on the shapes it was made
// from. The light is as good as Blender's, and it still has real depth when the camera moves.

#include "light.gdshaderinc"

uniform sampler2D plate : source_color, filter_linear_mipmap, repeat_disable;
uniform mat4 plate_eye;
// Which part of the whole picture the texture holds: left, top, wide, tall.
uniform vec4 part = vec4(0.0, 0.0, 1.0, 1.0);
uniform bool shaded = true;

varying vec4 on_plate;
varying vec3 world;

void vertex() {
	// Where this spot was when the picture was taken, wherever it has slid to since.
	on_plate = plate_eye * vec4(VERTEX, 1.0);
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 spot = on_plate.xy / on_plate.w * vec2(0.5, -0.5) + 0.5;
	vec3 light = textureLod(plate, (spot - part.xy) / part.zw, 0.0).rgb;
	if (shaded) {
		// An upright face is shaded by what stands in front of it, not by what's on top of it.
		vec3 facing = normalize(cross(dFdx(world), dFdy(world)));
		float upright = 1.0 - abs(facing.y);
		vec2 ahead = facing.xz * sign(dot(facing, CAMERA_POSITION_WORLD - world)) * 0.45;
		float open = shade_at(world + vec3(ahead.x, 0.0, ahead.y), FRAGCOORD.xy);
		light *= mix(1.0, open, step(-0.02, world.y) * (1.0 - 0.65 * smoothstep(0.3, 0.8, upright)));
	}
	ALBEDO = light * house_light;
}
