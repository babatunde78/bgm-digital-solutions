from pathlib import Path

from shared.exchange import read
from shared.workbook import CONFIG, build


SUITE = Path(__file__).resolve().parents[1]


def main():
    output = SUITE.parent / ".product-work/nursing-suite" / CONFIG["version"]
    build(output / "foundation-blank.xlsx", [])
    build(output / "foundation-demo.xlsx", read(SUITE / "demo/foundation.json"))
    print(output)


if __name__ == "__main__":
    main()
