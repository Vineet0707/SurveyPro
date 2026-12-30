# SurveyPro Basic for Android

This local v1.1.2 update builds on the signed Android v1.1.1 release (32efa6c). It uses package `io.github.vineet0707.surveypro.basic`, version code 10102, Android 8.0 (API 26) or later and a current Android System WebView. It targets Android 16 (API 36).

The CSV importer accepts Windows, Unix and classic Mac record endings in a single file. It preserves line breaks inside quoted observations and still rejects conflicting settings. Calculations and project storage are unchanged.

The Android build pre-renders the decorative contour lines to reduce launch work. Survey plots still use the field-book data. This update improves navigation bar contrast and gives long results and observation numbers room on narrow screens.

## Installation and projects

Transfer `SurveyPro-Basic-1.1.2.apk` to the phone. Open the file from the phone's file manager and review the Android installer prompt. Use only trusted copies. Check the SHA-256 file supplied alongside the APK if transferring it through another device. When updating an existing installation, use the same signing key and install over the previous version to retain local storage.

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
