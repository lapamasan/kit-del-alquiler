# Vigila si el BOE ha actualizado el texto consolidado de las normas que usa la web.
# Compara la "fecha_actualizacion" de cada norma con la guardada en scripts/normativa-vigilada.json.
# - Si nada cambia: termina con código 0.
# - Si algo cambia: escribe el resumen en scripts/cambios-boe.md, actualiza la fecha guardada
#   y termina con código 0 (el flujo de GitHub abre un aviso si existe cambios-boe.md).
# Uso: powershell -ExecutionPolicy Bypass -File scripts/vigilar-boe.ps1

$ErrorActionPreference = 'Stop'
$fichero = Join-Path $PSScriptRoot 'normativa-vigilada.json'
$salida = Join-Path $PSScriptRoot 'cambios-boe.md'
if (Test-Path $salida) { Remove-Item $salida }

$vigiladas = Get-Content $fichero -Raw -Encoding UTF8 | ConvertFrom-Json
$cambios = @()
foreach ($n in $vigiladas.normas) {
  $url = "https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/$($n.id)/metadatos"
  $r = Invoke-WebRequest -UseBasicParsing -Uri $url -Headers @{ Accept = 'application/json' } -TimeoutSec 60
  $j = ([System.Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())) | ConvertFrom-Json
  $d = @($j.data)[0]
  $nueva = [string]$d.fecha_actualizacion
  Write-Host "$($n.nombre): $nueva (guardada: $($n.fecha_actualizacion))"
  if ($nueva -and $nueva -ne $n.fecha_actualizacion) {
    $cambios += "- **$($n.nombre)** ($($n.id)): actualizada en el BOE el $nueva (antes $($n.fecha_actualizacion)). Derogada: $($d.estatus_derogacion). Texto: https://www.boe.es/buscar/act.php?id=$($n.id)"
    $n.fecha_actualizacion = $nueva
  }
}

if ($cambios.Count -gt 0) {
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  $texto = "El BOE ha actualizado normas que usa Kit del Alquiler. Revisa si cambian los calculos, las guias o las cartas:`n`n" + ($cambios -join "`n") + "`n`nCuando lo revises, actualiza KA.REVISION_LEGAL en web/assets/comun.js y el registro de cambios de web/guia/."
  [System.IO.File]::WriteAllText($salida, $texto, $utf8)
  $vigiladas.revisado = (Get-Date).ToString('yyyy-MM-dd')
  [System.IO.File]::WriteAllText($fichero, ($vigiladas | ConvertTo-Json -Depth 5), $utf8)
  Write-Host "CAMBIOS DETECTADOS: $($cambios.Count). Ver scripts/cambios-boe.md"
} else {
  Write-Host 'Sin cambios en la normativa vigilada.'
}
