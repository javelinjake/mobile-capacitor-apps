class_name Pose
extends RefCounted
## How somebody's standing, in their own space: feet at nought, looking along z, their left hand at plus x.

const TALL := 0.60

var hip := Vector3(0, TALL, 0)
var lean := Vector3.ZERO
var head := Vector3.ZERO
## Left then right.
var feet: Array[Vector3] = [Vector3(0.10, 0, 0.02), Vector3(-0.10, 0, 0.02)]
var toes: Array[float] = [0.0, 0.0]
var hands: Array[Vector3] = [Vector3(0.30, 0.52, 0.06), Vector3(-0.30, 0.52, 0.06)]
## 1 when that hand's on the tool. (It's called a spade in here whatever it is. He'd call it one too.)
var grip: Array[float] = [0.0, 0.0]
## Where on the tool each hand goes, from the point up, and how far to the side.
var holds: Array[float] = [0.50, 0.975]
var spans: Array[float] = [0.0, 0.0]
var spade := Transform3D(Basis(), Vector3(-0.42, 0.0, 0.16))
var squash := 0.0
## -1 shut tight, 0 as usual, 1 wide open.
var eyes := 0.0
var mouth := 0


func copy(from: Pose) -> void:
	hip = from.hip
	lean = from.lean
	head = from.head
	squash = from.squash
	eyes = from.eyes
	mouth = from.mouth
	spade = from.spade
	for n in 2:
		feet[n] = from.feet[n]
		toes[n] = from.toes[n]
		hands[n] = from.hands[n]
		grip[n] = from.grip[n]
		holds[n] = from.holds[n]
		spans[n] = from.spans[n]


## Move a bit of the way towards another.
func ease(to: Pose, much: float) -> void:
	hip = hip.lerp(to.hip, much)
	lean = lean.lerp(to.lean, much)
	head = head.lerp(to.head, much)
	squash = lerpf(squash, to.squash, much)
	eyes = lerpf(eyes, to.eyes, much)
	mouth = to.mouth
	spade = Transform3D(Basis(spade.basis.get_rotation_quaternion().slerp(to.spade.basis.get_rotation_quaternion(), much)), spade.origin.lerp(to.spade.origin, much))
	for n in 2:
		feet[n] = feet[n].lerp(to.feet[n], much)
		toes[n] = lerpf(toes[n], to.toes[n], much)
		hands[n] = hands[n].lerp(to.hands[n], much)
		grip[n] = lerpf(grip[n], to.grip[n], much)
		holds[n] = lerpf(holds[n], to.holds[n], much)
		spans[n] = lerpf(spans[n], to.spans[n], much)
