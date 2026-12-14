"""Remove embedded photographs from an XLSX without rewriting its worksheets."""

import argparse
import re
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET


ANCHOR = re.compile(rb"<xdr:(oneCellAnchor|twoCellAnchor|absoluteAnchor)\b[^>]*>.*?</xdr:\1>", re.DOTALL)
REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"


def strip_photos(source: Path, destination: Path) -> int:
    photo_count = 0
    with zipfile.ZipFile(source) as original, zipfile.ZipFile(destination, "w") as result:
        for entry in original.infolist():
            name = entry.filename
            if name.startswith("xl/media/"):
                continue
            data = original.read(entry)
            if re.fullmatch(r"xl/drawings/drawing\d+\.xml", name):
                def remove_picture(match):
                    nonlocal photo_count
                    if b"<xdr:pic>" in match.group():
                        photo_count += 1
                        return b""
                    return match.group()

                data = ANCHOR.sub(remove_picture, data)
            elif re.fullmatch(r"xl/drawings/_rels/drawing\d+\.xml.rels", name):
                root = ET.fromstring(data)
                for relation in list(root):
                    if relation.get("Type", "").endswith("/image"):
                        root.remove(relation)
                data = ET.tostring(root, encoding="utf-8", xml_declaration=True)
            result.writestr(entry, data)
    return photo_count


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    if args.source.resolve() == args.destination.resolve():
        parser.error("入力ファイルと出力ファイルは別にしてください")
    print(f"Removed {strip_photos(args.source, args.destination)} photos")
