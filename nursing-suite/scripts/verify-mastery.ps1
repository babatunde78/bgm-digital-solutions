param([switch]$Capture)
$ErrorActionPreference = 'Stop'
$suite = Split-Path -Parent $PSScriptRoot
$output = Join-Path (Split-Path -Parent $suite) '.product-work/nursing-mathematics-mastery/0.1.1'

function Assert-Cell($sheet, $address, $expected) {
    $actual = $sheet.Range($address).Value2
    if ($actual -ne $expected) {
        throw "$($sheet.Name)!$address expected [$expected] but received [$actual]."
    }
}

$excel = New-Object -ComObject Excel.Application
try {
    $excel.DisplayAlerts = $false
    $excel.AutomationSecurity = 3
    foreach ($edition in 'student-basic', 'student-professional', 'tutor') {
        foreach ($data in 'blank', 'demo') {
            $path = Join-Path $output "$edition-$data.xlsx"
            $book = $excel.Workbooks.Open($path, 0, $true)
            try {
                $excel.CalculateFull()
                $dashboard = $book.Worksheets.Item('Home')
                if ($Capture -and $data -eq 'demo') {
                    $dashboard.PageSetup.PrintArea = if ($edition -eq 'student-professional') { 'B2:U65' } else { 'B2:H17' }
                    $dashboard.PageSetup.Orientation = 2
                    $dashboard.PageSetup.Zoom = $false
                    $dashboard.PageSetup.FitToPagesWide = 1
                    $dashboard.PageSetup.FitToPagesTall = 1
                    $dashboard.ExportAsFixedFormat(0, (Join-Path $output "$edition-dashboard.pdf"))
                }
                if ($edition -eq 'tutor') {
                    $paper = $book.Worksheets.Item('Exam Paper')
                    $key = $book.Worksheets.Item('Answer Key')
                    $results = $book.Worksheets.Item('Results')
                    Assert-Cell $dashboard 'E8' $(if ($data -eq 'demo') { 3 } else { 0 })
                    $paper.Range('H5').Value2 = 1.0
                    $paper.Range('I5').Value2 = 'Multiple choice'
                    $excel.Calculate()
                    Assert-Cell $paper 'E9' 1
                    Assert-Cell $paper 'E10' ''
                    if ($key.Range('G9').Value2 -notmatch '^[A-D]$') { throw 'Missing multiple-choice key.' }
                    if ($data -eq 'demo') {
                        if ($Capture) {
                            $paper.PageSetup.PrintArea = 'E7:G9'
                            $paper.ExportAsFixedFormat(0, (Join-Path $output 'tutor-exam-paper.pdf'))
                        }
                        $dashboard.Range('F5').Value2 = 'Cohort A'
                        $excel.Calculate()
                        Assert-Cell $dashboard 'F8' 18
                        Assert-Cell $dashboard 'G8' 13
                        [void]$results.Range('E7:J7').Copy($results.Range('E10:J10'))
                        $excel.Calculate()
                        Assert-Cell $results 'K10' 'Duplicate'
                        Assert-Cell $dashboard 'E8' 2
                    }
                } else {
                    $session = $book.Worksheets.Item('Session 1')
                    Assert-Cell $dashboard 'E8' $(if ($data -eq 'demo') { 8 } else { 0 })
                    Assert-Cell $dashboard 'G8' $(if ($data -eq 'demo') { 0.625 } else { '' })
                    $session.Range('E5').Value2 = 14.0
                    $session.Range('F5').Value2 = 2.0
                    $session.Range('G5').Value2 = 'Mixed'
                    $session.Range('H5').Value2 = 8.0
                    $session.Range('I5').Value2 = 'Numerical'
                    $session.Range('G9').Value2 = 0.0
                    $session.Range('H9').Value2 = 'g'
                    $excel.Calculate()
                    Assert-Cell $session 'P9' 'v1-bsa-2-14'
                    Assert-Cell $session 'I9' 'Incompatible unit'
                    $session.Range('I5').Value2 = 'Multiple choice'
                    $session.Range('G9').Value2 = $session.Range('AD9').Value2
                    $excel.Calculate()
                    Assert-Cell $session 'I9' 'Correct'
                    if ($edition -eq 'student-professional') {
                        $session.Range('J5').Value2 = 'Timed'
                        $session.Range('N5').Value2 = 46000.5
                        [void]$session.Range('O5').ClearContents()
                        $excel.Calculate()
                        Assert-Cell $session 'I9' 'Recorded'
                        Assert-Cell $session 'O9' ''
                        $session.Range('O5').Value2 = 46000.51
                        $excel.Calculate()
                        Assert-Cell $session 'I9' 'Correct'
                        Assert-Cell $session 'E7' 'Finished within limit'
                    }
                }
                $dashboard.Range('B7').Hyperlinks.Item(1).Follow()
                if ($book.ActiveSheet.Name -ne 'Lessons') { throw 'Lesson navigation did not open.' }
                Write-Output "PASS Excel $($excel.Version) $edition $data"
            } finally {
                $book.Close($false)
            }
        }
    }
} finally {
    $excel.Quit()
    [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
}
