& {
  # Misuri PC detection (Windows). Read-only: lists part names and sizes.
  # No serial numbers, user names or files are collected, and nothing is sent anywhere.
  # For graphics cards only the 4-digit maker code of the card is kept (for example 1682 = XFX).
  $ErrorActionPreference = 'SilentlyContinue'
  $board = Get-CimInstance Win32_BaseBoard | Select-Object -First 1
  $cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
  # The registry holds the real video memory size (WMI stops at 4GB).
  $video = @{}
  Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}\0*' | ForEach-Object {
    $bytes = $_.'HardwareInformation.qwMemorySize'
    if ($_.DriverDesc -and $bytes) { $video[$_.DriverDesc] = [math]::Round($bytes / 1GB) }
  }
  [ordered]@{
    misuri = 1
    board  = ('{0} {1}' -f $board.Manufacturer, $board.Product).Trim()
    cpu    = "$($cpu.Name)".Trim()
    gpus   = @(Get-CimInstance Win32_VideoController | ForEach-Object {
      $maker = if ("$($_.PNPDeviceID)" -match 'SUBSYS_[0-9A-F]{4}([0-9A-F]{4})') { $Matches[1] } else { '' }
      @{ name = "$($_.Name)"; vram = $video[$_.Name]; maker = $maker }
    })
    ram    = @(Get-CimInstance Win32_PhysicalMemory | ForEach-Object {
      @{ gb = [math]::Round($_.Capacity / 1GB); type = [int]$_.SMBIOSMemoryType; speed = [int]$_.ConfiguredClockSpeed }
    })
    disks  = @(Get-PhysicalDisk | Where-Object { "$($_.BusType)" -ne 'USB' } | ForEach-Object {
      @{ gb = [math]::Round($_.Size / 1e9); media = "$($_.MediaType)"; bus = "$($_.BusType)" }
    })
  } | ConvertTo-Json -Depth 4 -Compress
}
