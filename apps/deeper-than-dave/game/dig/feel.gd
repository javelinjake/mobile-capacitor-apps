class_name Feel
## The numbers for how it feels in the hand: how he moves and how he digs. Money and depth are in rules/config.gd.

## He digs in a slice this far behind the cut face.
const LINE := -0.34
const TALL := 1.55
const WIDE := 0.24

const WALK := 2.1
const CLIMB := 1.9
const FALL := 13.0
const FALL_MOST := 11.0
## Falls further than this get a word out of him.
const OOF := 2.2
const STEP_UP := 0.42

const REACH := 1.45
const CHEST := 0.85
## Seconds a spadeful takes.
const SPADEFUL := 0.30
const SPADE_WIDE := 0.36
const SPADE_WIDER := 0.012
const SPADE_WIDEST := 0.52
## How much bigger the hole is front to back than side to side.
const BACK := 0.50
## How far round a find has to be clear before it comes out.
const FREE := 0.72
## How long he hangs on up a wall after you've let go.
const GRIP := 3.0
