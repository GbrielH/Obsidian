$ErrorActionPreference = 'Stop'
$items = [System.Collections.Generic.List[object]]::new()
$requests = [System.Collections.Generic.List[object]]::new()
1..5 | ForEach-Object { $requests.Add([pscustomobject]@{ Query = ''; Page = $_ }) }
'Terceirao','Nono Ano','Interclasse','Pesca','Agro','Religiao','Professor','Formandos','Profissao','Time Amador' | ForEach-Object {
  $requests.Add([pscustomobject]@{ Query = $_; Page = 1 })
}

foreach ($request in $requests) {
  $query = [uri]::EscapeDataString($request.Query)
  $url = "https://www.janeteartes.com/catalogo.php?busca=$query&limite=52&pagina=$($request.Page)"
  $html = (Invoke-WebRequest -Uri $url -UseBasicParsing).Content
  foreach ($chunk in ($html -split '<div class="grid-item">' | Select-Object -Skip 1)) {
    $urlMatch = [regex]::Match($chunk, '<a href="(?<value>[^"]+)"')
    $imageMatch = [regex]::Match($chunk, '<img[^>]+src="(?<value>[^"]+)"')
    $titleMatch = [regex]::Match($chunk, '<h2 class="product-title-list">(?<value>[\s\S]*?)</h2>')
    if (-not ($urlMatch.Success -and $imageMatch.Success -and $titleMatch.Success)) { continue }
    $title = [System.Net.WebUtility]::HtmlDecode($titleMatch.Groups['value'].Value).Trim()
    if ($title -notmatch '(?i)\b(camisa|camiseta|polo)\b') { continue }
    $items.Add([pscustomobject][ordered]@{
      name = $title
      image = [System.Net.WebUtility]::HtmlDecode($imageMatch.Groups['value'].Value)
      source = [System.Net.WebUtility]::HtmlDecode($urlMatch.Groups['value'].Value)
      category = $request.Query
    })
  }
}

$unique = $items | Group-Object name | ForEach-Object {
  $first = $_.Group[0]
  [pscustomobject][ordered]@{
    name = $first.name
    image = $first.image
    source = $first.source
    categories = @($_.Group.category | Where-Object { $_ } | Sort-Object -Unique)
  }
} | Sort-Object name
$json = $unique | ConvertTo-Json -Depth 3 -Compress
$output = "window.OBSIDIAN_CATALOG = $json;"
Set-Content -LiteralPath (Join-Path $PSScriptRoot '..\catalog-data.js') -Value $output -Encoding utf8
Write-Output "Modelos de camisetas exportados: $($unique.Count)"
