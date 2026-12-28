# Descarga del INE las series oficiales del IRAV y del IPC (variación anual)
# y las guarda en web/assets/indices.js y web/data/indices.json.
#
# Funciona en Windows PowerShell 5.1 y en PowerShell 7 (también en Linux/GitHub Actions).
# Uso:  powershell -ExecutionPolicy Bypass -File scripts/actualizar-indices.ps1

$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$webDir = Join-Path $raiz 'web'

# Series de la API pública del INE (servicios.ine.es/wstempus)
$series = @{
  irav = 'IRAV1'      # Índice de Referencia de Arrendamientos de Vivienda. Total nacional. Variación anual.
  ipc  = 'IPC290750'  # IPC. Nacional. Índice general. Variación anual (base 2025).
}

$datos = [ordered]@{}
foreach ($clave in $series.Keys) {
  $codigo = $series[$clave]
  $url = "https://servicios.ine.es/wstempus/js/ES/DATOS_SERIE/$codigo" + '?nult=60'
  Write-Host "Descargando $clave ($codigo)..."
  $r = Invoke-RestMethod -Uri $url -TimeoutSec 60
  if (-not $r.Data -or $r.Data.Count -lt 3) { throw "La serie $codigo no ha devuelto datos" }
  $valores = [ordered]@{}
  $r.Data | Sort-Object { [int]$_.Anyo }, { [int]$_.FK_Periodo } | ForEach-Object {
    $mes = '{0}-{1:D2}' -f [int]$_.Anyo, [int]$_.FK_Periodo
    $valores[$mes] = [double]$_.Valor
  }
  $datos[$clave] = $valores
}

$salida = [ordered]@{
  actualizado = (Get-Date).ToString('yyyy-MM-dd')
  fuente      = 'INE (servicios.ine.es). IRAV: serie IRAV1. IPC: serie IPC290750.'
  irav        = $datos['irav']
  ipc         = $datos['ipc']
}

$json = $salida | ConvertTo-Json -Depth 5 -Compress
# PowerShell 5.1 escapa algunos caracteres; los decimales se guardan con punto.
$utf8 = New-Object System.Text.UTF8Encoding($false)

$dataDir = Join-Path $webDir 'data'
if (-not (Test-Path $dataDir)) { New-Item -ItemType Directory -Path $dataDir | Out-Null }
[System.IO.File]::WriteAllText((Join-Path $dataDir 'indices.json'), $json, $utf8)

$js = "/* Generado por scripts/actualizar-indices.ps1. No editar a mano. */`nwindow.INDICES = $json;`n"
[System.IO.File]::WriteAllText((Join-Path (Join-Path $webDir 'assets') 'indices.js'), $js, $utf8)

$ultIrav = @($datos['irav'].Keys)[-1]
$ultIpc  = @($datos['ipc'].Keys)[-1]
Write-Host "OK. Ultimo IRAV: $ultIrav = $($datos['irav'][$ultIrav]) %. Ultimo IPC: $ultIpc = $($datos['ipc'][$ultIpc]) %."
