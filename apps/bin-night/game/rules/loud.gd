class_name Loud
## How loud everything is: landing on it, and each few steps along it. Sneaking's a tenth as loud, and a hard
## landing's louder than a soft one.

const LAND: Dictionary[StringName, float] = {
	&"grass": 3.0, &"path": 6.0, &"gravel": 16.0, &"water": 46.0, &"deck": 18.0, &"puddle": 40.0,
	&"cans": 34.0, &"fence": 9.0, &"crate": 8.0, &"bin": 30.0, &"butt": 12.0, &"shed": 22.0, &"kennel": 26.0,
	&"trampoline": 14.0, &"roof": 12.0, &"stone": 5.0, &"plank": 20.0, &"step": 6.0, &"greenhouse": 26.0,
	&"playhouse": 16.0, &"planter": 4.0, &"skip": 26.0, &"pallet": 8.0, &"mixer": 24.0, &"bath": 20.0,
	&"car": 24.0, &"table": 12.0, &"speaker": 10.0, &"birdtable": 8.0, &"tub": 12.0, &"gazebo": 6.0, &"barbecue": 24.0,
	&"sofa": 3.0, &"pergola": 12.0, &"coop": 18.0, &"bale": 4.0, &"parasol": 7.0, &"rock": 5.0, &"logs": 7.0,
	&"bridge": 14.0, &"statue": 6.0,
}
const STEP: Dictionary[StringName, float] = {
	&"grass": 0.5, &"path": 1.1, &"gravel": 6.5, &"water": 9.0, &"deck": 5.0, &"puddle": 12.0, &"cans": 9.0,
	&"fence": 1.6, &"crate": 1.5, &"bin": 5.0, &"butt": 2.0, &"shed": 4.5, &"kennel": 5.0, &"trampoline": 2.0,
	&"roof": 3.0, &"stone": 1.0, &"plank": 5.0, &"step": 1.1, &"greenhouse": 5.0, &"playhouse": 4.0,
	&"planter": 0.8, &"skip": 5.0, &"pallet": 1.5, &"mixer": 5.0, &"bath": 5.0, &"car": 5.0, &"table": 2.0,
	&"speaker": 2.0, &"birdtable": 2.0, &"tub": 2.5, &"gazebo": 1.5, &"barbecue": 5.0, &"sofa": 0.5, &"pergola": 3.0,
	&"coop": 4.0, &"bale": 0.5, &"parasol": 1.5, &"rock": 1.0, &"logs": 1.5, &"bridge": 4.0, &"statue": 1.0,
}
const CAT := 42.0
## Louder than the bins.
const HEN := 64.0
const BRICK := 72.0
## Where a dog wakes up, and the bar goes red.
const WAKE := 60.0
## Loud enough for somebody to get out of bed.
const UP := 88.0
## She's only nodded off.
const STIR := 40.0
## Rain covers anything quieter than this.
const DRIP := 12.0
