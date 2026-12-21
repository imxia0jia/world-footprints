# 从 Wikimedia Commons 拉取新地标候选封面（免费版权图片），生成对比拼图供人工挑选
# 用法: pwsh -File scripts\commons-covers.ps1 -Stage candidates   （拉候选 + 拼图）
#       pwsh -File scripts\commons-covers.ps1 -Stage finalize -Picks "angkor-wat=C,potala-palace=B"  （下载定稿 1400x1050 + 生成版权清单）
param(
  [string]$Stage = "candidates",
  [string]$Picks = "",
  [string]$Only = ""
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
Add-Type -AssemblyName System.Drawing

$Root = Split-Path -Parent $PSScriptRoot
$Work = Join-Path $Root ".qa\covers"
New-Item -ItemType Directory -Force -Path $Work | Out-Null
$UA = "WorldFootprintsCourseProject/1.0 (educational; contact: student)"
$ImgDir = Join-Path $Root "assets\img"

# id -> 候选分类（按顺序尝试）
$Targets = [ordered]@{
  "angkor-wat"        = @("Category:Angkor Wat", "Category:Angkor Wat at sunrise")
  "potala-palace"     = @("Category:Potala Palace", "Category:Potala Palace in Lhasa")
  "kiyomizu-dera"     = @("Category:Main Hall, Kiyomizu-dera with leaves in autumn", "Category:Main Hall, Kiyomizu-dera with sakura", "Category:Views of the Main Hall, Kiyomizu-dera from the Koyasu Pagoda", "Category:Main Hall, Kiyomizu-dera at night")
  "burj-khalifa"      = @("Category:Burj Khalifa", "Category:Burj Dubai")
  "big-ben"           = @("Category:Big Ben", "Category:Elizabeth Tower")
  "sagrada-familia"   = @("Category:Western Views of the Sagrada Família", "Category:Eastern Views of the Sagrada Família", "Category:South-West Views of the Sagrada Família", "Category:Nativity Facade of the Sagrada Família", "Category:Aerial photographs of the Sagrada Família")
  "neuschwanstein"    = @("Category:Featured pictures of Neuschwanstein Castle")
  "iceland-aurora"    = @("Category:Aurora over Reykjavík", "Category:Aurora at Jökulsárlón", "Category:Aurora in Iceland")
  "grand-canyon"      = @("Category:Grand Canyon from the South Rim", "Category:Grand Canyon", "Category:Grand Canyon National Park")
  "christ-redeemer"   = @("Category:Featured pictures of Cristo Redentor (Rio de Janeiro)", "Category:Cristo Redentor by year", "Category:Cristo Redentor, Rio de Janeiro by viewpoint")
  "victoria-falls"    = @("Category:Victoria Falls", "Category:Victoria Falls from Zimbabwe")
  "great-barrier-reef"= @("Category:Aerial photographs of the Great Barrier Reef", "Category:Coastal photographs of the Great Barrier Reef", "Category:Hardy Reef")
}

function Invoke-Commons([string]$Url) {
  $raw = & curl.exe -sS -m 60 -A $UA $Url 2>&1
  if ($LASTEXITCODE -ne 0) { return $null }
  try { return ($raw -join "`n") | ConvertFrom-Json } catch { return $null }
}

function Get-Candidates([string]$Id, [string[]]$Cats) {
  foreach ($cat in $Cats) {
    $u = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=categorymembers&gcmtitle=$([uri]::EscapeDataString($cat))&gcmtype=file&gcmlimit=80&prop=imageinfo&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiurlwidth=640"
    $j = Invoke-Commons $u
    if (-not $j -or -not $j.query -or -not $j.query.pages) { continue }
    $list = @()
    foreach ($prop in $j.query.pages.PSObject.Properties) {
      $p = $prop.Value
      if (-not $p.imageinfo) { continue }
      $ii = $p.imageinfo[0]
      if ($ii.mime -ne "image/jpeg") { continue }
      if ($ii.width -lt 1600) { continue }
      $ar = [double]$ii.width / [double]$ii.height
      if ($ar -lt 1.15 -or $ar -gt 2.1) { continue }
      $t = $p.title.ToLower()
      if ($t -match 'map|plan|sign|logo|diagram|satellite|karte|carte|chart|drawing|sketch|stamp|coin|poster|banner|route|location|aerial\s*view\s*of\s*map') { continue }
      $artist = ""
      try { $artist = ($ii.extmetadata.Artist.value -replace '<[^>]+>', '').Trim() } catch {}
      $lic = ""
      try { $lic = $ii.extmetadata.LicenseShortName.value } catch {}
      $list += [pscustomobject]@{
        title = $p.title; width = $ii.width; height = $ii.height; thumb = $ii.thumburl; url = $ii.url
        artist = $artist; license = $lic; category = $cat
      }
    }
    if ($list.Count -ge 4) {
      # 文件名里带 facade/panorama/exterior 等词的优先
      $good = 'facade|panorama|nativity|passion|exterior|skyline|aerial|towers?\b|view|glory|main hall|stage|sunrise|sunset|castle|falls|fountain|terrace'
      $ranked = @($list | Sort-Object @{Expression={ if ($_.title -match $good) { 0 } else { 1 } }}, @{Expression={ $_.title }})
      return @($ranked | Select-Object -First 10)
    }
  }
  return @()
}

function New-Sheet([string]$Id, $Cands) {
  $cols = 2; $cw = 620; $ch = 413; $pad = 10; $lh = 26
  $rows = [Math]::Ceiling($Cands.Count / $cols)
  $W = $cols * $cw + ($cols + 1) * $pad
  $H = $rows * ($ch + $lh + $pad) + $pad
  $bmp = New-Object System.Drawing.Bitmap($W, $H)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::FromArgb(24, 24, 24))
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $font = New-Object System.Drawing.Font("Segoe UI", 14, [System.Drawing.FontStyle]::Bold)
  $brush = [System.Drawing.Brushes]::White
  $letters = "ABCDEFGHIJ"
  for ($i = 0; $i -lt $Cands.Count; $i++) {
    $c = $Cands[$i]
    $file = Join-Path $Work "$Id-$($letters[$i]).jpg"
    & curl.exe -sS -m 90 -A $UA -o $file $c.thumb 2>$null | Out-Null
    $col = $i % $cols; $row = [Math]::Floor($i / $cols)
    $x = $pad + $col * ($cw + $pad); $y = $pad + $row * ($ch + $lh + $pad)
    if (Test-Path $file) {
      try {
        $im = [System.Drawing.Image]::FromFile($file)
        # 居中裁剪到 3:2 再绘制
        $targetAr = $cw / $ch; $ar = $im.Width / $im.Height
        if ($ar -gt $targetAr) { $sh = $im.Height; $sw = [int]($sh * $targetAr); $sx = [int](($im.Width - $sw) / 2); $sy = 0 }
        else { $sw = $im.Width; $sh = [int]($sw / $targetAr); $sx = 0; $sy = [int](($im.Height - $sh) / 2) }
        $g.DrawImage($im, (New-Object System.Drawing.Rectangle($x, $y, $cw, $ch)), (New-Object System.Drawing.Rectangle($sx, $sy, $sw, $sh)), [System.Drawing.GraphicsUnit]::Pixel)
        $im.Dispose()
      } catch {}
    }
    $g.DrawString("$($letters[$i])  $([int]$c.width)x$([int]$c.height)  $($c.title.Substring(5))", $font, $brush, [single]$x, [single]($y + $ch + 2))
  }
  $g.Dispose()
  $sheet = Join-Path $Work "$Id-sheet.jpg"
  $enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]80)
  $bmp.Save($sheet, $enc, $ep)
  $bmp.Dispose()
}

if ($Stage -eq "candidates") {
  $jsonPath = Join-Path $Work "candidates.json"
  $all = @{}
  if ($Only -and (Test-Path $jsonPath)) {
    $prev = Get-Content -Raw -Encoding UTF8 $jsonPath | ConvertFrom-Json
    foreach ($p in $prev.PSObject.Properties) { $all[$p.Name] = $p.Value }
  }
  $ids = if ($Only) { $Only -split ',' } else { @($Targets.Keys) }
  foreach ($id in $ids) {
    $c = Get-Candidates $id $Targets[$id]
    if ($c.Count -eq 0) { Write-Output "$id : NO CANDIDATES"; continue }
    $all[$id] = $c
    New-Sheet $id $c
    Write-Output "$id : $($c.Count) cands -> $id-sheet.jpg"
  }
  $all | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 $jsonPath
}
elseif ($Stage -eq "finalize") {
  $all = Get-Content -Raw -Encoding UTF8 (Join-Path $Work "candidates.json") | ConvertFrom-Json
  $pickMap = @{}
  foreach ($kv in ($Picks -split ',')) { $a = $kv.Split('='); if ($a.Count -eq 2) { $pickMap[$a[0].Trim()] = $a[1].Trim().ToUpper() } }
  Write-Output "DBG pickMap=$($pickMap.Count)"
  $letters = "ABCDEFGHIJ"
  $credits = @("# 新地标封面图来源（Wikimedia Commons）", "", "| 文件 | Commons 原文件名 | 作者 | 许可 | 分类 |", "|---|---|---|---|---|")
  foreach ($id in $pickMap.Keys) {
    $idx = $letters.IndexOf($pickMap[$id])
    $cand = @($all.$id)[$idx]
    if (-not $cand) { Write-Output "$id : bad pick $($pickMap[$id])"; continue }
    $tmp = Join-Path $Work "final-$id.jpg"
    # 通过 Special:FilePath 以 width=1600 获取缩略图
    $fileTitle = $cand.title -replace '^File:', ''
    $dl = "https://commons.wikimedia.org/wiki/Special:FilePath/$([uri]::EscapeDataString($fileTitle))?width=1600"
    & curl.exe -sS -L -m 180 -A $UA -o $tmp $dl 2>$null | Out-Null
    if (-not (Test-Path $tmp) -or (Get-Item $tmp).Length -lt 30000) { Write-Output "$id : download failed"; continue }
    try {
      $src = [System.Drawing.Image]::FromFile($tmp)
      $tw = 1400; $th = 1050; $tar = $tw / $th; $ar = $src.Width / $src.Height
      if ($ar -gt $tar) { $sh = $src.Height; $sw = [int]($sh * $tar); $sx = [int](($src.Width - $sw) / 2); $sy = 0 }
      else { $sw = $src.Width; $sh = [int]($sw / $tar); $sx = 0; $sy = [int](($src.Height - $sh) / 2) }
      $bmp = New-Object System.Drawing.Bitmap($tw, $th)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $tw, $th)), (New-Object System.Drawing.Rectangle($sx, $sy, $sw, $sh)), [System.Drawing.GraphicsUnit]::Pixel)
      $g.Dispose(); $src.Dispose()
      $out = Join-Path $ImgDir "$id.jpg"
      $enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
      $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
      $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]82)
      $bmp.Save($out, $enc, $ep); $bmp.Dispose()
      $kb = [int]((Get-Item $out).Length / 1KB)
      Write-Output "$id : saved $kb KB"
      $credits += "| $id.jpg | $fileTitle | $($cand.artist -replace '\|','/') | $($cand.license) | $($cand.category) |"
    } catch { Write-Output "$id : process failed - $($_.Exception.Message)" }
  }
  $credits | Set-Content -Encoding UTF8 (Join-Path $Root "docs\图片来源-v2.6.md")
  Write-Output "credits written -> docs\图片来源-v2.6.md"
}
