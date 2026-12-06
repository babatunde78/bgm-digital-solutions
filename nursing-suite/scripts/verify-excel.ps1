param([string]$OutputDirectory)
$ErrorActionPreference = 'Stop'
if (-not $OutputDirectory) {
    $suite = Split-Path -Parent $PSScriptRoot
    $config = Get-Content -LiteralPath (Join-Path $suite 'config/suite.json') -Raw | ConvertFrom-Json
    $OutputDirectory = Join-Path (Split-Path -Parent $suite) ".product-work/nursing-suite/$($config.version)"
}

$excel = New-Object -ComObject Excel.Application
try {
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    $excel.AutomationSecurity = 3
    foreach ($edition in @(@{ Name = 'blank'; Count = 0 }, @{ Name = 'demo'; Count = 2 })) {
        $path = (Resolve-Path -LiteralPath (Join-Path $OutputDirectory "foundation-$($edition.Name).xlsx")).Path
        $book = $excel.Workbooks.Open($path, 0, $true)
        try {
            $excel.CalculateFull()
            $dashboard = $book.Worksheets.Item('Home')
            $report = $book.Worksheets.Item('Report')
            if ($dashboard.Range('E8').Value2 -ne $edition.Count -or $report.Range('F6').Value2 -ne $edition.Count) {
                throw "Unexpected count in the $($edition.Name) edition."
            }
            $dashboard.Range('B7').Hyperlinks.Item(1).Follow()
            if ($book.ActiveSheet.Name -ne 'Records') {
                throw "Records navigation failed in the $($edition.Name) edition."
            }
            Write-Output "Excel $($excel.Version) $($edition.Name) edition passed dashboard, report and navigation checks."
        } finally {
            $book.Close($false)
        }
    }
} finally {
    $excel.Quit()
    [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)
}
