# Local news server: serves the page and collects the RSS feeds from feeds.json every 15 minutes.
# Only reachable from this computer (localhost).
param([int]$Port = 8123, [int]$Minutes = 15)
Add-Type -AssemblyName System.Net.Http
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'
[Net.ServicePointManager]::DefaultConnectionLimit = 20
$root = $PSScriptRoot
$utf8 = New-Object Text.UTF8Encoding $false
$pages = @{ '/'='index.html'; '/index.html'='index.html'; '/export.html'='export.html'; '/pipeline.js'='pipeline.js'; '/places.js'='places.js'; '/feeds.json'='feeds.json'; '/translations.json'='translations.json' }

$handler = New-Object Net.Http.HttpClientHandler
$handler.AutomaticDecompression = 'GZip,Deflate'
$client = New-Object Net.Http.HttpClient($handler)
$client.Timeout = [TimeSpan]::FromSeconds(25)
$client.DefaultRequestHeaders.TryAddWithoutValidation('User-Agent', 'Mozilla/5.0 (compatible; RSSReader/1.0)') | Out-Null

$feeds = [IO.File]::ReadAllText("$root\feeds.json", $utf8) | ConvertFrom-Json
$store = @{}      # id -> last good copy as base64, so any encoding survives
$fetched = @{}    # id -> time of last good copy
$pending = $null; $lastRun = [DateTime]::MinValue; $finished = $null; $body = $null

function Start-Collect {
  $script:lastRun = [DateTime]::UtcNow
  $script:pending = @($feeds | ForEach-Object { [pscustomobject]@{ id = $_.id; task = $client.GetByteArrayAsync($_.url) } })
}
function Complete-Collect {
  foreach ($p in $pending) {
    if ($p.task.Status -eq 'RanToCompletion') {
      $store[$p.id] = [Convert]::ToBase64String($p.task.Result); $fetched[$p.id] = [DateTime]::UtcNow.ToString('o')
    } else { Write-Host "No answer: $($p.id)" }
  }
  $script:pending = $null; $script:finished = [DateTime]::UtcNow
  $parts = foreach ($k in $store.Keys) { '"' + $k + '":{"at":"' + $fetched[$k] + '","data":"' + $store[$k] + '"}' }
  $script:body = $utf8.GetBytes('{"updated":"' + $finished.ToString('o') + '","total":' + @($feeds).Count + ',"feeds":{' + ($parts -join ',') + '}}')
  Write-Host ("{0:HH:mm} collected {1} of {2} sources" -f (Get-Date), $store.Count, @($feeds).Count)
}

$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch { Write-Host "Port $Port is busy. The site may already be running: http://localhost:$Port"; exit 1 }
Write-Host "Open http://localhost:$Port   (close this window to stop)"
Start-Collect
$next = $listener.GetContextAsync()
while ($listener.IsListening) {
  if ($pending) { if (-not ($pending | Where-Object { -not $_.task.IsCompleted })) { Complete-Collect } }
  elseif (([DateTime]::UtcNow - $lastRun).TotalMinutes -ge $Minutes) { Start-Collect }
  if (-not $next.Wait(300)) { continue }
  $c = $next.Result; $next = $listener.GetContextAsync()
  try {
    $path = $c.Request.Url.AbsolutePath; $c.Response.Headers.Add('Cache-Control', 'no-store'); $bytes = $null
    if ($path -eq '/api/news') {
      if ($body) { $bytes = $body } else { $c.Response.StatusCode = 503; $bytes = $utf8.GetBytes('{"wait":true}') }
      $c.Response.ContentType = 'application/json; charset=utf-8'
    } elseif ($pages.ContainsKey($path) -and (Test-Path "$root\$($pages[$path])")) {
      $file = $pages[$path]; $bytes = [IO.File]::ReadAllBytes("$root\$file")
      $c.Response.ContentType = $(if ($file -like '*.js') { 'text/javascript' } elseif ($file -like '*.json') { 'application/json' } else { 'text/html' }) + '; charset=utf-8'
    } else { $c.Response.StatusCode = 404 }
    if ($bytes) { $c.Response.ContentLength64 = $bytes.Length; $c.Response.OutputStream.Write($bytes, 0, $bytes.Length) }
  } catch { } finally { try { $c.Response.Close() } catch { } }
}
