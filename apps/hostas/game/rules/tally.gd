class_name Tally
extends RefCounted
## What happened in one night, for the morning.

var flung := 0
## Those that won't be back.
var gone := 0
var furthest := 0.0
var drunk := 0
var hidden := 0
var hedgehog := 0
var leopard := 0
var frog := 0
var ducks := 0
var greenhouses := 0
## What the cuttings sold for.
var took := 0

const FIELDS: Array[String] = ["flung", "gone", "furthest", "drunk", "hidden", "hedgehog", "leopard", "frog", "ducks", "greenhouses", "took"]


func to_save() -> Dictionary:
	var kept := {}
	for field in FIELDS:
		kept[field] = get(field)
	return kept


static func from_save(kept: Dictionary) -> Tally:
	var made := Tally.new()
	for field in FIELDS:
		made.set(field, Kept.number(kept, field))
	return made
