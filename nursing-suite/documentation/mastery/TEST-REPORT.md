# Test report

## Mathematical and workbook checks

The Python test suite passed ten checks. These include independent expected values for all 18 worked templates, repeatability of seeded question generation, valid notation and scenario values, distinct multiple-choice answers, invalid generation parameters and scoring classifications. Shared tests cover exchange round-trips, duplicate IDs, conflicts, invalid dates, unknown schema versions and preservation of the foundation workbook layout.

## Desktop Excel acceptance

Excel desktop for Windows reported version 16.0. The verification script opened each of the six workbooks read-only, recalculated, and tested the following paths.

| Path | Acceptance |
| --- | --- |
| Basic blank and demo | Dashboard counts, seeded question identity, incompatible-unit feedback, multiple-choice scoring, and Lessons navigation |
| Professional blank and demo | Student checks plus hidden timed-test feedback and timed completion status |
| Tutor blank and demo | Generated paper and answer-key agreement, count bounds, and Lessons navigation |
| Tutor demo imports | Overall and filtered cohort totals, duplicate detection, and exclusion of the duplicate from analytics |
| Visual evidence | Excel-generated dashboard and paper print previews, rendered as PNG |

The verification covered the workbook flows above, a synthetic exercise set and the installed Excel runtime. The owner confirmed qualified nursing review completed on 5 December 2026. Separate Excel 2021, Mac, browser and mobile acceptance is pending. The current timing mechanism uses manually recorded timestamps and a recalculation-based countdown. Tutor template notes are editable in Excel. Changes to the scored template formulas require rebuilding from source.
