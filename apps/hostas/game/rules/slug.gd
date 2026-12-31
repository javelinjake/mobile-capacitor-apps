class_name Slug
extends RefCounted
## One slug or snail, and what it's up to.

enum Doing { CRAWL, EAT, HELD, THIRSTY, HIDING, TURNED, UNDER, LEAVING }

var kind: StringName
## Copied from Kinds, because they're read thirty times a second.
var speed: float
var bite: float
var big: float
var throws: float
var far: float
var at: Vector2
## Where it was a step ago, for drawing it part way between.
var before: Vector2
var dir := Vector2.UP
var doing := Doing.CRAWL
## The plant it's after, or -1. A lettuce is in `lettuce` instead.
var plant := -1
var lettuce: Placed
## The beer or grapefruit it can smell.
var after: Placed
## The last plant with copper round it that turned it away.
var snub := -1
## It got over the copper round the plant it's after.
var past := false
## Seconds left of being turned away, digging, or a leopard slug's dinner.
var wait := 0.0
## Its own way of wandering.
var wobble := 0.0
## It's been flung and come back.
var back := false


func _init(new_kind: StringName, start: Vector2) -> void:
	kind = new_kind
	for fact: String in ["speed", "bite", "big", "throws", "far"]:
		set(fact, Kinds.ALL[kind][fact])
	at = start
	before = start


func can_be_caught() -> bool:
	return doing != Doing.HELD and doing != Doing.UNDER
