# SurveyPro Basic for Android

This local v1.1.3 update builds on the signed Android v1.1.2 release (9a5c12e). It uses package `io.github.vineet0707.surveypro.basic`, version code 10103, Android 8.0 (API 26) or later and a current Android System WebView. It targets Android 16 (API 36).

The Android host uses a software layer for the WebView to reduce the time spent rendering the first frame on SwiftShader. Android still accelerates the surrounding window. The splash screen, project storage origin, local assets and calculation code are unchanged. Bitmap drawing can use extra memory and CPU during scrolling, so check performance on target devices before distribution.

The CSV importer accepts Windows, Unix and classic Mac record endings in a single file. It preserves line breaks inside quoted observations and still rejects conflicting settings. Calculations and project storage are unchanged.

The Android build pre-renders the decorative contour lines to reduce launch work. Survey plots still use the field-book data. The Android navigation bar retains its contrasting background in portrait and landscape.

## Installation and projects

Transfer `SurveyPro-Basic-1.1.3.apk` to the phone. Open the file from the phone's file manager and review the Android installer prompt. Use only trusted copies. Check the SHA-256 file supplied alongside the APK if transferring it through another device. When updating an existing installation, use the same signing key and install over the previous version to retain local storage.

The APK contains the dashboard, field books, calculators, diagrams, fonts, icon, wordmark and notices. The manifest requests no permissions. First launch requires no network connection. On Android 12 and later the system controls the first splash frame and uses the app's adaptive icon on teal. The app's loading view also includes the SurveyPro wordmark.

The Android app and browser have separate storage. To transfer a project, use **Export CSV** in its field book and **Import CSV** in the other app. The observation export retains inputs and settings. Results CSV is a report. Back up important field books before uninstalling or clearing app data.

## Building on Windows

Use PowerShell 7.3+, Node.js 24, pnpm 11, JDK 21, and Android SDK Platform 36 and Build Tools 36.0.0. Set `JAVA_HOME` and `ANDROID_HOME`, or supply explicit `-Tools` and `-Platform` paths to the script. Run from the repository root.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd test
./android/build.ps1 -Unsigned
```

The build uses Vite in Android mode and bundles all runtime assets into one local HTML document. AAPT2 compiles the resources and manifest. Javac and D8 build the native host. Zipalign and apksigner handle the release archive. No Gradle installation or signing service is needed.

For a new independent distribution only, run `./android/build.ps1 -InitializeKey` once to generate a local release key. Do not initialize another key for an existing release. For subsequent builds on the original signing machine, run these commands.

```powershell
./android/build.ps1
node android/check.mjs
```

The signed APK and SHA-256 file appear in `releases/`. The signing key and its Windows DPAPI-protected password are stored under `%LOCALAPPDATA%\SurveyPro\Signing\Basic`, outside this repository. This Windows profile is needed to decrypt the password. Preserve a secure private backup of the key and a recoverable password in a password manager before replacing this PC or profile. Never distribute signing materials. Updates need the same application ID and signing key. Increment the version code for the next release.

## Verification

`android/check.mjs` uses Chrome, Playwright and Windows tar to open the signed APK's actual HTML with networking disabled. It checks storage, navigation, CSV input, simulated native export messages, levelling and polygon area. This is a browser test of the embedded app.

For device testing, install the APK on a spare Android device, enable airplane mode before first launch, and verify the launcher icon, startup, field-book editing, rotation and Back. Save observations with the Android document picker. Close and reopen the app, then import the saved CSV and compare the raw observations. Avoid clearing storage on a device with real projects.

## Measuring offline startup

Use a dedicated Android emulator on Windows with PowerShell 7.4 or newer. Turn off networking, launch the installed build, and leave the dashboard fully drawn at the top of the page. Use synthetic projects. The script takes a temporary reference screenshot, force-stops only SurveyPro Basic before each run, and leaves the app data intact. Keep the screen unlocked and at the same size throughout.

```powershell
./android/measure-startup.ps1 -Serial emulator-5554 -Adb "$env:ANDROID_HOME/platform-tools/adb.exe" -Runs 5
```

Replace the example serial with the emulator ID listed by `adb devices`. Compare the median `DashboardMs` across builds using the same device, graphics backend and projects. Each run starts before the launch command and ends when a sampled screen matches the reference. The check uses a 1,000-point grid, allows small colour differences and ignores system bars. It includes screenshot and polling overhead. `AndroidMs` records the earlier Android activity launch milestone. A visual match alone cannot prove touch responsiveness, so also open a project and exercise input, scrolling, plotting and CSV transfer.
