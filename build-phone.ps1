# Builds phone\ : the page as a self-contained snapshot for the Claude app (news of this moment + packed map).
# Needs: the site running (start.cmd) and Google Chrome. Run build-map.ps1 once before it.
# With -Web it builds web\ : the version for real hosting (GPS works, the page fetches fresh news by itself).
param([switch]$Web)
$u = New-Object Text.UTF8Encoding $false; $out = "$PSScriptRoot\phone"
if ($Web) {
  $out = "$PSScriptRoot\web"; New-Item -ItemType Directory -Force $out | Out-Null
  foreach ($f in "world.json","detail.json","maplibre-gl.js","maplibre-gl.css","fflate.js") { Copy-Item "$PSScriptRoot\phone\$f" $out }
}
$dir = Join-Path $env:TEMP ('news-export-' + [guid]::NewGuid().ToString('N'))
$dom = & "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu "--user-data-dir=$dir" --virtual-time-budget=30000 --dump-dom http://localhost:8123/export.html | Out-String
if ($dom -notmatch 'BEGIN([A-Za-z0-9+/=]+)END') { Write-Host 'No news exported. Is the site running?'; exit 1 }
$json = $u.GetString([Convert]::FromBase64String($matches[1])).Replace('},{"key"', "},`n{`"key`"")
[IO.File]::WriteAllText("$out\news.json", $json, $u)
$page = [IO.File]::ReadAllText("$PSScriptRoot\index.html", $u)
$page = $page.Replace('</title>', "</title>`n" + [IO.File]::ReadAllText("$PSScriptRoot\phone-head.html", $u))
$page = $page.Replace('<script src="places.js"></script>', '').Replace('<script src="pipeline.js"></script>', '')
# The libraries travel with the page: some phones block the outside addresses. The outside copy is only a spare.
$page = $page.Replace('https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.css', 'maplibre-gl.css')
$page = $page.Replace('<script src="https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.js"></script>', '<script src="maplibre-gl.js"></script><script src="fflate.js"></script>
<script>
window.maplibregl||document.write("<script src=\"https://cdn.jsdelivr.net/npm/maplibre-gl@5.6.0/dist/maplibre-gl.js\"><\/script>");
</script>')
if ($Web) { $page = $page.Replace("window.SNAPSHOT={}", "window.SNAPSHOT={web:true}") }
$page = $page.Replace('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', '')
if ($Web) {
  # Public version: only our own code may run. No spare library from outside, and a policy that lists the allowed inline scripts.
  $page = [regex]::Replace($page, '<script>\s*window\.maplibregl\|\|document\.write\(.*?\);\s*</script>', '')
  $page = $page.Replace("`r`n", "`n")   # browsers hash the scripts with plain line ends
  $sha = [Security.Cryptography.SHA256]::Create()
  $ok = [regex]::Matches($page, '(?s)<script>(.*?)</script>') | ForEach-Object { "'sha256-" + [Convert]::ToBase64String($sha.ComputeHash($u.GetBytes($_.Groups[1].Value))) + "'" }
  $policy = "default-src 'none'; script-src 'self' $($ok -join ' '); worker-src blob:; connect-src 'self' data: blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; base-uri 'none'; form-action 'none'"
  $page = $page.Replace('<meta charset="utf-8">', "<meta charset=`"utf-8`">`n<meta http-equiv=`"Content-Security-Policy`" content=`"$policy`">`n<meta name=`"referrer`" content=`"strict-origin-when-cross-origin`">")
}
[IO.File]::WriteAllText("$out\index.html", $page, $u)
Get-ChildItem $out | ForEach-Object { "$($_.Name) $($_.Length)" }