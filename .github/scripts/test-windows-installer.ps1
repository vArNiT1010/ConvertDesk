$ErrorActionPreference = 'Stop'
$installers = @(Get-ChildItem -Path release -Filter '*.exe' -File)
if ($installers.Count -ne 1) { throw "Expected one Windows installer." }

$setup = Start-Process -FilePath $installers[0].FullName -ArgumentList '/S' -PassThru -Wait
if ($setup.ExitCode -ne 0) { throw "Installer failed with exit code $($setup.ExitCode)." }

$exe = Join-Path $env:LOCALAPPDATA 'Programs/ConvertDesk/ConvertDesk.exe'
if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw "Installed executable missing: $exe" }
$expected = (Resolve-Path -LiteralPath $exe).Path
$desktop = [Environment]::GetFolderPath('DesktopDirectory')
$programs = [Environment]::GetFolderPath('Programs')
$shell = New-Object -ComObject WScript.Shell
foreach ($folder in @($desktop, $programs)) {
    $link = Join-Path $folder 'ConvertDesk.lnk'
    if (-not (Test-Path -LiteralPath $link -PathType Leaf)) { throw "Shortcut missing: $link" }
    $target = $shell.CreateShortcut($link).TargetPath
    if (-not (Test-Path -LiteralPath $target -PathType Leaf)) { throw "Shortcut target missing: $target" }
    if ((Resolve-Path -LiteralPath $target).Path -ne $expected) { throw "Unexpected shortcut target: $target" }
}

$app = Start-Process -FilePath $exe -ArgumentList '--smoke-test' -PassThru
if (-not $app.WaitForExit(60000)) { $app.Kill(); throw 'Installed app test timed out.' }
if ($app.ExitCode -ne 0) { throw "Installed app test failed: $($app.ExitCode)" }
Write-Output 'Installer, shortcuts and installed app passed.'
