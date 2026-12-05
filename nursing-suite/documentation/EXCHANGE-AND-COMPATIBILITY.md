# Exchange, recovery and compatibility

The foundation exchange envelope contains a schema name, an integer version and a record array. Version 1 accepts the following fields.

| Field | Format | Meaning |
| --- | --- | --- |
| `id` | Lowercase canonical UUID | Stable record identifier |
| `date` | ISO calendar date, YYYY-MM-DD | Record date |

Use `shared.exchange.read` and `write` for JSON import and export in Python. Import rejects unknown versions, invalid dates and duplicate IDs. `merge` keeps existing order, skips identical records and rejects conflicting values for a matching ID. Callers own migration to future schemas. The foundation workbook seeds its table from JSON at build time. JSON exchange and backup functions run in Python.

Use `backup(source, directory)` for a uniquely named, validated snapshot. Restore by reading the snapshot and writing to a new file before replacing an active copy. Writes replace the destination atomically. Coordinate writes through one operator or process to avoid lost updates. To back up workbook changes, save a dated copy with Excel.

The target is Microsoft 365 or Excel 2021 and later on Windows. Mac, web and mobile editions require separate compatibility checks. Workbook layout and navigation use worksheet settings. The foundation does not change application-wide Excel settings during normal use.

Keep real patient identifiers out of the suite. Use local storage permissions and encryption appropriate to the data. Worksheet protection controls editing and does not provide access control or encryption. If a future product requires VBA, distribute signed releases through a trusted channel and document publisher verification under the institution's macro policy.
