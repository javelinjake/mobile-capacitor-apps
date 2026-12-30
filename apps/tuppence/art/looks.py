"""What's different about each of the six machines: the colours, the words and the picture behind the pins."""

LOOKS = {
    "falls": {
        "name": "PENNY FALLS", "rules": "PLEASE DON’T BANG THE GLASS",
        "frame": "#B31F4C", "sign": "#8A1238", "stripe": "#FF9DB2", "paper": "#FFF4EC", "letters": "#FFE3A3",
        "bed": "#BFEDE8", "shelf": "#8FD8D2", "wall": "#1D7682", "gully": "#08262C", "chute": "#0F3A43",
        "ramp": "#E9B873", "left": "#FF8FB4", "right": "#8FD8FF", "around": "#FFD9E4", "scene": "pier",
    },
    "mile": {
        "name": "GOLDEN MILE", "rules": "NO REFUNDS. NOT EVEN YOU, KEITH",
        "frame": "#27378C", "sign": "#182463", "stripe": "#FFD66B", "paper": "#FFF9E8", "letters": "#FFE07A",
        "bed": "#FFE9BC", "shelf": "#FFD98A", "wall": "#4B2A86", "gully": "#120A30", "chute": "#1C1140",
        "ramp": "#7A5BC0", "left": "#FF7FD0", "right": "#FFD27A", "around": "#E3D9FF", "scene": "mile",
    },
    "cove": {
        "name": "TREASURE COVE", "rules": "DEAD MEN GET NO CHANGE",
        "frame": "#0F6B4F", "sign": "#084734", "stripe": "#9BDDC3", "paper": "#F3FBF4", "letters": "#FFE3A3",
        "bed": "#FAE9C4", "shelf": "#F0D49A", "wall": "#0F6E92", "gully": "#06202E", "chute": "#0A2F42",
        "ramp": "#F0D49A", "left": "#9BF0D0", "right": "#FFE2A0", "around": "#E6FFF6", "scene": "cove",
    },
    "space": {
        "name": "SPACE RACE", "rules": "NO FOOD, DRINK OR GRAVITY",
        "frame": "#5B3BC4", "sign": "#3C2391", "stripe": "#C9B6FF", "paper": "#F7F3FF", "letters": "#BFF4FF",
        "bed": "#E2E4FC", "shelf": "#C9CCF7", "wall": "#2C2580", "gully": "#070520", "chute": "#0B0828",
        "ramp": "#B9B4DC", "pins": False, "left": "#B08CFF", "right": "#7FF0FF", "around": "#DDD6FF", "scene": "space",
    },
    "big": {
        "name": "THE BIG TUPPENCE", "rules": "NAN IS WATCHING",
        "frame": "#A32018", "sign": "#74110B", "stripe": "#FFC46B", "paper": "#FFF6E9", "letters": "#FFE3A3",
        "bed": "#F6E2D2", "shelf": "#F2C6A4", "wall": "#8E3A1C", "gully": "#1C0803", "chute": "#2C0E05",
        "ramp": "#C98B4E", "left": "#FFB070", "right": "#FFD890", "around": "#FFE6CC", "scene": "hall", "halves": ("THE BIG", "TUPPENCE"),
    },
    "ghost": {
        "name": "GHOST TRAIN", "rules": "ARMS INSIDE. BOTH OF THEM",
        "frame": "#343A46", "sign": "#171B24", "stripe": "#B9E583", "paper": "#F7F8EA", "letters": "#C6F76A",
        "bed": "#D6E4DA", "shelf": "#A6C9B2", "wall": "#45306E", "gully": "#08060E", "chute": "#130C20",
        "ramp": "#7A6FA0", "left": "#A8FF8A", "right": "#FFB06A", "around": "#DFEBDC", "scene": "haunted",
    },
}
ORDER = list(LOOKS)
