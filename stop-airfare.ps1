# =====================================================================
#   VisaFly AI - Server Shutdown
# =====================================================================

$Host.UI.RawUI.WindowTitle = "VisaFly AI - Stopping Server..."
Clear-Host

Write-Host ""
Write-Host " ================================================================" -ForegroundColor Red
Write-Host "   🛑  VisaFly AI - Server Shutdown                              " -ForegroundColor Red
Write-Host " ================================================================" -ForegroundColor Red
Write-Host ""

Write-Host " Stopping VisaFly AI on Port 3850..." -NoNewline
$portConns = Get-NetTCPConnection -LocalPort 3850 -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    Where-Object { $_ -gt 0 }

if ($portConns) {
    foreach ($p in $portConns) {
        Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
    }
    Write-Host " [✓] STOPPED" -ForegroundColor Green
} else {
    $procs = Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -like "*AirFare*" }
    if ($procs) {
        foreach ($p in $procs) {
            Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
        }
        Write-Host " [✓] STOPPED" -ForegroundColor Green
    } else {
        Write-Host " [✓] (Not running)" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host " ================================================================" -ForegroundColor Green
Write-Host "   ✨ VisaFly AI Safely Stopped!                                 " -ForegroundColor Green
Write-Host " ================================================================" -ForegroundColor Green
Write-Host ""

if ([Environment]::UserInteractive -and -not [Console]::IsInputRedirected) {
    Write-Host " Press any key to close..." -ForegroundColor Gray
    try { $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown") } catch {}
} else {
    Start-Sleep -Seconds 2
}
