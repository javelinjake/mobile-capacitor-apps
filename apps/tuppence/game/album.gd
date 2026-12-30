class_name Album
## Puts a picture in the phone's own photos, and hands it to whatever the player wants to send it with.
## Android only, through its own Java classes, so nothing extra goes in the app and it asks for no
## permission: an app may always add a photo of its own. Anywhere else the picture goes in the game's folder.

const ANDROID_10 := 29


static func can_keep() -> bool:
	return not OS.has_feature("android") or _system() >= ANDROID_10


static func _system() -> int:
	return int(JavaClassWrapper.wrap("android.os.Build$VERSION").SDK_INT)


## Gives back where it went, for `send`, or null if it couldn't.
static func keep(picture: Image, name: String) -> Variant:
	if not OS.has_feature("android"):
		var path := "user://%s.jpg" % name
		return path if picture.save_jpg(path, 0.92) == OK else null
	if not can_keep():
		return null
	var photos: JavaObject = Engine.get_singleton("AndroidRuntime").getActivity().getContentResolver()
	var about: JavaObject = JavaClassWrapper.wrap("android.content.ContentValues").ContentValues()
	about.put("_display_name", name + ".jpg")
	about.put("mime_type", "image/jpeg")
	about.put("relative_path", "Pictures/Tuppence")
	# Asked for by name: Godot can read a Java class's own numbers and words, but not an address like this one.
	var album: JavaObject = JavaClassWrapper.wrap("android.provider.MediaStore$Images$Media").getContentUri("external_primary")
	var place: JavaObject = photos.insert(album, about)
	if place == null:
		return null
	var file: JavaObject = photos.openOutputStream(place)
	if file == null:
		return null
	file.write(picture.save_jpg_to_buffer(0.92))
	file.close()
	return null if JavaClassWrapper.get_exception() else place


## Opens the phone's own list of ways to send something.
static func send(place: Variant, words: String) -> void:
	if place is not JavaObject:
		return
	var what := JavaClassWrapper.wrap("android.content.Intent")
	var letter: JavaObject = what.Intent("android.intent.action.SEND")
	letter.setType("image/jpeg")
	var inside: JavaObject = JavaClassWrapper.wrap("android.os.Bundle").Bundle()
	inside.putParcelable("android.intent.extra.STREAM", place)
	inside.putString("android.intent.extra.TEXT", words)
	letter.putExtras(inside)
	letter.addFlags(1)  # Whoever gets it may read the picture.
	Engine.get_singleton("AndroidRuntime").getActivity().startActivity(what.createChooser(letter, "Send it to"))
