class_name Crashes
extends Logger
## Listens for scripts falling over. Without this a test that crashed half way would count as passed.

var heard: Array[String] = []
var _lock := Mutex.new()


func _log_error(_function: String, file: String, line: int, code: String, rationale: String, _editor: bool, kind: int, _traces: Array[ScriptBacktrace]) -> void:
	if kind != Logger.ERROR_TYPE_SCRIPT:
		return
	_lock.lock()
	heard.append("%s (%s:%d)" % [rationale if rationale != "" else code, file.get_file(), line])
	_lock.unlock()


## What's been heard since last time.
func since() -> Array[String]:
	_lock.lock()
	var new := heard.duplicate()
	heard.clear()
	_lock.unlock()
	return new
