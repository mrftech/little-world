param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9.-]*$')]
  [string]$Version
)

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$publish = [System.IO.Path]::GetFullPath((Join-Path $root 'artifacts\desktop\win-x64'))
$releaseDir = [System.IO.Path]::GetFullPath((Join-Path $root 'artifacts\release'))
$stageDir = Join-Path $releaseDir 'staging'
$appDir = Join-Path $stageDir 'LittleWorld'
$zipName = "LittleWorld-$Version-win-x64.zip"
$zipPath = Join-Path $releaseDir $zipName
$hashPath = "$zipPath.sha256"

if (-not (Test-Path (Join-Path $publish 'LittleWorld.exe'))) {
  throw 'Build the Windows app first with pnpm run desktop:build.'
}

New-Item -ItemType Directory -Path $releaseDir -Force | Out-Null

# Only replace the release staging folder owned by this script, after checking
# its resolved path remains inside artifacts/release.
$resolvedReleaseDir = [System.IO.Path]::GetFullPath($releaseDir).TrimEnd('\') + '\'
$resolvedStageDir = [System.IO.Path]::GetFullPath($stageDir)
if (-not $resolvedStageDir.StartsWith($resolvedReleaseDir, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw 'Refusing to replace a staging path outside artifacts/release.'
}
if (Test-Path $stageDir) { Remove-Item -LiteralPath $stageDir -Recurse -Force }
New-Item -ItemType Directory -Path $appDir -Force | Out-Null

Get-ChildItem -LiteralPath $publish -File -Recurse |
  Where-Object {
    $_.Extension -ne '.pdb' -and
    $_.Name -notin @('diagnostics.json', 'startup-stage.txt', 'startup-error.txt')
  } |
  ForEach-Object {
    $relative = [System.IO.Path]::GetRelativePath($publish, $_.FullName)
    $destination = Join-Path $appDir $relative
    $parent = Split-Path -Parent $destination
    New-Item -ItemType Directory -Path $parent -Force | Out-Null
    Copy-Item -LiteralPath $_.FullName -Destination $destination
  }

Copy-Item -LiteralPath (Join-Path $root 'desktop\INSTALL-README.txt') -Destination $stageDir -Force
if (Test-Path $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
Compress-Archive -Path (Join-Path $stageDir '*') -DestinationPath $zipPath -CompressionLevel Optimal

$digest = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -LiteralPath $hashPath -Value "$digest  $zipName" -Encoding ascii
Write-Output "Created $zipPath"
Write-Output "SHA-256: $digest"
