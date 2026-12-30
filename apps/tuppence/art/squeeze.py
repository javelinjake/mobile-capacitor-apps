"""How each picture is packed into the app: python squeeze.py, then import the project again.

The big ones are squeezed the way a photo is, which can't be seen on a phone and takes the app from 48 MB
to something you'd download on a train. Anything with a hard edge that's looked at closely, or that a
shader reads numbers out of, is kept exactly as it was drawn. Run it after adding a picture: Godot writes
the .import file the first time it sees one, and this changes the lines that matter.

Pictures on something solid also carry smaller copies of themselves, for when they're drawn small. Without
them every coin is a mess of specks that crawl as it moves. Godot leaves them out of a new picture, so
they're put in here.

The shapes leave out what this game never uses: a second copy for casting shadows, and the directions a
bumpy surface would need."""
import re

from kit import GAME

ART = GAME / "art"
# How good, out of 1. Anything not here is kept exact. Not coins.png: it says which way the metal leans, and
# squeezed it looks like a stain.
QUALITY = {"cabinet.png": 0.90, "props.png": 0.92, "late.png": 0.92, "title.png": 0.90, "dad.png": 0.90, "dad_empty.png": 0.90, "bag.png": 0.90, "card.png": 0.85, "duck.png": 0.90, "tins.png": 0.90, "duck_card.png": 0.85, "tin_card.png": 0.85, "lucky_2p.png": 0.92}
PRIZES = 0.92
# Drawn flat on the screen, or numbers for a shader, so no smaller copies.
FLAT = {"coin.png", "shine.png", "card.png", "duck.png", "tins.png", "duck_card.png", "tin_card.png"}

done = 0
for path in sorted(ART.rglob("*.png")):
    note = path.with_name(path.name + ".import")
    if not note.exists():
        print("not imported yet:", path.relative_to(ART))
        continue
    good = PRIZES if path.parent.name == "prizes" and not path.stem.endswith("_icon") else QUALITY.get(path.name)
    text = note.read_text()
    text = re.sub(r"compress/mode=\d", f"compress/mode={1 if good else 0}", text)
    if good:
        text = re.sub(r"compress/lossy_quality=[\d.]+", f"compress/lossy_quality={good}", text)
    # Everything in a machine's own folder is on the machine.
    if path.parent != ART and path.parent.name != "prizes" and path.name not in FLAT:
        text = text.replace("mipmaps/generate=false", "mipmaps/generate=true")
    done += text != note.read_text()
    note.write_text(text)
for note in sorted(ART.rglob("*.glb.import")):
    text = note.read_text()
    slim = text
    for extra in ("meshes/ensure_tangents", "meshes/create_shadow_meshes", "animation/import"):
        slim = slim.replace(f"{extra}=true", f"{extra}=false")
    done += slim != text
    note.write_text(slim)
print("changed", done)
