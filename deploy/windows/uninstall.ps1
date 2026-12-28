# Stops the academy and removes both tasks. Data, backups and settings stay where they are.
$ErrorActionPreference = "Stop"
foreach ($name in "KAD ELEVATE", "KAD ELEVATE backup") {
  if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) {
    Stop-ScheduledTask -TaskName $name
    Unregister-ScheduledTask -TaskName $name -Confirm:$false
  }
}
Write-Host "Removed. The data folder was not touched."
