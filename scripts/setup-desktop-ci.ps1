$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'This prerequisite installer is only for GitHub Actions runners.' }

# https://learn.microsoft.com/microsoft-edge/webview2/concepts/distribution
function Get-WebViewRuntimeVersion {
  foreach ($key in @(
    'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}',
    'HKCU:\Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
  )) {
    $version = (Get-ItemProperty -LiteralPath $key -Name pv -ErrorAction SilentlyContinue).pv
    if ($version -and [version]$version -gt [version]'0.0.0.0') { return $version }
  }
}

if (-not (Get-WebViewRuntimeVersion)) {
  $bootstrapper = Join-Path $env:RUNNER_TEMP 'MicrosoftEdgeWebview2Setup.exe'
  Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $bootstrapper
  $signature = Get-AuthenticodeSignature -LiteralPath $bootstrapper
  if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'O=Microsoft Corporation,') {
    throw 'The WebView2 bootstrapper does not have a valid Microsoft signature.'
  }
  $install = Start-Process -FilePath $bootstrapper -ArgumentList '/silent','/install' -WindowStyle Hidden -Wait -PassThru
  if ($install.ExitCode -ne 0) { throw "WebView2 installation failed: $($install.ExitCode)" }
}
$runtimeVersion = Get-WebViewRuntimeVersion
if (-not $runtimeVersion) { throw 'WebView2 Runtime is still missing after installation.' }
Write-Output "WebView2 Runtime: $runtimeVersion"

# Pin the compiler rather than relying on the runner's preinstalled software.
$innoInstaller = Join-Path $env:RUNNER_TEMP 'innosetup-6.7.1.exe'
Invoke-WebRequest 'https://github.com/jrsoftware/issrc/releases/download/is-6_7_1/innosetup-6.7.1.exe' -OutFile $innoInstaller
$expectedHash = '4d11e8050b6185e0d49bd9e8cc661a7a59f44959a621d31d11033124c4e8a7b0'
if ((Get-FileHash -LiteralPath $innoInstaller -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expectedHash) {
  throw 'Inno Setup installer checksum mismatch.'
}
$install = Start-Process -FilePath $innoInstaller -ArgumentList '/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/SP-' -WindowStyle Hidden -Wait -PassThru
if ($install.ExitCode -ne 0) { throw "Inno Setup installation failed: $($install.ExitCode)" }
Write-Output 'Inno Setup 6.7.1 is ready.'
