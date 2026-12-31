class_name Slime
extends RefCounted
## Where they've been, as a grid of squares that fades. They follow it, and it's what you see shining on the
## soil, so what you see is what they smell.

const CELL := 0.16
const WIDE := 48
const HIGH := 64
## The corner the grid starts from.
const CORNER := Vector2(-WIDE * CELL / 2.0, Beds.TOP - 0.5)
## How much is left after a quarter of a second, and after a day.
const FADE := 0.98881
const DAY := 0.25

var squares := PackedFloat32Array()


func _init() -> void:
	squares.resize(WIDE * HIGH)


static func square(at: Vector2) -> int:
	var x := floori((at.x - CORNER.x) / CELL)
	var y := floori((at.y - CORNER.y) / CELL)
	return y * WIDE + x if x >= 0 and y >= 0 and x < WIDE and y < HIGH else -1


func smell(at: Vector2) -> float:
	var here := square(at)
	return squares[here] if here >= 0 else 0.0


func leave(at: Vector2, much: float) -> void:
	var here := square(at)
	if here >= 0:
		squares[here] = minf(1.0, squares[here] + much)


func fade(by: float) -> void:
	for i in squares.size():
		squares[i] *= by


## As bytes, for the picture of it on the soil and for keeping.
func bytes() -> PackedByteArray:
	var found := PackedByteArray()
	found.resize(squares.size())
	for i in squares.size():
		found[i] = int(squares[i] * 255.0)
	return found


## What's left the next evening. It's rounded to what a save can hold, so a night plays the same whether or
## not you closed the game before it.
func next_day() -> void:
	fade(DAY)
	open(bytes())


func open(kept: PackedByteArray) -> void:
	if kept.size() != squares.size():
		return
	for i in squares.size():
		squares[i] = kept[i] / 255.0
