"""Reads the gardens out of the game, so the pictures and the rules can't disagree."""
import json
import re
from pathlib import Path

GARDENS = Path(__file__).resolve().parent.parent / "game" / "rules" / "gardens.gd"


def every():
    text = GARDENS.read_text()
    text = text[text.index("= [") + 2 :]
    text = re.sub(r",(\s*[\]}])", r"\1", text)
    return json.loads(text)


def name_of(kind, wide, high):
    return f"{kind}_{round(wide * 100)}_{round(high * 100)}"


def things(place):
    """Each thing in a garden: what it is, its name in the kit, its middle, how wide, how high and how far back."""
    for start, end, high, kind in place["solid"]:
        yield kind, name_of(kind, end - start, high), (start + end) / 2, end - start, high, 0.0
    for start, end, high, kind, back in place["ledge"]:
        yield kind, name_of(kind, end - start, high), (start + end) / 2, end - start, high, back
