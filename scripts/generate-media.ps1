# Local prototype media preparation. No network or cloud speech services.
$ErrorActionPreference = 'Stop'
$taskRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$scratch = Join-Path $taskRoot 'artifacts\audio-source'
$audioOutput = Join-Path $taskRoot 'public\audio'
New-Item -ItemType Directory -Path $scratch, $audioOutput -Force | Out-Null
Add-Type -AssemblyName System.Speech
$speaker = [System.Speech.Synthesis.SpeechSynthesizer]::new()
$speaker.SelectVoice('Microsoft Zira Desktop')
$speaker.Rate = -1
$speaker.Volume = 80
foreach ($animal in @('cow','sheep','pig','horse','duck','dog')) {
  $speaker.SetOutputToWaveFile((Join-Path $scratch "$animal.wav"))
  $speaker.Speak($animal)
  $speaker.SetOutputToNull()
}
$speaker.Dispose()
python (Join-Path $PSScriptRoot 'prepare-audio.py') $scratch $audioOutput
if ($LASTEXITCODE -ne 0) { throw 'Audio preparation failed' }

Add-Type -AssemblyName System.Drawing
foreach ($size in @(192,512)) {
  $bitmap = [System.Drawing.Bitmap]::new($size, $size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#f8f7ef'))
  $graphics.ScaleTransform($size / 192.0, $size / 192.0)
  $dark = [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml('#355c43'))
  $light = [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml('#8fa56f'))
  $pen = [System.Drawing.Pen]::new($dark, 10)
  $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $graphics.DrawLine($pen, 96, 153, 96, 91)
  $leaf = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $leaf.AddBezier(96,115,37,121,28,66,36,44)
  $leaf.AddBezier(36,44,89,40,109,72,96,115)
  $graphics.FillPath($light,$leaf)
  $leaf2 = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $leaf2.AddBezier(96,92,90,39,128,18,165,25)
  $leaf2.AddBezier(165,25,169,75,143,105,96,92)
  $graphics.FillPath($dark,$leaf2)
  $bitmap.Save((Join-Path $taskRoot "public\icon-$size.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $leaf.Dispose(); $leaf2.Dispose(); $pen.Dispose(); $dark.Dispose(); $light.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
}
Write-Output 'Prepared original icons and local prototype audio.'
