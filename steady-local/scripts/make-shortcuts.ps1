# Creates a "Steady" shortcut on the desktop (and optionally at Windows startup).
param([switch]$Startup)
$root = Split-Path -Parent $PSScriptRoot
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { Write-Host "Node.js not found"; exit 1 }
$sh = New-Object -ComObject WScript.Shell
$targets = @([Environment]::GetFolderPath('Desktop'))
if ($Startup) { $targets += [Environment]::GetFolderPath('Startup') }
foreach ($dir in $targets) {
  $lnk = $sh.CreateShortcut((Join-Path $dir 'Steady.lnk'))
  $lnk.TargetPath = $node
  $lnk.Arguments = '"' + (Join-Path $root 'server.mjs') + '"'
  $lnk.WorkingDirectory = $root
  $lnk.WindowStyle = 7   # start minimised
  $lnk.Description = 'Steady focus coach (runs on this PC)'
  $lnk.Save()
  Write-Host " Shortcut created: $($lnk.FullName)"
}
