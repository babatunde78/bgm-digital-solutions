# Data dictionary

| Field | Meaning |
| --- | --- |
| Question ID | Versioned template key, difficulty and variant index. Stable within a build version. |
| Seed | Session setting used to select the starting topic and variant indices. |
| First answer and unit | The learner's initial numeric value and unit label, or an A–D response. |
| Retry answer and unit | Optional later response. First-attempt history remains in the first response cells. |
| Seconds | Optional measured response time. Only scored first responses contribute to study time. |
| Bookmark | Yes or No indicator for Excel filtering. |
| Start and finish | Local Excel date/time values. Diagnostic and timed feedback becomes visible after a valid finish. |
| Learner code | Pseudonymous text identifier supplied by the institution. |
| Cohort | Text grouping code used for cohort reporting. |
| Session | Student session label. Together with learner code, cohort and date, identifies a tutor import row. |
| Date | Calendar date taken from the student's session start. |
| Attempted | Number of scorable first attempts. |
| First correct | Number of initially correct answers. |
| Status | Accepted, Incomplete, Invalid, or Duplicate after tutor import checks. |

Default scoring rounds with ties away from zero. Supported alternate units include grams and milligrams, litres and millilitres, hours and minutes, L/h and mL/h, g/L and mg/mL, and proportions and percentages. A unit with incompatible dimensions is reported separately. A compatible alternate unit entered with the unconverted expected number receives Unit conversion feedback. A response matching the unrounded value when the required rounded value differs receives Rounding feedback.
