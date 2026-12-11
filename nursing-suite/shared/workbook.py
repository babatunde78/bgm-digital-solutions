import json
from datetime import date
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.hyperlink import Hyperlink
from openpyxl.worksheet.table import Table, TableStyleInfo

from shared.exchange import VERSION, validate


CONFIG = json.loads((Path(__file__).resolve().parents[1] / "config/suite.json").read_text(encoding="utf-8"))
PALETTE = CONFIG["palette"]


def paint(cell, foreground, background, size=11, bold=False):
    cell.font = Font(name="Calibri", size=size, color="FF" + PALETTE[foreground], bold=bold)
    cell.fill = PatternFill("solid", fgColor="FF" + PALETTE[background])
    cell.alignment = Alignment(vertical="center")


def shell(title, names, version, widths=(2, 17, 3, 3, 43, 20, 18, 18)):
    book = Workbook()
    book.active.title = names[0]
    for name in names[1:]:
        book.create_sheet(name)

    for sheet in book:
        sheet.sheet_view.showGridLines = False
        sheet.sheet_view.showRowColHeaders = False
        sheet.sheet_view.zoomScale = 90
        for column, width in zip("ABCDEFGH", widths):
            sheet.column_dimensions[column].width = width
        for row in sheet.iter_rows(min_row=2, max_row=17, min_col=2, max_col=8):
            sheet.row_dimensions[row[0].row].height = 22
            for cell in row:
                paint(cell, "navy", "workspace")
        for cell in sheet[2][1:8]:
            paint(cell, "card", "navy", 16, True)
        sheet["C2"] = f"{sheet.title}  |  {title}"
        sheet["E3"] = f'{CONFIG["brand"]}  ·  v{version}'
        for row, name in enumerate(book.sheetnames, 6):
            cell = sheet.cell(row, 2, name)
            cell.hyperlink = Hyperlink(ref=cell.coordinate, location=f"'{name}'!C2")
            paint(cell, "card", "emerald" if name == sheet.title else "navy", bold=True)
    return book


def build(path, rows):
    validate(rows)
    book = shell("Nursing Suite Foundation", ("Home", "Records", "Report", "Settings", "Help"), CONFIG["version"])

    records = book["Records"]
    records.freeze_panes = "E6"
    records["E5"], records["F5"] = "Record ID", "Record date"
    for index, row in enumerate(rows, 6):
        records.cell(index, 5, row["id"])
        cell = records.cell(index, 6, date.fromisoformat(row["date"]))
        cell.number_format = "yyyy-mm-dd"
    table = Table(displayName="FoundationRecords", ref=f"E5:F{max(6, 5 + len(rows))}")
    table.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True)
    records.add_table(table)

    home = book["Home"]
    home["E7"], home["E8"] = "Total records", "=COUNTA(FoundationRecords[Record ID])"
    paint(home["E8"], "blue", "card", 24, True)
    home.row_dimensions[8].height = 38
    home["E11"] = "Open Records to filter the sample table."
    report = book["Report"]
    report["E5"], report["F5"] = "Metric", "Value"
    report["E6"], report["F6"] = "Total records", "=Home!E8"
    report.print_area = "C2:H8"
    report.page_setup.orientation = "landscape"
    report.page_setup.fitToWidth = 1
    report.page_setup.fitToHeight = 1
    report.sheet_properties.pageSetUpPr.fitToPage = True
    settings = book["Settings"]
    settings["E5"], settings["F5"] = "Exchange schema version", VERSION
    book.properties.subject = "Demonstration" if rows else "Blank"
    settings["E6"], settings["F6"] = "Edition", book.properties.subject
    help_sheet = book["Help"]
    help_sheet["E6"] = "This workbook demonstrates the suite layout."
    help_sheet["E7"] = "Use Records to filter by ID or date."
    help_sheet["E8"] = "Use Report to preview or print the summary."
    help_sheet["E9"] = "Support  ·  " + CONFIG["email"]
    path.parent.mkdir(parents=True, exist_ok=True)
    book.save(path)
