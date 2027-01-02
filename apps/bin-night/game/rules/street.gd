class_name Street
## The eighteen houses, and which of them are free.

const FREE := 3


static func many() -> int:
	return Gardens.ALL.size()


static func no(place: int) -> int:
	return Gardens.ALL[place].no


static func place(number: int) -> int:
	for i in many():
		if no(i) == number:
			return i
	return -1


static func is_free(at: int) -> bool:
	return at < FREE
