param([string]$WorkFolder = $PSScriptRoot)

$ErrorActionPreference = 'Stop'
$manifest = Get-Content -LiteralPath (Join-Path $WorkFolder 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$template = Join-Path $WorkFolder 'template.xlsx'
$output = Join-Path $WorkFolder '写真帳_写真貼付済.xlsx'
if (-not (Test-Path -LiteralPath $template)) { throw '写真帳の様式が見つかりません。ZIPをすべて展開してください。' }
Copy-Item -LiteralPath $template -Destination $output -Force

$excel = $null
$book = $null
try {
    $excel = New-Object -ComObject Excel.Application
    $excel.Visible = $false
    $excel.DisplayAlerts = $false
    $book = $excel.Workbooks.Open($output)
    $originalSheets = @($book.Worksheets | ForEach-Object { $_ })
    $groups = @($manifest.photos | Group-Object groupKey)
    if (-not $groups.Count) { throw '写真帳へ貼り付ける写真がありません。' }

    $usedNames = @{}
    foreach ($group in $groups) {
        $first = $group.Group[0]
        $section = [string]$first.section
        $sectionKey = if ($section -match '建築') { '建築' } elseif ($section -match '電気') { '電気' } elseif ($section -match '機械') { '機械' } else { $section }
        $source = @($originalSheets | Where-Object { $_.Name -like "*${sectionKey}*" } | Sort-Object { $_.UsedRange.Rows.Count } -Descending | Select-Object -First 1)[0]
        if ($null -eq $source) { throw "調査区分「$section」に対応する写真台帳様式がありません。" }
        $source.Copy([Type]::Missing, $book.Worksheets.Item($book.Worksheets.Count))
        $sheet = $book.ActiveSheet
        $label = "$section $($first.building) $($first.floor)" -replace '[\\/:?*\[\]]', ' '
        $label = $label.Trim()
        if ($label.Length -gt 27) { $label = $label.Substring(0, 27) }
        $name = $label
        $suffix = 2
        while ($usedNames.ContainsKey($name)) {
            $name = "$label $suffix"
            if ($name.Length -gt 31) { $name = $name.Substring(0, 31) }
            $suffix++
        }
        $usedNames[$name] = $true
        $sheet.Name = $name
        $capacity = ([Math]::Floor(($sheet.UsedRange.Rows.Count - 19) / 56) + 1) * 6
        if ($group.Count -gt $capacity) { throw "$name の写真が様式の枠数を超えています（$($group.Count)枚、最大$capacity枚）。" }

        for ($i = 0; $i -lt $group.Count; $i++) {
            $photo = $group.Group[$i]
            $page = [Math]::Floor($i / 6)
            $position = $i % 6
            $frameRow = 5 + 56 * $page + 17 * [Math]::Floor($position / 2)
            $captionRow = 19 + 56 * $page + 17 * [Math]::Floor($position / 2)
            $left = ($position % 2) -eq 0
            $captionCol = if ($left) { 'D' } else { 'H' }
            $frame = if ($left) { $sheet.Range("C${frameRow}:F$($frameRow + 13)") } else { $sheet.Range("G${frameRow}:J$($frameRow + 13)") }
            $sheet.Range("${captionCol}${captionRow}").Value2 = [string]$photo.caption
            $sheet.Range("H$($page * 56 + 2)").Value2 = [string]$photo.building
            $sheet.Range("K$($page * 56 + 3)").Value2 = "$section $($photo.floor)"
            $path = Join-Path (Join-Path $WorkFolder 'photos') ([string]$photo.image)
            if (-not (Test-Path -LiteralPath $path)) { throw "写真が見つかりません：$($photo.image)" }
            $shape = $sheet.Shapes.AddPicture($path, 0, -1, [single]$frame.Left, [single]$frame.Top, -1, -1)
            $shape.LockAspectRatio = -1
            $scale = [Math]::Min([single]$frame.Width / $shape.Width, [single]$frame.Height / $shape.Height)
            $shape.Width = [single]($shape.Width * $scale)
            $shape.Left = [single]($frame.Left + ($frame.Width - $shape.Width) / 2)
            $shape.Top = [single]($frame.Top + ($frame.Height - $shape.Height) / 2)
            $shape.Placement = 1
        }
    }
    foreach ($sheet in $originalSheets) { $sheet.Delete() }
    $book.Save()
    Write-Output "写真帳を作成しました：$output"
}
finally {
    if ($null -ne $book) { $book.Close($false) }
    if ($null -ne $excel) { $excel.Quit() }
}
