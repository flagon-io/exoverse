# Ends the browsers of these measurements, and no others: those whose profile lies in the folder that is named
param([string]$folder)
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | ? { $_.CommandLine -like "*$folder*" } | % { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | ? { $_.CommandLine -like "*street-test*snap.ps1*" } | % { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
