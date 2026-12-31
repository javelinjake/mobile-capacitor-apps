"""Makes every find. python finds.py [name ...]"""
import multiprocessing
import sys

import kit
import finds_deep
import finds_middle
import finds_top

MODELS = {f.__name__: f for sheet in (finds_top, finds_middle, finds_deep) for f in sheet.ALL}


def make(name):
    kit.fresh()
    MODELS[name]()
    return name, kit.pack("find_" + name, 0.22, dark=0.75, fine=0.085)


if __name__ == "__main__":
    wanted = sys.argv[1:] or list(MODELS)
    with multiprocessing.Pool(4) as pool:
        for name, count in pool.imap_unordered(make, wanted):
            print(name, count)
    print(len(MODELS), "finds")
