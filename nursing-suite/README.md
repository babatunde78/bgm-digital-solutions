# BGM Nursing and Healthcare Education Software Suite

The foundation is a macro-free Excel reference application. It provides a reusable workbook shell, record exchange, duplicate and conflict handling, backups, and a printable report. The reference records contain a UUID and calendar date. Product schemas will define their own educational fields.

## Build and test

Run from this directory with Python 3.11 or later and the dependency in `requirements.txt` installed.

```powershell
py -B -m unittest discover -s tests
py -B -m apps.foundation
powershell -NoProfile -File scripts/verify-excel.ps1
```

The build writes `foundation-blank.xlsx` and `foundation-demo.xlsx` to the repository's private `.product-work/nursing-suite/0.1.0/` directory. Rebuilding replaces the two generated files. Store working data in a separate copy. Once generated, the workbook runs offline in Excel. The PowerShell check requires desktop Excel on Windows.

## Project structure

| Path | Responsibility |
| --- | --- |
| `apps/` | Application build entry points |
| `shared/` | Workbook layout, reporting and exchange |
| `config/` | Brand, palette and suite version |
| `schemas/` | Versioned exchange contracts |
| `demo/` | Synthetic examples |
| `scripts/` and `tests/` | Native verification and repeatable Python checks |
| `documentation/` | Data contracts and release guidance |
| `data/` | Reserved for product-owned fixtures when a product requires them |
| `assets/` | Reserved for product assets and captured application screenshots |
| `vba/` | Reserved for modules when desktop automation requires them |
| `releases/` | Reserved for source release manifests. Buyer packages go under `.product-work/`. |

Open Home and select Records, Report, Settings or Help from the sidebar. Records has standard Excel table filters. Open Report and use Excel's print or PDF export command for the summary.

## Prompt 1 · Nursing Mathematics and Dosage Calculation Mastery Centre

From the suite directory, run the following steps. Rendering the Excel previews requires `pypdfium2` and Pillow in the build environment.

```powershell
py -B -m unittest discover -s tests
py -B -m apps.mastery
powershell -NoProfile -File scripts/verify-mastery.ps1 -Capture
py -B scripts/render-mastery.py ../.product-work/nursing-mathematics-mastery/0.1.1
py -B -m apps.mastery --package
```

See [the user manual](documentation/mastery/USER-MANUAL.md) for edition differences and operating limits.
