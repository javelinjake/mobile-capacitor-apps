# The models

Every model in the game is made by a script here and packed into `../app/public/models/*.bin`. Nothing is modelled by hand.

```bash
python -m venv .venv && .venv/bin/pip install bpy numpy pillow   # Blender as a Python module
.venv/bin/python build.py                                        # every model, or name some: build.py people crew
.venv/bin/python pictures.py && .venv/bin/python pictures.py join
.venv/bin/python portrait.py                                     # the man in the app's icon, then brand:build
```

| File | What it makes |
| --- | --- |
| `kit.py`, `packing.py` | The bench: shapes, paint and baked shade, then packing into one small file (corners in 16 bits, colour and shine per corner) |
| `people.py` | Him, Dave, Nan and Kev, in parts that move |
| `crew.py` | The mole, the dogs and the machines |
| `bits.py`, `places.py`, `above.py` | What comes out of the ground and holds the hole open; the places you break into; the garden and the Moon |
| `borrowed.py` | The sixty finds, the ten tools, some of the places and what sticks out of the walls. They were made for Deeper Than Dave (pull request 40): this runs its scripts and packs what they make, so it needs a checkout of that branch |
| `earth.py` | The two repeating pictures of soil that every layer is drawn with |
| `extras.py`, `pictures.py` | The pictures for the shop and the shelf, `../app/src/assets/pictures.webp` |
| `portrait.py` | The man in the icon, `../brand/digger.png` |
| `preview.py` | Looks at a model without the game |

`fonts/` has the lettering on the signs, Barlow Condensed (SIL Open Font License). `build/` holds renders and is not committed. Once Deeper Than Dave is merged, the two apps have a model bench each: `kit.py`
should then move to `tooling/` for both.
