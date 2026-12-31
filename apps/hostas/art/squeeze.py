"""How each picture's packed into the game: python squeeze.py, after the project's been imported once with the
new ones in, then import it again.

Pictures on something solid carry smaller copies of themselves, or they crawl with specks when they're drawn
small. The big ones are also packed the way the phone's graphics chip likes. Anything a shader reads numbers
out of is kept exact."""
import re

from shapes import ART

PACKED = re.compile(r"^(soil|grass|wood|brick|slab)")
EXACT_WITH_COPIES = re.compile(r"^(leaf|holes|skin|shell)")

done = 0
for path in sorted(ART.rglob("*.png")):
    note = path.with_name(path.name + ".import")
    if not note.exists():
        print("not imported yet:", path.name)
        continue
    text = note.read_text()
    packed = bool(PACKED.match(path.name))
    text = re.sub(r"compress/mode=\d", f"compress/mode={2 if packed else 0}", text)
    text = re.sub(r"mipmaps/generate=\w+", f"mipmaps/generate={'true' if packed or EXACT_WITH_COPIES.match(path.name) else 'false'}", text)
    text = re.sub(r"detect_3d/compress_to=\d", "detect_3d/compress_to=0", text)
    if text != note.read_text():
        note.write_text(text)
        done += 1
for note in sorted(ART.rglob("*.glb.import")):
    text = note.read_text()
    slim = text
    for extra in ("meshes/create_shadow_meshes", "meshes/generate_lods", "animation/import"):
        slim = slim.replace(f"{extra}=true", f"{extra}=false")
    if not note.name.startswith("plants"):
        slim = slim.replace("meshes/ensure_tangents=true", "meshes/ensure_tangents=false")
    if slim != text:
        note.write_text(slim)
        done += 1
print("changed", done)
