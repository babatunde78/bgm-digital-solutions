from argparse import ArgumentParser
from datetime import date, timedelta
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.chart.data_source import AxDataSource, StrRef
from openpyxl.utils import get_column_letter
from openpyxl.styles import Alignment
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.table import Table, TableStyleInfo

from apps.mastery_math import TOPICS, UNIT_FACTORS, generate, rounded
from shared.workbook import CONFIG, paint, shell


VERSION = "0.1.1"
TITLE = "Nursing Mathematics and Dosage Calculation Mastery Centre"
SLUG = "nursing-mathematics-mastery"
SUITE = Path(__file__).resolve().parents[1]
VARIATIONS = 64
MAX_QUESTIONS = 24
SESSION_FIRST = 9
SESSION_LAST = SESSION_FIRST + MAX_QUESTIONS - 1
EDITIONS = {"student-basic": 4, "student-professional": 8, "tutor": 0}
ERRORS = ("Correct", "Calculation", "Rounding", "Unit conversion", "Incompatible unit")


def headings(sheet, row, first, labels):
    for column, label in enumerate(labels, first):
        paint(sheet.cell(row, column, label), "card", "navy", bold=True)


def input_cells(sheet, address, kind=None, first=None, second=None):
    for row in sheet[address] if ":" in address else [(sheet[address],)]:
        for cell in row:
            paint(cell, "navy", "card")
    if kind:
        validation = DataValidation(type=kind, formula1=first, formula2=second, allow_blank=True,
                                    showErrorMessage=True, errorTitle="Invalid entry",
                                    error="Choose a listed value or enter a number within the stated range.")
        if second is not None:
            validation.operator = "between"
        sheet.add_data_validation(validation)
        validation.add(address)


def wrap(cell):
    cell.alignment = Alignment(wrap_text=True, vertical="center")


def print_layout(sheet, area):
    sheet.print_area = area
    sheet.page_setup.orientation = "landscape"
    sheet.page_setup.paperSize = sheet.PAPERSIZE_A4
    sheet.page_setup.fitToWidth, sheet.page_setup.fitToHeight = 1, 0
    sheet.sheet_properties.pageSetUpPr.fitToPage = True
    sheet.oddFooter.center.text = "BGM Digital Solutions | Educational simulation"


def make_bank(book):
    bank = book.create_sheet("Question Bank")
    bank.append(("Topic", "Prompt", "Unit", "Raw", "Places", "A", "B", "C", "D", "Correct option", "Solution", "ID"))
    for topic in TOPICS:
        for level in range(1, 4):
            for seed in range(VARIATIONS):
                question = generate(seed, topic.key, level)
                bank.append((topic.name, question.prompt, topic.unit, question.raw, topic.places,
                             *question.options, "ABCD"[question.correct_option], question.solution,
                             f"v1-{topic.key}-{level}-{seed:02}"))
    bank.sheet_state = "hidden"
    return bank.max_row


def lessons(book):
    sheet = book["Lessons"]
    sheet.column_dimensions["E"].width = 34
    sheet.column_dimensions["F"].width = 63
    sheet.column_dimensions["G"].width = 57
    sheet.column_dimensions["H"].width = 42
    headings(sheet, 6, 5, ("Topic", "Worked scenario", "Method and units", "Common mistake"))
    for row, topic in enumerate(TOPICS, 7):
        result = rounded(topic.calculate(*topic.example), topic.places)
        entries = (topic.name, topic.prompt.format(*topic.example),
                   f"{topic.method}\nAnswer: {result:g} {topic.unit}.", topic.mistake)
        sheet.row_dimensions[row].height = 60
        for column, entry in enumerate(entries, 5):
            wrap(sheet.cell(row, column, entry))
    sheet.freeze_panes = "E7"
    sheet.auto_filter.ref = f"E6:H{6 + len(TOPICS)}"
    print_layout(sheet, f"E3:H{6 + len(TOPICS)}")


def controls(sheet, *, student, pro, example=False):
    fields = (
        ("Seed", 14, "whole", "0", "2147483647"),
        ("Difficulty (1–3)", 2, "whole", "1", "3"),
        ("Topic", "Mixed", "list", "MasteryTopics", None),
        ("Count", 18, "whole", "1", str(MAX_QUESTIONS)),
        ("Format", "Numerical", "list", '"Numerical,Multiple choice"', None),
    )
    for column, (label, default, kind, first, second) in enumerate(fields, 5):
        sheet.cell(4, column, label)
        cell = sheet.cell(5, column, default)
        input_cells(sheet, cell.coordinate, kind, first, second)
    if not student:
        return
    student_fields = [
        ("Mode", "Practice", "list", '"Practice,Diagnostic,Timed"' if pro else '"Practice,Diagnostic"', None),
        ("Minutes", 20, "whole", "1", "240"),
        ("Tolerance", 0, "decimal", "0", "1"),
        ("Rounding override", None, "whole", "0", "6"),
        ("Start date/time", date.today() if example else None, None, None, None),
        ("Finish date/time", None, None, None, None),
    ]
    for column, (label, default, kind, first, second) in enumerate(student_fields, 10):
        sheet.cell(4, column, label)
        cell = sheet.cell(5, column, default)
        input_cells(sheet, cell.coordinate, kind, first, second)
        if column in (14, 15):
            cell.number_format = "yyyy-mm-dd hh:mm:ss"
    sheet["E6"] = "Keep this session's settings once you answer. Use a new session to change settings."
    sheet["E7"] = ('=IF(J5<>"Timed","",IF(NOT(ISNUMBER(N5)),"Enter start date/time",'
                   'IF(ISNUMBER(O5),IF(O5<N5,"Finish precedes start",IF((O5-N5)*1440<=K5+0.00000001,'
                   '"Finished within limit","Finished over time")),IF((NOW()-N5)*1440>K5,"Time expired",'
                   'TEXT(MAX(0,N5+K5/1440-NOW()),"[m]:ss")&" remaining on last calculation"))))')


def templates(book, tutor):
    sheet = book["Templates"]
    sheet.column_dimensions["E"].width = 44
    sheet.column_dimensions["F"].width = 22
    sheet.column_dimensions["G"].width = 70
    headings(sheet, 6, 5, ("Topic", "Default answer unit", "Tutor notes"))
    sheet["E7"] = "Mixed"
    for row, topic in enumerate(TOPICS, 8):
        sheet.cell(row, 5, topic.name)
        sheet.cell(row, 6, topic.unit)
    if tutor:
        input_cells(sheet, "G8:G25")
        sheet["E5"] = "Record local template review notes here. Scored definitions are versioned in source."
    else:
        sheet.sheet_state = "hidden"


def bank_index():
    topic = f'IF($G$5="Mixed",MOD(ROW()-{SESSION_FIRST}+$E$5,{len(TOPICS)})+1,MATCH($G$5,Templates!$E$8:$E$25,0))'
    return (f'IFERROR(IF(OR(COUNT($E$5:$F$5,$H$5)<>3,$E$5<0,$E$5>2147483647,INT($E$5)<>$E$5,'
            f'INT($F$5)<>$F$5,$F$5<1,$F$5>3,INT($H$5)<>$H$5,$H$5>{MAX_QUESTIONS},'
            f'ROW()-{SESSION_FIRST}>=$H$5),"",'
            f'({topic}-1)*{3*VARIATIONS}+($F$5-1)*{VARIATIONS}'
            f'+MOD($E$5+17*(ROW()-{SESSION_FIRST}),{VARIATIONS})+1),"")')


def bank_value(column, index, maximum):
    return f'INDEX(\'Question Bank\'!${column}$2:${column}${maximum},{index})'


def score_formula(row, retry=False):
    answer = f"L{row}" if retry else f"G{row}"
    unit = f"M{row}" if retry else f"H{row}"
    factor = f"AG{row}" if retry else f"AF{row}"
    expected, raw, option = (f"{column}{row}" for column in ("AC", "AB", "AD"))
    tolerance = "($L$5+0.0000000001)"
    first_missing = f'COUNTIF(AI{row},"Enter*")+COUNTBLANK(AI{row})>0' if retry else 'FALSE'
    return (f'=IF(OR(AZ{row}="",{answer}="",{first_missing}),"",IF($I$5="Multiple choice",'
            f'IF({answer}={option},"Correct",IF(OR({answer}="A",{answer}="B",{answer}="C",{answer}="D"),'
            '"Calculation","Enter A, B, C or D")),'
            f'IF(NOT(ISNUMBER({answer})),"Enter a number",IF({unit}="","Enter a unit",'
            f'IF({factor}=0,"Incompatible unit",IF(ABS({answer}*{factor}-{expected})<={tolerance},'
            f'"Correct",IF(AND({factor}<>1,ABS({answer}-{expected})<={tolerance}),"Unit conversion",'
            f'IF(ABS({answer}*{factor}-{raw})<={tolerance},"Rounding","Calculation"))))))))')


def student_session(sheet, maximum, pro, demo, index):
    widths = {"E": 39, "F": 65, "G": 16, "H": 15, "I": 23, "J": 14, "K": 13, "L": 15,
              "M": 17, "N": 24, "O": 67, "P": 18, "Q": 15, "R": 14, "S": 14, "T": 14}
    for column, width in widths.items():
        sheet.column_dimensions[column].width = width
    controls(sheet, student=True, pro=pro, example=demo and index == 1)
    headings(sheet, 8, 5, ("Topic", "Question", "First answer", "Unit", "First feedback", "Seconds",
                            "Bookmark", "Retry answer", "Retry unit", "Retry feedback", "Solution",
                            "Question ID", "A", "B", "C", "D"))
    for column in ("G", "L"):
        input_cells(sheet, f"{column}9:{column}{SESSION_LAST}")
    for column in ("H", "M"):
        input_cells(sheet, f"{column}9:{column}{SESSION_LAST}", "list", "MasteryUnits")
    input_cells(sheet, f"J9:J{SESSION_LAST}", "whole", "0", "86400")
    input_cells(sheet, f"K9:K{SESSION_LAST}", "list", '"Yes,No"')
    sheet.freeze_panes = "F9"
    sheet.auto_filter.ref = f"E8:T{SESSION_LAST}"
    sheet.column_dimensions.group("AA", "AZ", hidden=True)
    for row in range(SESSION_FIRST, SESSION_LAST + 1):
        sheet.row_dimensions[row].height = 72
        index_ref = f"$AZ{row}"
        sheet[index_ref] = "=" + bank_index()
        for target, source in {"E":"A", "F":"B", "P":"L", "AA":"C", "AB":"D", "AD":"J", "AH":"E",
                               "Q":"F", "R":"G", "S":"H", "T":"I"}.items():
            condition = f'{index_ref}=""'
            if target in "QRST":
                condition = f'OR({condition},$I$5<>"Multiple choice")'
            sheet[f"{target}{row}"] = f'=IF({condition},"",{bank_value(source, index_ref, maximum)})'
        sheet[f"AC{row}"] = f'=IF({index_ref}="","",ROUND(AB{row},IF(ISNUMBER($M$5),$M$5,AH{row})))'
        release = 'OR($J$5="Practice",AND(ISNUMBER($O$5),ISNUMBER($N$5),$O$5>=$N$5))'
        sheet[f"AI{row}"] = score_formula(row)
        sheet[f"AJ{row}"] = score_formula(row, retry=True)
        sheet[f"I{row}"] = f'=IF({release},AI{row},IF(G{row}="","","Recorded"))'
        sheet[f"N{row}"] = f'=IF({release},AJ{row},"")'
        for target, unit in (("AF", "H"), ("AG", "M")):
            lookup = f'SUMIFS(Units!$C$2:$C$11,Units!$A$2:$A$11,{unit}{row},Units!$B$2:$B$11,AA{row})'
            sheet[f"{target}{row}"] = f'=IF({unit}{row}=AA{row},1,{lookup})'
        sheet[f"O{row}"] = (
            f'=IF(OR({index_ref}="",I{row}="",NOT({release})),"",'
            f'{bank_value("K", index_ref, maximum)}&" Applied rounding: "&TEXT(AC{row},"0.######")&" "&AA{row})')
        sheet[f"F{row}"] = (f'=IF({index_ref}="","",{bank_value("B",index_ref,maximum)}'
                           f'&" Answer in "&AA{row}&IF($I$5="Multiple choice",CHAR(10)&'
                           f'"A  "&Q{row}&"    B  "&R{row}&"    C  "&S{row}&"    D  "&T{row},'
                           f'". Round to "&IF(ISNUMBER($M$5),$M$5,AH{row})&" decimal place(s)."))')
        for column in ("E", "F", "I", "N", "O"):
            wrap(sheet[f"{column}{row}"])
    if demo and index == 1:
        for offset in range(8):
            topic = TOPICS[(14 + offset) % len(TOPICS)]
            q = generate((14+17*offset) % VARIATIONS, topic.key, 2)
            row = SESSION_FIRST + offset
            sheet[f"G{row}"], sheet[f"H{row}"] = q.answer + (3 if offset % 3 == 0 else 0), topic.unit
            sheet[f"J{row}"] = 30 + offset * 7
        sheet["K9"] = "Yes"


def dashboard(book, sessions):
    sheet = book["Home"]
    settings = book["Settings"]
    settings["E5"], settings["F5"] = "Minimum attempts for mastery", 8
    settings["E6"], settings["F6"] = "Mastery accuracy", .8
    settings["E7"] = "Examination date"
    input_cells(settings, "F5", "whole", "1", "500")
    input_cells(settings, "F6", "decimal", "0", "1")
    input_cells(settings, "F7")
    settings["F6"].number_format = "0%"
    settings["F7"].number_format = "yyyy-mm-dd"
    summary = book["Progress"]
    summary.column_dimensions["E"].width = 45
    headings(summary, 6, 5, ("Topic", "Attempts", "First correct", "First accuracy", "Mastery status"))
    for row, topic in enumerate(TOPICS, 7):
        summary[f"E{row}"] = topic.name
        topic_counts = []
        correct_counts = []
        for name in sessions:
            base = f"'{name}'!$E$9:$E${SESSION_LAST},E{row},'{name}'!$I$9:$I${SESSION_LAST},"
            topic_counts.extend(f'COUNTIFS({base}"{status}")' for status in ERRORS)
            correct_counts.append(f'COUNTIFS({base}"Correct")')
        summary[f"F{row}"] = "=" + "+".join(topic_counts)
        summary[f"G{row}"] = "=" + "+".join(correct_counts)
        summary[f"H{row}"] = f'=IF(F{row}=0,"",G{row}/F{row})'
        summary[f"H{row}"].number_format = "0%"
        summary[f"I{row}"] = (f'=IF(F{row}<Settings!$F$5,"Insufficient sample",'
                              f'IF(H{row}>=Settings!$F$6,"Mastered","Revise"))')
    headings(summary, 27, 5, ("Session", "Date", "Attempts", "First correct", "Last correct", "Seconds", "Timed status", "Timed minutes"))
    for row, name in enumerate(sessions, 28):
        source = f"'{name}'!"
        first, retry = (f"{source}{column}9:{column}{SESSION_LAST}" for column in ("I", "N"))
        summary[f"E{row}"] = name
        summary[f"F{row}"] = f'=IF(ISNUMBER({source}N5),INT({source}N5),"")'
        summary[f"F{row}"].number_format = "yyyy-mm-dd"
        summary[f"G{row}"] = "=" + "+".join(f'COUNTIF({first},"{v}")' for v in ERRORS)
        summary[f"H{row}"] = f'=COUNTIF({first},"Correct")'
        summary[f"I{row}"] = (f'=COUNTIF({retry},"Correct")+COUNTIFS({first},"Correct",{retry},"")'
                              f'+COUNTIFS({first},"Correct",{retry},"Enter*")')
        summary[f"J{row}"] = f'=SUMIF({first},"?*",{source}J9:J{SESSION_LAST})'
        summary[f"K{row}"] = f'={source}E7'
        summary[f"L{row}"] = (f'=IF(AND({source}J5="Timed",ISNUMBER({source}N5),ISNUMBER({source}O5),'
                              f'{source}O5>={source}N5),({source}O5-{source}N5)*1440,"")')
    last = 27 + len(sessions)
    metrics = {
        "Questions attempted": f"=SUM(Progress!G28:G{last})",
        "Overall accuracy": f'=IF(E8=0,"",SUM(Progress!I28:I{last})/E8)',
        "First-attempt accuracy": f'=IF(E8=0,"",SUM(Progress!H28:H{last})/E8)',
        "Topics mastered": '=COUNTIF(Progress!I7:I24,"Mastered")',
        "Average response time (s)": '=IFERROR(E10/K8,"")',
        "Weak topics": '=COUNTIF(Progress!I7:I24,"Revise")',
        "Study hours (logged)": "=E10/3600",
        "Exam countdown (days)": '=IF(ISNUMBER(Settings!F7),MAX(0,Settings!F7-TODAY()),"")',
    }
    sheet.column_dimensions["F"].width = 27
    sheet.column_dimensions["G"].width = 26
    sheet.column_dimensions["H"].width = 21
    for index, (label, value) in enumerate(metrics.items()):
        row, column = 7 + 4*(index//4), 5+index%4
        sheet.cell(row, column, label)
        cell = sheet.cell(row+1, column, value)
        paint(cell, "blue", "card", 21, True)
        if "accuracy" in label:
            cell.number_format = "0%"
        if "time" in label or "hours" in label:
            cell.number_format = "0.0"
    for row in (8, 12):
        sheet.row_dimensions[row].height = 34
    sheet["K8"] = "=" + "+".join(
        f'COUNTIFS(\'{name}\'!J9:J{SESSION_LAST},">=0",\'{name}\'!J9:J{SESSION_LAST},"<>",'
        f'\'{name}\'!I9:I{SESSION_LAST},"{status}")' for name in sessions for status in ERRORS)
    sheet.column_dimensions["K"].hidden = True
    sheet["E10"] = f'=SUM(Progress!J28:J{last})'
    sheet["E10"].number_format = ";;;"
    sheet["E15"] = "Revision"
    sheet["E16"] = "Filter Progress for Revise. Choose that topic in your next unused session."
    if len(sessions) > 4:
        analytics(sheet, summary, sessions, last)


def results_export(book, sessions, demo):
    sheet = book["Export"]
    sheet["E5"] = "Copy completed rows as values into Tutor Results, starting in column E."
    headings(sheet, 7, 5, ("Learner code", "Cohort", "Session", "Date", "Attempted", "First correct"))
    for column in "EFGHIJ":
        sheet.column_dimensions[column].width = 23
    for row, name in enumerate(sessions, 8):
        matching = row + 20
        input_cells(sheet, f"E{row}:F{row}")
        for column in "EF":
            sheet[f"{column}{row}"].number_format = "@"
        for column, source in zip("GHIJ", "EFGH"):
            sheet[f"{column}{row}"] = f'=IF(OR(Progress!G{matching}=0,Progress!F{matching}=""),"",Progress!{source}{matching})'
        sheet[f"H{row}"].number_format = "yyyy-mm-dd"
    if demo:
        sheet["E8"], sheet["F8"] = "SIM-A01", "Cohort A"


def analytics(home, summary, sessions, last):
    headings(summary, 39, 5, ("Error type", "Count"))
    for row, status in enumerate(ERRORS[1:], 40):
        summary[f"E{row}"] = status
        summary[f"F{row}"] = "=" + "+".join(f'COUNTIF(\'{name}\'!I9:I{SESSION_LAST},E{row})' for name in sessions)
    headings(summary, 39, 8, ("Difficulty", "Attempts", "First correct", "Accuracy"))
    for row, level in enumerate(range(1, 4), 40):
        summary[f"H{row}"] = level
        for target, source in (("I", "G"), ("J", "H")):
            summary[f"{target}{row}"] = "=" + "+".join(
                f'IF(\'{name}\'!F5=H{row},{source}{28+i},0)' for i, name in enumerate(sessions))
        summary[f"K{row}"] = f'=IF(I{row}=0,"",J{row}/I{row})'
        summary[f"K{row}"].number_format = "0%"
    headings(summary, 47, 5, ("Week starting", "Attempts", "First correct", "First accuracy"))
    for row in range(48, 56):
        summary[f"E{row}"] = f"=TODAY()-WEEKDAY(TODAY(),2)+1-{(55-row)*7}"
        summary[f"E{row}"].number_format = "yyyy-mm-dd"
        summary[f"I{row}"] = f'=TEXT(E{row},"dd mmm")'
        for column, result in (("F", "G"), ("G", "H")):
            summary[f"{column}{row}"] = (f'=SUMIFS({result}$28:{result}${last},F$28:F${last},">="&E{row},'
                                          f'F$28:F${last},"<"&E{row}+7)')
        summary[f"H{row}"] = f'=IF(F{row}=0,"",G{row}/F{row})'
        summary[f"H{row}"].number_format = "0%"
    home["H15"] = "Recent improvement"
    home["H16"] = '=IF(COUNT(Progress!H54:H55)=2,Progress!H55-Progress!H54,"")'
    home["H16"].number_format = "+0%;-0%;0%"
    for cls, title, start, end, label, values, anchor in (
        (BarChart, "Topic mastery · attempts and correct", 7, 24, 5, (6, 7), "E19"),
        (LineChart, "Weekly performance · attempts and correct", 48, 55, 9, (6, 7), "I19"),
        (BarChart, "First-attempt errors", 40, 43, 5, (6, 6), "E48"),
        (BarChart, "Difficulty · attempts and correct", 40, 42, 8, (9, 10), "I48"),
    ):
        chart = cls()
        chart.title = title
        chart.add_data(Reference(summary, min_col=values[0], max_col=values[1], min_row=start-1, max_row=end),
                       titles_from_data=True)
        column = get_column_letter(label)
        for series in chart.series:
            series.cat = AxDataSource(strRef=StrRef(f"'Progress'!${column}${start}:${column}${end}"))
        chart.width, chart.height = 19, (14 if start in (7, 48) else 8)
        for axis in (chart.x_axis, chart.y_axis):
            axis.delete = False
            axis.tickLblPos = "low"
        if start == 40:
            chart.legend = None
        if cls is LineChart:
            chart.smooth = False
            chart.y_axis.scaling.min = 0
            for series in chart.series:
                series.smooth = False
        if start == 7:
            chart.type = "bar"
        home.add_chart(chart, anchor)


def tutor_workflows(book, maximum, demo):
    exam, key, results, home = (book[name] for name in ("Exam Paper", "Answer Key", "Results", "Home"))
    for sheet in (exam, key):
        sheet.column_dimensions["E"].width = 9
        sheet.column_dimensions["F"].width = 83
        sheet.column_dimensions["G"].width = 30
        sheet.column_dimensions["H"].width = 24
        sheet.column_dimensions["I"].width = 21
        sheet.column_dimensions["AZ"].hidden = True
        sheet["E7"] = "BGM Mathematics Assessment | Educational simulation"
    controls(exam, student=False, pro=False)
    exam.column_dimensions["E"].width = 13
    headings(exam, 8, 5, ("No.", "Question", "Response"))
    headings(key, 8, 5, ("No.", "Solution", "Answer", "Unit", "Question ID"))
    for row in range(SESSION_FIRST, SESSION_LAST+1):
        exam.row_dimensions[row].height = 66
        key.row_dimensions[row].height = 55
        index = f"$AZ{row}"
        exam[f"AZ{row}"] = "=" + bank_index()
        key[f"AZ{row}"] = f'=IF(\'Exam Paper\'!AZ{row}="","",\'Exam Paper\'!AZ{row})'
        for sheet in (exam, key):
            sheet[f"E{row}"] = f'=IF({index}="","",ROW()-8)'
        options = "&".join(f'"{letter}  "&{bank_value(col,index,maximum)}' for letter, col in zip("ABCD", "FGHI"))
        options = options.replace('&"B', '&"    B').replace('&"C', '&"    C').replace('&"D', '&"    D')
        exam[f"F{row}"] = (f'=IF({index}="","",{bank_value("B",index,maximum)}&" Answer in "&'
                           f'{bank_value("C",index,maximum)}&IF($I$5="Multiple choice",CHAR(10)&{options},'
                           f'". Round to "&{bank_value("E",index,maximum)}&" decimal place(s)."))')
        key[f"F{row}"] = f'=IF({index}="","",{bank_value("K",index,maximum)})'
        key[f"G{row}"] = (f'=IF({index}="","",IF(\'Exam Paper\'!$I$5="Multiple choice",{bank_value("J",index,maximum)},'
                          f'ROUND({bank_value("D",index,maximum)},{bank_value("E",index,maximum)})))')
        key[f"H{row}"] = f'=IF({index}="","",{bank_value("C",index,maximum)})'
        key[f"I{row}"] = f'=IF({index}="","",{bank_value("L",index,maximum)})'
        wrap(exam[f"F{row}"])
        wrap(key[f"F{row}"])
    print_layout(exam, f"E7:G{SESSION_LAST}")
    print_layout(key, f"E7:I{SESSION_LAST}")
    exam.print_title_rows = key.print_title_rows = "7:8"
    headings(results, 6, 5, ("Learner code", "Cohort", "Session", "Date", "Attempted", "First correct", "Status"))
    for col in "EFGHIJK":
        results.column_dimensions[col].width = 22
    for col in "EFG":
        input_cells(results, f"{col}7:{col}206")
        for row in range(7, 207):
            results[f"{col}{row}"].number_format = "@"
    for col in "IJ":
        input_cells(results, f"{col}7:{col}206", "whole", "0", str(MAX_QUESTIONS))
    input_cells(results, "H7:H206", "date", "DATE(2000,1,1)", "DATE(2100,12,31)")
    for row in range(7, 207):
        results[f"H{row}"].number_format = "yyyy-mm-dd"
        results[f"K{row}"] = (f'=IF(COUNTA(E{row}:J{row})=0,"",'
                              f'IF(OR(COUNTA(E{row}:J{row})<6,NOT(ISNUMBER(H{row})),'
                              f'NOT(ISNUMBER(I{row})),NOT(ISNUMBER(J{row}))),"Incomplete",'
                              f'IF(OR(H{row}<DATE(2000,1,1),H{row}>DATE(2100,12,31),'
                              f'I{row}<1,I{row}>{MAX_QUESTIONS},J{row}<0,J{row}>I{row},'
                              f'INT(I{row})<>I{row},INT(J{row})<>J{row}),"Invalid",'
                              f'IF(COUNTIFS($E$6:E{row-1},E{row},$F$6:F{row-1},F{row},$G$6:G{row-1},G{row},'
                              f'$H$6:H{row-1},H{row},$K$6:K{row-1},"Accepted")>0,"Duplicate","Accepted"))))')
    table = Table(displayName="MasteryResults", ref="E6:K206")
    table.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True)
    results.add_table(table)
    results.freeze_panes = "E7"
    if demo:
        for row, values in enumerate((
            ("SIM-A01", "Cohort A", "Session 1", date(2026, 1, 5), 8, 5),
            ("SIM-A02", "Cohort A", "Session 1", date(2026, 1, 5), 10, 8),
            ("SIM-B01", "Cohort B", "Session 1", date(2026, 1, 5), 10, 7)), 7):
            for col, value in enumerate(values, 5):
                results.cell(row, col, value)
    home["E5"] = "Cohort code (blank shows all)"
    input_cells(home, "F5")
    headings(home, 7, 5, ("Accepted sessions", "Attempts", "First correct", "First accuracy"))
    criteria = ('MasteryResults[Status],"Accepted",MasteryResults[Cohort],'
                'IF(F5="","*",SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(F5,"~","~~"),"*","~*"),"?","~?"))')
    home["E8"] = f"=COUNTIFS({criteria})"
    home["F8"] = f"=SUMIFS(MasteryResults[Attempted],{criteria})"
    home["G8"] = f"=SUMIFS(MasteryResults[First correct],{criteria})"
    home["H8"] = '=IF(F8=0,"",G8/F8)'
    home["H8"].number_format = "0%"
    home["E11"] = "Excluded rows"
    home["F11"] = '=COUNTIF(MasteryResults[Status],"Incomplete")+COUNTIF(MasteryResults[Status],"Invalid")+COUNTIF(MasteryResults[Status],"Duplicate")'
    for cell in home[8][4:8]:
        paint(cell, "blue", "card", 21, True)
    home.row_dimensions[8].height = 34


def build(path, edition, demo):
    sessions = [f"Session {n}" for n in range(1, EDITIONS[edition]+1)]
    tutor = edition == "tutor"
    names = ["Home", "Lessons", "Exam Paper", "Answer Key", "Results", "Templates", "Help"] if tutor else [
        "Home", "Lessons", "Progress", "Settings", "Export", "Help", *sessions]
    book = shell(TITLE, names, VERSION)
    book.properties.title = TITLE
    book.properties.subject = edition
    if not tutor:
        book.create_sheet("Templates")
    book.defined_names.add(DefinedName("MasteryTopics", attr_text="'Templates'!$E$7:$E$25"))
    templates(book, tutor)
    units = book.create_sheet("Units")
    units.append(("Entered unit", "Expected unit", "Multiplier"))
    for (source, target), factor in UNIT_FACTORS.items():
        units.append((source, target, factor))
    options = sorted({topic.unit for topic in TOPICS} | {source for source, _ in UNIT_FACTORS})
    for row, option in enumerate(options, 2):
        units.cell(row, 5, option)
    book.defined_names.add(DefinedName("MasteryUnits", attr_text=f"'Units'!$E$2:$E${len(options)+1}"))
    units.sheet_state = "hidden"
    maximum = make_bank(book)
    lessons(book)
    home = book["Home"]
    home["E5"] = f"{edition.replace('-', ' ').title()} | {'Demo' if demo else 'Blank'} | Educational simulation only"
    help_sheet = book["Help"]
    for row, line in enumerate((
        "Educational simulations for practising arithmetic. Never use this workbook for patient care.",
        "Difficulty 1 is beginner, 2 is intermediate, and 3 is advanced.",
        "Open Lessons for worked examples. Choose a session or the Exam Paper from the sidebar.",
        "Keep completed sessions in a dated workbook copy. Use a fresh file when sessions are full.",
        "Save backups locally. Use learner codes in tutor imports and keep patient information out.",
        f"Support  ·  {CONFIG['email']}"), 5):
        help_sheet[f"E{row}"] = line
    if tutor:
        tutor_workflows(book, maximum, demo)
        home["E4"] = "Tutor edition | Educational simulation only"
    else:
        for index, name in enumerate(sessions, 1):
            student_session(book[name], maximum, len(sessions)>4, demo, index)
        dashboard(book, sessions)
        if demo:
            book["Settings"]["F7"] = date.today() + timedelta(days=30)
        results_export(book, sessions, demo)
    path.parent.mkdir(parents=True, exist_ok=True)
    book.save(path)


def main():
    parser = ArgumentParser()
    parser.add_argument("--package", action="store_true", help="Package the generated editions and review evidence.")
    args = parser.parse_args()
    output = SUITE.parent / ".product-work" / SLUG / VERSION
    files = []
    for edition in EDITIONS:
        for demo in (False, True):
            path = output / f"{edition}-{'demo' if demo else 'blank'}.xlsx"
            if not args.package:
                build(path, edition, demo)
            files.append(path)
    if not args.package:
        print(output)
        return
    captures = [output / f"{name}.png" for name in (
        "student-basic-dashboard", "student-professional-dashboard", "tutor-dashboard", "tutor-exam-paper")]
    docs = sorted((SUITE / "documentation" / "mastery").glob("*.md"))
    required = [*files, *captures, SUITE / "documentation/mastery/TEST-REPORT.md"]
    missing = [path for path in required if not path.is_file()]
    if missing:
        parser.error("Missing release evidence or workbook: " + ", ".join(path.name for path in missing))
    sources = (
        "apps/mastery.py", "apps/mastery_math.py", "shared/workbook.py", "shared/exchange.py",
        "config/suite.json", "schemas/foundation-records-v1.json", "requirements.txt",
        "scripts/verify-mastery.ps1", "scripts/render-mastery.py", "tests/test_mastery.py",
    )
    with ZipFile(output / f"{SLUG}-v{VERSION}-customer.zip", "w", ZIP_DEFLATED) as package:
        for path in files:
            package.write(path, path.name)
        for path in docs:
            package.write(path, f"documentation/{path.name}")
        for path in captures:
            package.write(path, f"previews/{path.name}")
        for relative in sources:
            package.write(SUITE / relative, f"source/{relative}")
    print(output)


if __name__ == "__main__":
    main()
