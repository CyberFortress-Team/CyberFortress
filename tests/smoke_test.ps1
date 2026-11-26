param(
    [int]$Port = 5000,
    [string]$PythonExe = ""
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir
$BaseUrl = "http://127.0.0.1:$Port"

function Resolve-Python {
    param([string]$Candidate)
    if ($Candidate -and (Test-Path $Candidate)) {
        return $Candidate
    }
    $localPy = Join-Path $env:LOCALAPPDATA "Python\bin\python.exe"
    if (Test-Path $localPy) {
        return $localPy
    }
    $cmd = Get-Command python -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source -notlike "*WindowsApps*") {
        return $cmd.Source
    }
    throw "Could not locate a working Python executable."
}

$PyExe = Resolve-Python -Candidate $PythonExe
$TempDb = Join-Path $env:TEMP ("cyberfortress_smoke_" + [guid]::NewGuid().ToString("N") + ".db")
$LogOut = Join-Path $env:TEMP ("cyberfortress_smoke_out_" + [guid]::NewGuid().ToString("N") + ".log")
$LogErr = Join-Path $env:TEMP ("cyberfortress_smoke_err_" + [guid]::NewGuid().ToString("N") + ".log")
$HdrFile = Join-Path $env:TEMP ("cyberfortress_smoke_hdr_" + [guid]::NewGuid().ToString("N") + ".txt")
$BodyFile = Join-Path $env:TEMP ("cyberfortress_smoke_body_" + [guid]::NewGuid().ToString("N") + ".json")
$ReqFile = Join-Path $env:TEMP ("cyberfortress_smoke_req_" + [guid]::NewGuid().ToString("N") + ".json")

$proc = $null
$passed = 0
$failed = 0

function Invoke-ApiTest {
    param(
        [string]$Name,
        [string]$Method,
        [string]$Path,
        [object]$Body = $null,
        [string]$ContentType = "application/json",
        [int]$ExpectedStatus = 200,
        [hashtable]$Headers = @{},
        [scriptblock]$Assert = $null
    )

    $uri = "$BaseUrl$Path"
    $curlArgs = @("-s", "--noproxy", "*", "-X", $Method, "-D", $HdrFile, "-o", $BodyFile, "-w", "%{http_code}")

    foreach ($k in $Headers.Keys) {
        $curlArgs += @("-H", "$($k): $($Headers[$k])")
    }

    if ($null -ne $Body) {
        $payload = if ($Body -is [string]) { $Body } else { ($Body | ConvertTo-Json -Depth 6 -Compress) }
        [System.IO.File]::WriteAllText($ReqFile, $payload, [System.Text.UTF8Encoding]::new($false))
        $curlArgs += @("-H", "Content-Type: $ContentType", "--data-binary", "@$ReqFile")
    }

    $curlArgs += $uri

    $statusText = & curl.exe @curlArgs
    $status = 0
    [void][int]::TryParse(($statusText | Out-String).Trim(), [ref]$status)

    $raw = if (Test-Path $BodyFile) { Get-Content $BodyFile -Raw -Encoding UTF8 } else { "" }
    $hdrRaw = if (Test-Path $HdrFile) { Get-Content $HdrFile -Raw -Encoding UTF8 } else { "" }
    $json = $null
    if ($raw) {
        try { $json = $raw | ConvertFrom-Json } catch {}
    }

    if ($status -ne $ExpectedStatus) {
        $script:failed++
        Write-Host "[FAIL] $Name ($Method $Path) -> Expected HTTP $ExpectedStatus, got $status ($raw)" -ForegroundColor Red
        return $json
    }

    if ($null -ne $Assert) {
        try {
            & $Assert $json $hdrRaw
        } catch {
            $script:failed++
            Write-Host "[FAIL] $Name ($Method $Path) -> Assertion failed: $($_.Exception.Message)" -ForegroundColor Red
            return $json
        }
    }

    $script:passed++
    Write-Host "[PASS] $Name ($Method $Path) -> HTTP $status" -ForegroundColor Green
    return $json
}

try {
    $env:FLASK_DEBUG = "False"
    $env:FLASK_PORT = "$Port"
    $env:DATABASE_PATH = $TempDb

    Write-Host "Starting temporary CyberFortress Flask server on $BaseUrl ..." -ForegroundColor Cyan
    $proc = Start-Process -FilePath $PyExe -ArgumentList "app.py" -WorkingDirectory $ProjectRoot -PassThru -NoNewWindow -RedirectStandardOutput $LogOut -RedirectStandardError $LogErr

    $ready = $false
    for ($i = 0; $i -lt 30; $i++) {
        if ($proc.HasExited) {
            break
        }
        $probeCode = & curl.exe -s --noproxy "*" -o NUL -w "%{http_code}" --connect-timeout 1 "$BaseUrl/api/health"
        if ($probeCode -eq "200") {
            $ready = $true
            break
        }
        Start-Sleep -Milliseconds 200
    }
    if (-not $ready) {
        $errText = if (Test-Path $LogErr) { Get-Content $LogErr -Raw } else { "" }
        throw "Flask server did not become ready on $BaseUrl within timeout. $errText"
    }

    # 1. Health & OpenAPI Docs
    Invoke-ApiTest -Name "Health Check" -Method "GET" -Path "/api/health" -ExpectedStatus 200 -Assert {
        param($d, $h)
        if ($d.status -ne "online") { throw "Unexpected status" }
        if ($h -notmatch "X-Response-Time-Ms:") { throw "Missing X-Response-Time-Ms header" }
    } | Out-Null

    Invoke-ApiTest -Name "OpenAPI Docs" -Method "GET" -Path "/api/docs" -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.openapi -ne "3.0.3") { throw "Expected OpenAPI 3.0.3" }
        if ($d.endpoint_count -lt 19) { throw "Expected at least 19 endpoints" }
    } | Out-Null

    # 2. Attack & Defense Simulator
    Invoke-ApiTest -Name "List Simulation Scenarios" -Method "GET" -Path "/api/simulation/scenarios" -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.scenarios.Count -ne 4) { throw "Expected 4 scenarios" }
    } | Out-Null

    Invoke-ApiTest -Name "Run Simulation (Mitigated)" -Method "POST" -Path "/api/simulation/run" -Body @{
        scenario_id = "weak_password"
        defense_id  = "account_lockout"
    } -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.outcome -ne "Mitigated") { throw "Expected Mitigated" }
        if (-not $d.event_id) { throw "Missing created SOC event_id" }
    } | Out-Null

    Invoke-ApiTest -Name "Simulation History" -Method "GET" -Path "/api/simulation/history?limit=5" -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.count -lt 1) { throw "Expected history count >= 1" }
    } | Out-Null

    # 3. MFA Demonstration
    Invoke-ApiTest -Name "MFA Methods" -Method "GET" -Path "/api/mfa/methods" -ExpectedStatus 200 | Out-Null
    Invoke-ApiTest -Name "MFA Demo Credentials" -Method "GET" -Path "/api/mfa/demo-credentials" -ExpectedStatus 200 | Out-Null

    $loginRes = Invoke-ApiTest -Name "MFA Login Step 1" -Method "POST" -Path "/api/mfa/login" -Body @{
        username = "analyst"
        password = "CyberFortress2026!"
    } -ExpectedStatus 200 -Assert {
        param($d)
        if (-not $d.requires_mfa) { throw "Expected requires_mfa" }
    }

    Invoke-ApiTest -Name "MFA Verify Step 2" -Method "POST" -Path "/api/mfa/verify" -Body @{
        session_id = $loginRes.session_id
        otp_code   = $loginRes.demo_otp
    } -ExpectedStatus 200 -Assert {
        param($d)
        if (-not $d.verified -or -not $d.access_granted) { throw "MFA verify failed" }
    } | Out-Null

    Invoke-ApiTest -Name "MFA Compare (session_hijacking)" -Method "POST" -Path "/api/mfa/compare" -Body @{
        attack_vector = "session_hijacking"
    } -ExpectedStatus 200 -Assert {
        param($d)
        if (-not $d.comparison.with_mfa.protected) { throw "Expected with_mfa.protected = true" }
    } | Out-Null

    # 4. Phishing Quiz
    Invoke-ApiTest -Name "Quiz Submit (Pass)" -Method "POST" -Path "/api/quiz/submit" -Body @{
        quiz_type = "phishing_awareness"
        score     = 90
    } -ExpectedStatus 201 | Out-Null

    Invoke-ApiTest -Name "Quiz Submit (Low Score Alert)" -Method "POST" -Path "/api/quiz/submit" -Body @{
        quiz_type = "phishing_awareness"
        score     = 40
    } -ExpectedStatus 201 -Assert {
        param($d)
        if (-not $d.event_id) { throw "Expected SOC event_id on low quiz score" }
    } | Out-Null

    Invoke-ApiTest -Name "Quiz Results" -Method "GET" -Path "/api/quiz/results?limit=5" -ExpectedStatus 200 | Out-Null

    # 5. Password Security Checker (Zero-Storage)
    Invoke-ApiTest -Name "Password Check" -Method "POST" -Path "/api/password/check" -Body @{
        password = "River!Cloud7-Mango-Security"
    } -ExpectedStatus 200 -Assert {
        param($d)
        if (-not $d.compliance.zero_storage_policy) { throw "Zero-storage compliance flag missing" }
    } | Out-Null

    # 6. Mini SOC Dashboard & Timeline
    Invoke-ApiTest -Name "SOC Events List" -Method "GET" -Path "/api/soc/events?limit=10" -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.total -lt 9) { throw "Expected at least 9 SOC events" }
    } | Out-Null

    Invoke-ApiTest -Name "SOC Stats" -Method "GET" -Path "/api/soc/stats" -ExpectedStatus 200 | Out-Null
    Invoke-ApiTest -Name "SOC Timeline" -Method "GET" -Path "/api/soc/timeline?granularity=hour" -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.count -lt 1) { throw "Expected timeline buckets" }
    } | Out-Null

    $createdEv = Invoke-ApiTest -Name "SOC Create Event" -Method "POST" -Path "/api/soc/events" -Body @{
        event_type  = "Smoke Test Alert"
        severity    = "High"
        description = "Automated live smoke test event."
    } -ExpectedStatus 201

    Invoke-ApiTest -Name "SOC Triage Event" -Method "PATCH" -Path "/api/soc/events/$($createdEv.event_id)" -Body @{
        event_status = "Reviewed"
    } -ExpectedStatus 200 | Out-Null

    # 7. CTF Challenges & Duplicate Solve Prevention
    Invoke-ApiTest -Name "CTF Challenges List" -Method "GET" -Path "/api/ctf/challenges" -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.count -ne 4) { throw "Expected 4 CTF challenges" }
    } | Out-Null

    Invoke-ApiTest -Name "CTF Submit Challenge #3 (First)" -Method "POST" -Path "/api/ctf/submit" -Body @{
        challenge_id = 3
        flag         = "FLAG{rot13_is_not_encryption}"
    } -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.points_awarded -ne 200) { throw "Expected 200 points on first solve" }
    } | Out-Null

    Invoke-ApiTest -Name "CTF Submit Challenge #3 (Duplicate)" -Method "POST" -Path "/api/ctf/submit" -Body @{
        challenge_id = 3
        flag         = "FLAG{rot13_is_not_encryption}"
    } -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.points_awarded -ne 0 -or -not $d.already_solved) { throw "Duplicate solve must award 0 points" }
    } | Out-Null

    Invoke-ApiTest -Name "CTF Stats" -Method "GET" -Path "/api/ctf/stats" -ExpectedStatus 200 -Assert {
        param($d)
        if ($d.metrics.total_score -ne 200) { throw "Expected total_score = 200" }
    } | Out-Null

    # 8. Request Hardening & Rate Limiting (415, 413, 429)
    Invoke-ApiTest -Name "Reject Non-JSON Content-Type" -Method "POST" -Path "/api/quiz/submit" -Body "score=80" -ContentType "text/plain" -ExpectedStatus 415 | Out-Null

    $bigPayload = '{"password":"' + ('a' * 17000) + '"}'
    Invoke-ApiTest -Name "Reject Oversized Payload (>16384)" -Method "POST" -Path "/api/password/check" -Body $bigPayload -ExpectedStatus 413 | Out-Null

    $rlHeader = @{ "X-Forwarded-For" = "198.51.100.77" }
    for ($attempt = 1; $attempt -le 5; $attempt++) {
        Invoke-ApiTest -Name "Rate Limit Probe #$attempt" -Method "POST" -Path "/api/mfa/login" -Body @{
            username = "analyst"
            password = "WrongPassword!"
        } -Headers $rlHeader -ExpectedStatus 401 | Out-Null
    }
    Invoke-ApiTest -Name "Rate Limit Enforced (429)" -Method "POST" -Path "/api/mfa/login" -Body @{
        username = "analyst"
        password = "CyberFortress2026!"
    } -Headers $rlHeader -ExpectedStatus 429 | Out-Null

    Write-Host "`nSmoke Test Summary: $passed passed, $failed failed." -ForegroundColor Cyan
    if ($failed -gt 0) {
        exit 1
    }
} finally {
    if ($proc -and -not $proc.HasExited) {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
        $proc.WaitForExit()
    }
    foreach ($f in @($TempDb, "$TempDb-wal", "$TempDb-shm", $LogOut, $LogErr, $HdrFile, $BodyFile, $ReqFile)) {
        if ($f -and (Test-Path $f)) { Remove-Item -Force $f -ErrorAction SilentlyContinue }
    }
}
