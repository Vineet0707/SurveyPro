#Requires -Version 7.4
# Windows only. Start with the unlocked test emulator on the Basic dashboard.
param(
    [Parameter(Mandatory)][ValidatePattern('^emulator-[0-9]+$')][string]$Serial,
    [string]$Adb = 'adb.exe',
    [ValidateRange(1, 50)][int]$Runs = 5
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Add-Type -AssemblyName System.Drawing
$package = 'io.github.vineet0707.surveypro.basic'
function Invoke-EmulatorAdb { & $Adb -s $Serial @args }

if ((Invoke-EmulatorAdb shell getprop ro.kernel.qemu) -ne '1') { throw 'Use an Android emulator.' }
if (!(Invoke-EmulatorAdb shell dumpsys connectivity | Select-String 'Active default network: none')) {
    throw 'Disable the network for a repeatable offline test.'
}
$focus = Invoke-EmulatorAdb shell dumpsys activity activities | Select-String 'topResumedActivity|mResumedActivity'
if (!($focus | Select-String -SimpleMatch "$package/")) { throw 'Open the Basic dashboard first.' }

# Binary redirection requires PowerShell 7.4 or newer. Keep screen captures temporary.
$frame = [IO.Path]::GetTempFileName()
function Read-EmulatorFrame {
    & $Adb -s $Serial exec-out screencap -p > $frame
    $source = [Drawing.Bitmap]::FromFile($frame)
    try { return [Drawing.Bitmap]::new($source) } finally { $source.Dispose() }
}
function Test-DashboardFrame($image, $reference) {
    if ($image.Size -ne $reference.Size) { throw 'Display geometry changed during the test.' }
    # Ignore system bars and small pixel differences from antialiasing.
    $diff = 0
    for ($y = 10; $y -lt 90; $y += 2) {
        for ($x = 2; $x -lt 100; $x += 4) {
            $px = [int]($image.Width * $x / 100)
            $py = [int]($image.Height * $y / 100)
            $a = $image.GetPixel($px, $py)
            $b = $reference.GetPixel($px, $py)
            if ([Math]::Abs($a.R-$b.R) + [Math]::Abs($a.G-$b.G) + [Math]::Abs($a.B-$b.B) -gt 36) {
                $diff++
                if ($diff -gt 30) { return $false }
            }
        }
    }
    return $true
}
try {
    $reference = Read-EmulatorFrame
    for ($i = 1; $i -le $Runs; $i++) {
        Invoke-EmulatorAdb shell am force-stop $package
        Start-Sleep -Milliseconds 450
        $watch = [Diagnostics.Stopwatch]::StartNew()
        $launch = Invoke-EmulatorAdb shell am start -W -n "$package/.SurveyActivity"
        if (!($launch -match 'Status: ok')) { throw "Could not start SurveyPro. $launch" }
        $frames = 0
        do {
            $image = Read-EmulatorFrame
            try { $matched = Test-DashboardFrame $image $reference } finally { $image.Dispose() }
            $frames++
            if (!$matched) { Start-Sleep -Milliseconds 175 }
        } while (!$matched -and $watch.Elapsed.TotalSeconds -lt 20)
        $elapsed = $watch.ElapsedMilliseconds
        if (!$matched) { throw "Run $i did not reach the reference dashboard within 20 seconds." }
        [pscustomobject]@{
            Run = $i
            AndroidMs = [int](($launch -match '^TotalTime:')[0] -split ' ')[1]
            DashboardMs = $elapsed
            Frames = $frames
        }
    }
} finally {
    if ($reference) { $reference.Dispose() }
    Remove-Item -LiteralPath $frame -ErrorAction SilentlyContinue
}
