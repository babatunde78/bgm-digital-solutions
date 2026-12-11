import tempfile
import unittest
from datetime import date
from pathlib import Path

from openpyxl import load_workbook

from shared.exchange import backup, merge, read, write
from shared.workbook import build


FIRST = {"id": "ca3f7f7a-77da-4d6e-888a-d77a95bec3fb", "date": "2026-01-01"}
SECOND = {"id": "54890f47-65b6-485e-84b0-669c13d18cec", "date": "2026-02-01"}


class FoundationTests(unittest.TestCase):
    def test_exchange_and_backup_round_trip(self):
        with tempfile.TemporaryDirectory() as directory:
            original = Path(directory) / "records.json"
            write(original, [FIRST])
            copy = backup(original, Path(directory) / "backup")
            write(original, [SECOND])
            self.assertEqual(read(copy), [FIRST])
            self.assertEqual(read(original), [SECOND])

    def test_merge_is_idempotent_and_preserves_order(self):
        self.assertEqual(merge([FIRST], [SECOND, FIRST]), [FIRST, SECOND])

    def test_merge_rejects_conflicting_ids(self):
        with self.assertRaisesRegex(ValueError, "Conflict"):
            merge([FIRST], [{**FIRST, "date": SECOND["date"]}])

    def test_exchange_rejects_duplicate_ids_invalid_dates_extra_fields_and_unknown_versions(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "records.json"
            for rows in ([FIRST, FIRST], [{**FIRST, "date": "2026-02-30"}], [{**FIRST, "name": "Example"}]):
                with self.subTest(rows=rows), self.assertRaises(ValueError):
                    write(path, rows)
            path.write_text('{"schema":"bgm.foundation-records","version":2,"records":[]}', encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "schema or version"):
                read(path)

    def test_workbook_navigation_table_report_and_editions(self):
        with tempfile.TemporaryDirectory() as directory:
            for rows in ([], [FIRST, SECOND]):
                with self.subTest(rows=rows):
                    path = Path(directory) / "foundation.xlsx"
                    build(path, rows)
                    with path.open("rb") as stream:
                        book = load_workbook(stream)
                    self.assertEqual(book.sheetnames, ["Home", "Records", "Report", "Settings", "Help"])
                    for sheet in book:
                        self.assertFalse(sheet.sheet_view.showGridLines)
                        self.assertEqual(sheet["B6"].hyperlink.location, "'Home'!C2")
                    self.assertEqual(book["Home"]["E8"].value, "=COUNTA(FoundationRecords[Record ID])")
                    self.assertTrue(book["Report"].print_area)
                    self.assertIn("FoundationRecords", book["Records"].tables)
                    first_date = book["Records"]["F6"].value
                    self.assertEqual(first_date.date() if first_date else None, date(2026, 1, 1) if rows else None)
