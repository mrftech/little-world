param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^desktop-v\d+\.\d+\.\d+-preview(\.\d+)?$')]
  [string]$Version
)

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$releaseDir = [System.IO.Path]::GetFullPath((Join-Path $root 'artifacts\release'))
$stagedApp = Join-Path $releaseDir 'staging\LittleWorld\LittleWorld.exe'
$script = Join-Path $root 'desktop\installer\LittleWorld.iss'
$compilerCandidates = @(
  (Join-Path ${env:ProgramFiles(x86)} 'Inno Setup 6\ISCC.exe'),
  (Join-Path $env:ProgramFiles 'Inno Setup 6\ISCC.exe')
)
$compiler = $compilerCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if (-not (Test-Path -LiteralPath $stagedApp)) {
  throw 'Create the portable staging files first with pnpm run desktop:package.'
}
if (-not $compiler) {
  throw 'Inno Setup 6 is required. Install it from https://jrsoftware.org/isinfo.php and rerun this command.'
}

$appVersion = $Version -replace '^desktop-v', ''
$env:LITTLEWORLD_APP_VERSION = $appVersion
$env:LITTLEWORLD_RELEASE_TAG = $Version
try {
  & $compiler /Qp "/O$releaseDir" $script
  if ($LASTEXITCODE -ne 0) { throw "Inno Setup compilation failed with exit code $LASTEXITCODE." }
} finally {
  Remove-Item Env:\LITTLEWORLD_APP_VERSION -ErrorAction SilentlyContinue
  Remove-Item Env:\LITTLEWORLD_RELEASE_TAG -ErrorAction SilentlyContinue
}

$setupName = "LittleWorld-Setup-$Version-win-x64.exe"
$setupPath = Join-Path $releaseDir $setupName
if (-not (Test-Path -LiteralPath $setupPath)) {
  throw "Inno Setup completed without creating $setupName."
}
$hashPath = "$setupPath.sha256"
$digest = (Get-FileHash -LiteralPath $setupPath -Algorithm SHA256).Hash.ToLowerInvariant()
Set-Content -LiteralPath $hashPath -Value "$digest  $setupName" -Encoding ascii
Write-Output "Created $setupPath"
Write-Output "SHA-256: $digest"
