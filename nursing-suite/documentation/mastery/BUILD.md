# Build from source

The review ZIP includes the Python source under `source/`. Run these commands from that directory with Python 3.11 or later. Skip the install command if the pinned openpyxl version is already available.

```powershell
py -m pip install -r requirements.txt
py -B -m unittest discover -s tests
py -B -m apps.mastery
```

The workbooks are written to `.product-work/nursing-mathematics-mastery/0.1.1/` alongside the source directory. The version, topic ranges, and seeded question selection are defined in `apps/mastery.py` and `apps/mastery_math.py`. Demo session dates and exam countdown dates use the build day. Core workbook exercise selection and scoring run locally.

Native verification requires Windows desktop Excel. Run `scripts/verify-mastery.ps1 -Capture` from an authorized PowerShell session. Optionally install pypdfium2 and Pillow to regenerate the PNG previews from the Excel PDF exports with `scripts/render-mastery.py`. The original repository contains the complete release assembly procedure.
