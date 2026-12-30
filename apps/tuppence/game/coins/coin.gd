class_name Coin
extends RefCounted
## One coin or prize in the machine. The physics engine owns where it is; this holds what it is.

var id: int
var kind: Tuning.Kind
## Pence it pays when it falls off the front. Fixed when it is dropped.
var worth: float
## Which of the 30 prizes this is. Only for prizes.
var prize := 0
var body: RID
var before: Transform3D
var now: Transform3D
## Dad dropped it.
var by_dad := false
## It's had its turn at the machine's own trick: through a lamp, caught a star, dropped on time.
var done := false
## Seconds since it was dropped, and whether it has reached the pile yet.
var age := 0.0
var landed := false
## It has gone over the front and been paid for. It is still falling, out of sight.
var won := false
## Pence it did pay, once it has.
var paid := 0.0
## How fast it was going last step, to hear it hit something.
var going := Vector3.ZERO
var asleep := false
## A different number for each coin, so no two look quite the same.
var luck := 0.0
