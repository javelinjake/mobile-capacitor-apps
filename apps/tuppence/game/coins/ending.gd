class_name Ending
extends RefCounted
## What the last upgrade does to each machine. Six ways for everything to fall out.

enum Kind { SPILL, DARK, FLOOD, FLOAT, BOUGHT, RUNAWAY }

## In the order of the machines.
const LASTS: Array[float] = [2.6, 3.0, 4.4, 5.0, 7.0, 5.2]
const HARD := 34.0
## How long the water takes to come up, how long the gravity is off, and how long the gold keeps coming.
const RISES := 2.0
const FLOATS := 2.6
const GOLD_FOR := 4.6
const FULL_AT := 3.1
## The runaway train: how many times it comes past, each quicker than the last, and when it comes off.
const PASSES: Array[float] = [0.0, 1.3, 2.1, 2.6]

var kind: Kind
var age := 0.0


func _init(machine: int) -> void:
	kind = machine as Kind


func lasts() -> float:
	return LASTS[kind]


func is_over() -> bool:
	return age >= lasts()


## How much faster the shelf goes.
func speed() -> float:
	match kind:
		Kind.DARK:
			return 2.6
		Kind.FLOOD:
			return 0.8
		Kind.FLOAT:
			return 0.0 if age < FLOATS else 1.7
		Kind.BOUGHT:
			return 1.0
		Kind.RUNAWAY:
			return 1.0 + minf(age, 2.6)
	return 1.7


func gravity() -> float:
	if kind == Kind.FLOAT and age < FLOATS:
		return -1.6
	if kind == Kind.FLOAT:
		return Tuning.GRAVITY * 1.4
	return Tuning.GRAVITY


## The top of the water in Treasure Cove.
func water() -> float:
	return lerpf(-0.9, FULL_AT, smoothstep(0.0, RISES, age))


## True once whatever was holding the coins has stopped.
func is_letting_go() -> bool:
	return age > (RISES if kind == Kind.FLOOD else FLOATS if kind == Kind.FLOAT else GOLD_FOR if kind == Kind.BOUGHT else PASSES[-1] if kind == Kind.RUNAWAY else 0.0)


## Which way a coin is being pushed, and how hard: a change of speed each second.
func push(coin: Coin) -> Vector3:
	var at := coin.now.origin
	if at.y < -0.5:
		return Vector3.ZERO
	if kind == Kind.FLOAT and not is_letting_go():
		# Each goes its own way, and none of them out through the glass.
		var lost := Vector3(sin(coin.luck * 40.0 + age), cos(coin.luck * 70.0) * 0.8, sin(coin.luck * 90.0 + age * 1.3))
		return lost * 5.0 + Vector3(0, -7.0 if at.y > 5.0 else 0.0, -9.0 if at.z > Tuning.BED_END - 1.0 else 0.0)
	if kind == Kind.FLOOD and at.y < water():
		var up := Tuning.GRAVITY * clampf(0.55 + (water() - at.y) * 0.4, 0.0, 1.05)
		var swirl := Vector3(sin(age * 2.0 + coin.luck * 9.0) * 5.0, 0, HARD * 0.85 if is_letting_go() else -3.0)
		return Vector3(0, up, 0) + swirl
	if kind == Kind.RUNAWAY and not is_letting_go():
		# Everything rattles, harder each time it comes past.
		return Vector3(sin(age * 47.0 + coin.luck * 60.0), absf(sin(age * 31.0 + coin.luck * 20.0)), 0.0) * age * 9.0
	return Vector3(0, 0, HARD) if is_letting_go() else Vector3.ZERO


## How many coins come down out of the works on this step.
func pours() -> int:
	if kind == Kind.BOUGHT:
		return 1 if age < GOLD_FOR else 0
	return 2 if is_letting_go() and age < lasts() - 0.4 else 0
