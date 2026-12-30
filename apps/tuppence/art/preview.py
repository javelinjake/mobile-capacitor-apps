"""A quick look at the cabinet: python preview.py out.png [percent] [samples]"""
import sys

from kit import *
import cabinet

fresh()
cabinet.build()
cabinet.build_magnet()
cabinet.build_guards()
eye(CAMERA_WIDE, 1080, 2340, int(sys.argv[2]) if len(sys.argv) > 2 else 25)
render(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 24)
