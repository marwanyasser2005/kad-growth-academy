# Runs the academy as a scheduled task that starts with Windows, and makes a backup every night.
# Open PowerShell as administrator in the program folder:  powershell -ExecutionPolicy Bypass -File deploy\windows\install.ps1
# Before that: npm ci, npm run build, and a filled copy of deploy\env\production.env.example.
param(
  [string]$Program = (Resolve-Path "$PSScriptRoot\..\..").Path,
  [string]$Settings = "$env:ProgramData\KadElevate\production.env",
  [string]$BackupTime = "02:17"
)
$ErrorActionPreference = "Stop"
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw "Install Node.js 22.16 or newer first: https://nodejs.org" }
if ([version](& $node -p "process.versions.node") -lt [version]"22.16.0") { throw "Node.js 22.16 or newer is needed" }
if (-not (Test-Path "$Program\dist\index.html")) { throw "Run 'npm ci' and 'npm run build' in $Program first" }
if (-not (Test-Path $Settings)) { throw "Create $Settings from deploy\env\production.env.example first" }

# Only the service account and administrators may open settings, data and backups.
$folder = Split-Path $Settings
icacls $folder /inheritance:r /grant "*S-1-5-19:(OI)(CI)M" "*S-1-5-32-544:(OI)(CI)F" | Out-Null

$account = New-ScheduledTaskPrincipal -UserId "S-1-5-19" -LogonType ServiceAccount
$common = "--disable-warning=ExperimentalWarning --env-file=`"$Settings`""
$service = New-ScheduledTaskAction -Execute $node -Argument "$common backend\server.mjs" -WorkingDirectory $Program
$options = New-ScheduledTaskSettingsSet -RestartCount 99 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName "KAD ELEVATE" -Action $service -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $options -Principal $account -Force | Out-Null

$backup = New-ScheduledTaskAction -Execute $node -Argument "$common backend\backup.mjs --keep 30" -WorkingDirectory $Program
$night = New-ScheduledTaskSettingsSet -StartWhenAvailable
Register-ScheduledTask -TaskName "KAD ELEVATE backup" -Action $backup -Trigger (New-ScheduledTaskTrigger -Daily -At $BackupTime) -Settings $night -Principal $account -Force | Out-Null

Start-ScheduledTask -TaskName "KAD ELEVATE"
Start-Sleep -Seconds 4
& $node "--env-file=$Settings" "$Program\backend\status.mjs"
Write-Host "The first line may say that no backup exists yet. Run it now with: Start-ScheduledTask 'KAD ELEVATE backup'"
Write-Host "Next: put Caddy or IIS with HTTPS in front of it. See docs\OPERATIONS.md"
