# =====================================================================
#   VisaFly AI - Flight Search & Visa Clearance Platform - Launcher
# =====================================================================

$Host.UI.RawUI.WindowTitle = "VisaFly AI - Starting Server..."
Clear-Host

Write-Host ""
Write-Host " ================================================================" -ForegroundColor Cyan
Write-Host "   ✈️   VisaFly AI - Intelligent Airfare & Visa Clearance        " -ForegroundColor Cyan
Write-Host " ================================================================" -ForegroundColor Cyan
Write-Host ""

$appDir = "C:\apps\Antigravity\AirFare"
$portActive = $false
try {
    $tcp = New-Object System.Net.Sockets.TcpClient
    $iar = $tcp.BeginConnect("127.0.0.1", 3850, $null, $null)
    $success = $iar.AsyncWaitHandle.WaitOne(200, $false)
    if ($success -and $tcp.Connected) {
        $tcp.EndConnect($iar)
        $tcp.Close()
        $portActive = $true
    }
    $tcp.Close()
} catch {}

if (-not $portActive) {
    Write-Host " [1/2] Starting VisaFly AI Node Server (Port 3850)..." -ForegroundColor Yellow
    $nodeExe = "node"
    if (Test-Path "C:\Program Files\nodejs\node.exe") {
        $nodeExe = "C:\Program Files\nodejs\node.exe"
    }
    Start-Process -FilePath $nodeExe -ArgumentList "server.js" -WorkingDirectory $appDir -WindowStyle Hidden
    
    $waited = 0
    while ($waited -lt 15) {
        Start-Sleep -Milliseconds 300
        try {
            $tcp = New-Object System.Net.Sockets.TcpClient
            $iar = $tcp.BeginConnect("127.0.0.1", 3850, $null, $null)
            $ok = $iar.AsyncWaitHandle.WaitOne(180, $false)
            if ($ok -and $tcp.Connected) {
                $tcp.EndConnect($iar)
                $tcp.Close()
                break
            }
            $tcp.Close()
        } catch {}
        $waited++
    }
} else {
    Write-Host " [1/2] VisaFly AI is already running on Port 3850." -ForegroundColor Green
}

Write-Host " [2/2] Opening VisaFly AI in your browser..." -ForegroundColor Cyan
Start-Process "http://localhost:3850"

Write-Host ""
Write-Host " ================================================================" -ForegroundColor Green
Write-Host "   🎉 VisaFly AI is Running at http://localhost:3850             " -ForegroundColor Green
Write-Host " ================================================================" -ForegroundColor Green
Write-Host ""

if ([Environment]::UserInteractive -and -not [Console]::IsInputRedirected) {
    Write-Host " Press any key to close..." -ForegroundColor Gray
    try { $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown") } catch {}
} else {
    Start-Sleep -Seconds 2
}
