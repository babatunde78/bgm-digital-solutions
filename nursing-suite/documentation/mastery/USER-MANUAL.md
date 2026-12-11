# Nursing Mathematics and Dosage Calculation Mastery Centre

BGM Digital Solutions · Version 0.1.0 · Internal review edition

Use these fictional scenarios for supervised or independent maths practice. For patient care, follow the institution's approved procedures and qualified clinical guidance.

## Student editions

Student Basic has four session slots and topic summaries. Student Professional has eight, plus timed-test mode, weekly trends, first-attempt error counts and difficulty charts. Each slot supports up to 24 questions. A workbook copy stores responses and settings locally. Save a dated copy before reusing a slot or changing settings for a completed session.

| Control | How it works |
| --- | --- |
| Seed | A nonnegative whole number selects from a versioned bank of 64 variations per topic and difficulty. Same edition version, seed, difficulty, topic and count reproduce the same questions. The bank is finite, so different seeds can select overlapping questions. |
| Difficulty | 1 uses smaller input ranges, 2 expands them, and 3 uses the broadest range. |
| Topic | Select one topic for focused study. Mixed rotates through the topics, with the seed setting the starting topic. |
| Count | Choose 1–24. Use 18 for a mixed diagnostic covering every template once. |
| Rounding | By default use the places specified on each question. A session override sets a common precision. Enter numerical answers in the requested unit or a supported compatible unit. |
| Tolerance | Sets the permitted absolute difference after converting to the requested unit, in that unit. A setting of zero allows only the expected rounded value, apart from floating-point representation. |
| Practice | View immediate feedback and worked solutions after entering your first response. |
| Diagnostic | Use Mixed with 18 questions. Enter a start date/time and a finish date/time to reveal feedback and work through topics that need review. |
| Timed | In Professional, enter a start date/time and duration. Press F9 to refresh the countdown. Enter finish date/time to record elapsed minutes and whether you finished within the limit. This is a self-timed exercise. Excel does not lock answers at expiry. |

Use the **First answer** and **Unit** columns for your original response. Once graded, keep the first response and enter corrections in **Retry answer** and **Retry unit**. The latest graded response contributes to overall accuracy. The first response contributes to first-attempt accuracy. Use Excel's filter on First feedback to find incorrect responses. Mark **Bookmark** as Yes and use its filter to revisit marked questions. In Professional, scroll right to see all of the working columns. Enter measured response time in **Seconds** if you want timing statistics.

**Progress** shows first-attempt counts and rates. Settings sets the minimum sample and the accuracy required before a topic can show Mastered. Filter for Revise and select a listed topic in the next unused session. Set an examination date to see the countdown. Recent improvement compares the two most recent calendar weeks when both contain dated attempts.

**Export** provides the same six columns as Tutor Results. Enter a learner code and cohort code, and complete the session date and first attempts. Copy populated rows and use Paste Special → Values in Tutor Results. Use anonymous codes and keep the learner-to-code mapping separately under institutional controls.

## Tutor edition

Select **Exam Paper** to produce a paper from the reviewed catalogue of templates. Select **Answer Key** for the matching answer, unit and calculation method. Record local review notes on **Templates**. Formula definitions and numerical parameter ranges are maintained in the Python source and incorporated at build time.

Preview print output before distribution. The default paper print area holds 24 rows. Select through the last question and choose Print Selection for a shorter paper. Distribute the paper separately from the answer key and tutor workbook.

Paste student export rows into the first empty row of **Results**, columns E–J. Leave column K intact. Check Status before interpreting Home totals. Valid first entries are accepted. Incomplete, invalid, and repeated learner/cohort/session/date rows are excluded. Use a cohort code in Home to filter the summary, or leave the filter blank for all cohorts. Each Tutor copy accepts up to 200 prepared result rows.

## Backup and support

Keep your original blank file and use Excel's Save As for dated copies. Open a backup as a new file to recover prior entries. Reset a demonstration by reopening a fresh demo copy from the ZIP.

Keep workbooks in a restricted local folder and follow applicable institutional privacy rules. Workbook tabs and hidden sheets provide organisation. They do not secure answer keys or support proctored examinations.

Limit access to the responsible educator and keep assessment records only for the institution's approved retention period. Keep the code-to-student list separate and protect backup copies as you would the original records. [Nigeria Data Protection Act 2023, section 24](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf#page=16)

Contact BGM Digital Solutions at bgmsolutionsdigital@gmail.com.
