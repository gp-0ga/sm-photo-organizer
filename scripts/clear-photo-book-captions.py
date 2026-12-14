"""Clear old photograph captions from the supplied photo album template."""

import re
import sys
import zipfile


CELL = re.compile(rb'<c\b(?![^>]*\/>)\s+[^>]*\br="([A-Z]+)(\d+)"[^>]*>.*?</c>', re.DOTALL)


def clear_caption(match):
    column = match.group(1)
    row = int(match.group(2))
    caption = column in (b'D', b'H') and (row - 19) % 56 in (0, 17, 34)
    header = (column, (row - 1) % 56) in ((b'J', 0), (b'H', 1), (b'K', 2))
    if not caption and not header:
        return match.group()
    cell = match.group()
    cell = re.sub(rb'<v>.*?</v>', b'', cell, flags=re.DOTALL)
    cell = re.sub(rb'<is>.*?</is>', b'', cell, flags=re.DOTALL)
    return cell


source, destination = sys.argv[1:3]
with zipfile.ZipFile(source) as original, zipfile.ZipFile(destination, 'w') as result:
    for entry in original.infolist():
        data = original.read(entry)
        if re.fullmatch(r'xl/worksheets/sheet\d+\.xml', entry.filename):
            data = CELL.sub(clear_caption, data)
        result.writestr(entry, data)
