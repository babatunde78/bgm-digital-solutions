import sys
from pathlib import Path

import pypdfium2


for source in Path(sys.argv[1]).glob("*.pdf"):
    with pypdfium2.PdfDocument(source) as document:
        page = document[0]
        page.render(scale=1.5).to_pil().save(source.with_suffix(".png"))
        page.close()
