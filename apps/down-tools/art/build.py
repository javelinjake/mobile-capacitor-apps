"""Makes the models the game draws: python build.py [people crew bits above places ...]

Needs Python 3.11+ with `bpy` and `numpy` (pip install bpy numpy). See README.md.
"""
import sys

import above
import bits
import crew
import people
import places
from packing import Box

FILES = {"people": people, "crew": crew, "bits": bits, "above": above, "places": places}

if __name__ == "__main__":
    for name in sys.argv[1:] or FILES:
        box = Box(name)
        FILES[name].make(box)
        box.write()
