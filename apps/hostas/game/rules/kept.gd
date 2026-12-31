class_name Kept
## Reads what's been saved. Anything missing or odd comes back as it would be in a new game, so an old or
## damaged save never stops you playing.


static func number(kept: Dictionary, name: String, otherwise := 0.0) -> float:
	var found: Variant = kept.get(name)
	if (found is float or found is int) and is_finite(found):
		return found
	return otherwise


static func yes(kept: Dictionary, name: String) -> bool:
	return kept.get(name) is bool and kept[name]


static func list(kept: Dictionary, name: String) -> Array:
	return kept[name] if kept.get(name) is Array else []


static func book(kept: Dictionary, name: String) -> Dictionary:
	return kept[name] if kept.get(name) is Dictionary else {}
