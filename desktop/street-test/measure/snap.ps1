# Says for each line it reads ("pid pid ...") what the threads of these programs and the graphics chips have worked so far, in milliseconds.
$ErrorActionPreference = 'SilentlyContinue'
while ($null -ne ($line = [Console]::In.ReadLine())) {
  $pids = $line.Trim().Split(' ') | % { [int]$_ }
  $at = [Diagnostics.Stopwatch]::GetTimestamp() * 1000.0 / [Diagnostics.Stopwatch]::Frequency
  $t = @{}
  foreach ($i in $pids) { foreach ($h in (Get-Process -Id $i).Threads) { $t["$i/$($h.Id)"] = $h.TotalProcessorTime.TotalMilliseconds } }
  $at2 = [Diagnostics.Stopwatch]::GetTimestamp() * 1000.0 / [Diagnostics.Stopwatch]::Frequency
  $g = @{}
  Get-CimInstance Win32_PerfRawData_GPUPerformanceCounters_GPUEngine | ? { $_.RunningTime -gt 0 } | % { $g[$_.Name] = $_.RunningTime / 10000.0 }
  $mem = @{}
  Get-CimInstance Win32_PerfRawData_GPUPerformanceCounters_GPUProcessMemory | ? { $n = $_.Name; $pids | ? { $n -like "pid_${_}_*" } } | % { $mem[$_.Name] = [math]::Round(($_.DedicatedUsage + $_.SharedUsage) / 1MB) }
$c = Get-CimInstance Win32_PerfRawData_PerfOS_Processor -Filter "Name='_Total'"; $n = [Environment]::ProcessorCount; $all = ($c.Timestamp_Sys100NS - $c.PercentIdleTime) * $n / 10000.0
  $at3 = [Diagnostics.Stopwatch]::GetTimestamp() * 1000.0 / [Diagnostics.Stopwatch]::Frequency
  $ws = @{}; foreach ($i in $pids) { $ws["$i"] = [math]::Round((Get-Process -Id $i).PrivateMemorySize64 / 1MB) }
  [Console]::Out.WriteLine((@{ at = $at; at2 = $at2; at3 = $at3; threads = $t; chip = $g; others = $all; memory = $ws; video = $mem } | ConvertTo-Json -Compress)); [Console]::Out.Flush()
}
