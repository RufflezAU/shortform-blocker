#!/usr/bin/env python3
"""Build script for ShortForm Blocker (Firefox).

Pure-Python fallback that packages the extension into a .zip/.xpi without
requiring Node.js or web-ext. Produces the same file set as `web-ext build`.

Usage:
    python3 build.py            # creates shortform-blocker-source-built.zip
    python3 build.py --out X    # custom output name
"""
import argparse
import os
import sys
import zipfile

EXCLUDE_DIRS = {"web-ext-artifacts", "node_modules", ".git"}
EXCLUDE_EXT = {".py"}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="shortform-blocker-built.xpi")
    args = ap.parse_args()

    root = os.path.dirname(os.path.abspath(__file__))
    out_path = os.path.join(root, args.out)
    if os.path.exists(out_path):
        os.remove(out_path)

    count = 0
    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
        for dirpath, dirs, files in os.walk(root):
            dirs[:] = sorted(d for d in dirs if d not in EXCLUDE_DIRS)
            for fn in sorted(files):
                if os.path.splitext(fn)[1] in EXCLUDE_EXT:
                    continue
                full = os.path.join(dirpath, fn)
                arc = os.path.relpath(full, root).replace(os.sep, "/")
                z.write(full, arc)
                count += 1

    print(f"Built {out_path} ({count} files)")
    print("This zip is equivalent to the web-ext build output.")

if __name__ == "__main__":
    main()
