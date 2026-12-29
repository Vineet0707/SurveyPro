# Requires Windows PowerShell 7.3+, Node 24, pnpm 11, JDK 21 and Android SDK 36.
param(
    [string]$Tools = "$env:ANDROID_HOME\build-tools\36.0.0",
    [string]$Platform = "$env:ANDROID_HOME\platforms\android-36\android.jar",
    [switch]$InitializeKey,
    [switch]$Unsigned
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Set-StrictMode -Version Latest
$jdk = Join-Path $env:JAVA_HOME 'bin'
$Tools = (Resolve-Path -LiteralPath $Tools).Path
$Platform = (Resolve-Path -LiteralPath $Platform).Path
Push-Location (Split-Path $PSScriptRoot)
try {
    $build = (New-Item -ItemType Directory -Path ("tmp/android-"+[guid]::NewGuid().ToString('N'))).FullName
    $classes = (New-Item -ItemType Directory -Path "$build/classes").FullName
    $dex = (New-Item -ItemType Directory -Path "$build/dex").FullName
    $aapt = Join-Path $Tools 'aapt2.exe'
    $result = (New-Item -ItemType Directory -Path releases -Force).FullName
    $version = (Get-Content -Raw package.json | ConvertFrom-Json).version
    if (!(Select-String -Quiet -SimpleMatch -Path android/AndroidManifest.xml -Pattern ('android:versionName="' + $version + '"'))) {
        throw 'Android and package versions differ.'
    }
    $apk = Join-Path $result "SurveyPro-Basic-$version.apk"

    pnpm.cmd exec tsc --noEmit
    pnpm.cmd exec vite build --mode android --outDir "$build/web"
    node android/assets.mjs $build
    & $aapt compile --dir "$build/res" -o "$build/resources.zip"
    & $aapt link -o "$build/app.apk" -I $Platform --manifest android/AndroidManifest.xml --java "$build/generated" -A "$build/assets" "$build/resources.zip"
    $javaSources = (Get-ChildItem -LiteralPath 'android/src',"$build/generated" -Recurse -Filter '*.java').FullName
    & "$jdk/javac.exe" -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$Platform;$Tools/core-lambda-stubs.jar" -d $classes @javaSources
    & "$jdk/jar.exe" cf "$build/compiled.jar" -C $classes .
    & "$jdk/java.exe" -Xmx384m -cp "$Tools/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib $Platform --output $dex "$build/compiled.jar"
    & "$jdk/jar.exe" uf "$build/app.apk" -C $dex classes.dex
    & "$Tools/zipalign.exe" -p 4 "$build/app.apk" "$build/aligned.apk"
    Write-Host "Build directory $build"
    if ($Unsigned) { return }

    # The signing identity is outside the repository. Keep the password protected by Windows DPAPI.
    $dir = Join-Path $env:LOCALAPPDATA 'SurveyPro\Signing\Basic'
    $key = Join-Path $dir 'release.p12'
    $secret = Join-Path $dir 'password.dpapi'
    if ($InitializeKey) {
        if (Test-Path -LiteralPath $dir) { throw 'A signing directory already exists. Refusing to replace it.' }
        New-Item -ItemType Directory -Path $dir | Out-Null
        $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
        icacls.exe $dir /inheritance:r /grant:r ("*"+$sid+':(OI)(CI)F') | Out-Null
        $env:SURVEYPRO_KEYPASS = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(36))
        ConvertTo-SecureString -String $env:SURVEYPRO_KEYPASS -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $secret -Encoding ascii
        & "$jdk/keytool.exe" -genkeypair -keystore $key -storetype PKCS12 -alias surveypro-basic -storepass:env SURVEYPRO_KEYPASS -keypass:env SURVEYPRO_KEYPASS -keyalg RSA -keysize 3072 -validity 12000 -dname 'CN=SurveyPro Basic' -noprompt
    } else {
        if (!(Test-Path -LiteralPath $key) -or !(Test-Path -LiteralPath $secret)) {
            throw 'Missing release key. Restore the original for updates. Only use -InitializeKey for the first release.'
        }
        $secure = Get-Content -LiteralPath $secret | ConvertTo-SecureString
        $env:SURVEYPRO_KEYPASS = [System.Net.NetworkCredential]::new('', $secure).Password
    }
    $signer = Join-Path $Tools 'lib/apksigner.jar'
    & "$jdk/java.exe" -jar $signer sign --ks $key --ks-key-alias surveypro-basic --ks-pass env:SURVEYPRO_KEYPASS --key-pass env:SURVEYPRO_KEYPASS --v4-signing-enabled false --out "$build/signed.apk" "$build/aligned.apk"
    Remove-Item Env:SURVEYPRO_KEYPASS
    & "$jdk/java.exe" -jar $signer verify --verbose --print-certs "$build/signed.apk"
    & "$Tools/zipalign.exe" -c 4 "$build/signed.apk"
    & $aapt dump badging "$build/signed.apk" | Select-String 'package:|launchable|sdkVersion|targetSdkVersion|uses-permission'
    Copy-Item -LiteralPath "$build/signed.apk" -Destination $apk
    $hash = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  $(Split-Path $apk -Leaf)" | Set-Content -LiteralPath "$apk.sha256" -Encoding ascii
    Write-Host "Signed $apk"
    Write-Host "SHA-256 $hash"
} finally {
    Remove-Item Env:SURVEYPRO_KEYPASS -ErrorAction SilentlyContinue
    Pop-Location
}
