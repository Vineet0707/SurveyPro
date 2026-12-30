# SurveyPro

SurveyPro is a local-first field book and surveying calculator for civil engineering students and field surveyors. It runs in a browser with React, TypeScript and Vite. All calculations, storage, fonts and diagrams run locally. There is no account, analytics, paid API or cloud backend.

![SurveyPro dashboard with four survey tools and three sample projects](docs/dashboard.png)

## Run the application

Use Node.js 24, pnpm 11.25.0 and a current browser. If you have Node and npm only, run `npm install --global pnpm@11.25.0` once. The first dependency install needs internet access. Run these commands in the repository root.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm preview --host 127.0.0.1 --port 4173
```

Open [SurveyPro on this computer](http://127.0.0.1:4173/). Wait for **Offline ready** before disconnecting. Reload the same address to verify offline access before leaving for the field. Stop the preview server with Ctrl+C. On Windows PowerShell, use `pnpm.cmd` in place of `pnpm` if script execution is restricted.

For development, run `pnpm dev --host 127.0.0.1` and open [the development server](http://127.0.0.1:5173/). Offline caching is enabled in production builds only. Development and preview use separate browser storage.

### Install SurveyPro Basic

**[Download Android APK](https://github.com/Vineet0707/SurveyPro/releases/download/v1.1.3/SurveyPro-Basic-1.1.3.apk)** · v1.1.3 · 689 KiB · Android 8.0+ with an updated Android System WebView

The signed Android app runs offline from first launch. To update from an earlier version, back up your field books and install the new APK over the previous version. Use **Export CSV** in the browser and **Import CSV** in the Android app to transfer projects between their separate storage areas. See the [GitHub Release](https://github.com/Vineet0707/SurveyPro/releases/tag/v1.1.3) for the checksum and [Android build instructions](https://github.com/Vineet0707/SurveyPro/tree/v1.1.3/android).

#### Install the web app

Open [SurveyPro Basic](https://vineet0707.github.io/SurveyPro/) in a regular browser window and choose **Install app** beside **Survey tools**. The browser controls whether a native prompt is available.

- **Android** — In Chrome, select **Install on this device** when offered, or use **More → Add to Home screen → Install**.
- **iPhone** — In Safari, select **Share → Add to Home Screen**, enable **Open as Web App** if shown, then tap **Add**.
- **Desktop** — Use the install icon in Chrome or Edge, or choose **File → Add to Dock** in Safari on a supported Mac.

Open the installed app while online and wait for **Offline ready**. Try closing it and reopening in airplane mode. An installed app can have separate storage, particularly on iPhone. Back up important projects using **Export CSV** in the original browser and import them into the app if needed.

The build generates standard PNG icons, a maskable Android icon, an Apple touch icon and portrait and landscape startup images for common iPhone screens. The operating system controls the native splash screen. A matching in-page launch screen appears while the app loads. All assets are local.

### Offline use and storage

- The production build is the entire `dist/` folder. Serve it from a trusted HTTPS origin or a server on the same device's loopback address. Opening `index.html` directly does not provide offline operation. A phone's loopback address points to the phone itself.
- Load the app once on each device. The service worker caches versioned application files. To pick up a new build, load it online, close all tabs for this site and reopen it. Browser storage eviction can remove cached files.
- Projects autosave to this browser's local storage for this exact origin, including the port. Data is unencrypted. Use one editing tab. If storage is full, unavailable or changed in another tab, heed the warning and export your work. Clearing site data, changing browser profiles or leaving private browsing may make projects unavailable.
- **Export CSV** backs up the observations and settings for one project. Save a separate copy before clearing storage. **Results CSV** includes the currently displayed calculations and is intended for review. Use the observation export for reimport.

## Use the field book

Choose **New project** or a survey tool, enter the project name and optional location, then create the project. Each project holds one field book. The three sample projects contain invented readings. The project menu lets you rename, duplicate, export or delete a project. Deletion requires confirmation. Use **Projects** to search by name, location or survey type.

Add or delete observations, edit a reading in place and use **Undo** for recent field-book edits in the current session. On narrow screens each observation has its own labelled fields. **Settings** offers larger text. Expand **Formulas and calculations** to see the substitutions. Invalid input stays editable and suppresses results. An open levelling run shows provisional levels.

| Tool | Tasks |
| --- | --- |
| Levelling | Height of instrument (HI), rise and fall, benchmarks (BM), change points (CP), arithmetic and known-RL closure checks |
| Traverse | Raw increments and coordinates, linear misclosure, relative precision, optional Bowditch preview, labelled north-up plot |
| Coordinates | Forward coordinates or inverse distance and whole-circle bearing from a common start |
| Area | Simple polygon area, hectares, perimeter, orientation and boundary plot |

## Conventions and worked examples

Use a consistent plane grid with eastings increasing eastward and northings increasing northward. Use horizontal distances and reduced levels (RL) in metres on a consistent datum. Grid azimuth θ increases clockwise from north. North is 0°, east 90°, south 180° and west 270°. Enter 0° ≤ θ < 360°. Enter decimal degrees such as `42.5` or DMS such as `42:30:00` or `42°30′00″`. Minutes and seconds must each be less than 60. Decimal seconds are allowed. Do not enter packed DMS, quadrant bearings or latitude/longitude.

### 1. Differential levelling

Import [levelling.csv](examples/levelling.csv). Start at RL 100.000 m. BS means back sight, IS intermediate sight and FS fore sight. At a CP the FS belongs to the old setup and the BS to the new one.

| Station | BS (m) | IS (m) | FS (m) | HI set here (m) | RL (m) |
| --- | ---: | ---: | ---: | ---: | ---: |
| BM1 | 1.500 | | | 101.500 | 100.000 |
| A | | 2.000 | | | 99.500 |
| CP1 | 0.800 | | 1.200 | 101.100 | 100.300 |
| BM2 | | | 1.600 | | 99.500 |

Under HI, add BS to the known RL, then subtract IS or FS from HI. At CP1, 101.500 − 1.200 gives 100.300 m. The new HI is 100.300 + 0.800 = 101.100 m.

Switch to **Rise and fall**. Within each setup subtract the current reading from the previous one. The changes are −0.500, +0.800 and −0.800 m. Never compare the old FS to the new BS at the same CP.

The arithmetic identity is ΣBS − ΣFS = Σrise − Σfall = last RL − first RL. Here 2.300 − 2.800 = 0.800 − 1.300 = −0.500 m. Against a closing BM of 99.480 m the signed misclosure is +0.020 m. Balance alone cannot detect a wrong benchmark or every misread staff. The 10⁻⁷ m numerical comparison threshold is solely an arithmetic check.

### 2. Closed traverse

Import [traverse.csv](examples/traverse.csv). Each row gives the departure station and its outgoing observed leg. Enter the leg returning to the first station last. Use unique departure names and at least three legs.

From (500, 1000) m go 60 m north, 80 m east, 60 m south and 79.96 m west. For each leg ΔE = L sin θ and ΔN = L cos θ. The raw end is (500.040, 1000.000) m. The closure vector (ΣΔE, ΣΔN) is (+0.040, 0) m. Its Euclidean length is 0.040 m and the total length is 279.960 m. Relative precision is 1 in 6,999. Near-zero floating-point residuals are labelled approximately zero.

**Preview Bowditch adjustment** distributes the negative closure vector by leg length. For the first leg cE = −0.040 × 60 / 279.960 ≈ −0.00857 m and cN = 0. Add the corrections to each raw increment and accumulate from the start. The adjusted endpoint returns to (500, 1000) m. The raw columns remain visible. Edits reset the preview. Export results with the preview active to retain the correction columns.

### 3. Coordinates and bearings

Import [coordinates.csv](examples/coordinates.csv). Supply exactly one pair per target, either E and N or length and bearing. Each target uses the same start (500, 1000) m.

- To (503, 1004), ΔE = 3 and ΔN = 4 m. Horizontal distance √(3² + 4²) = 5 m. Normalize atan2(ΔE, ΔN) to a whole-circle bearing of 36.869898° or 36°52′11.63″.
- Moving 10 m on 90° gives E = 500 + 10 sin 90° = 510 m and N = 1000 + 10 cos 90° = 1000 m. Coincident points have no defined bearing.

### 4. Polygon area

Import [area.csv](examples/area.csv). Enter each vertex once in either boundary direction. SurveyPro closes the last edge. For (0, 0), (3, 0), (3, 4), the shoelace sum Σ(EᵢNᵢ₊₁ − NᵢEᵢ₊₁) is 12 m². Half its absolute value gives 6 m² or 0.0006 ha. Perimeter is 3 + 4 + 5 = 12 m. Coordinates are translated to the first vertex before summation to reduce cancellation.

## CSV format

Use UTF-8 comma-separated text with a header, decimal points and one observation per row. The dashboard import dialog offers downloadable templates. Leave unused cells empty. Header order is flexible. Unknown or duplicate columns, inconsistent project metadata and malformed rows are rejected. Invalid readings in a structurally valid file can be imported explicitly as a separate draft. Existing projects are preserved.

| Type | Observation headers | Settings supplied once or repeated consistently |
| --- | --- | --- |
| Levelling | `station,bs,is,fs,remarks` | `start,end,method` for initial RL, optional closing RL and `hi` or `rise`. Remarks are optional. |
| Traverse | `station,distance,bearing` | `e0,n0` |
| Coordinates | `station,e,n,distance,bearing` | `e0,n0` |
| Area | `station,e,n` | None |

Optional `project` and `location` columns describe the field book. SurveyPro exports include a version marker and escape spreadsheet-like formulas with an apostrophe. Preserve the marker for round trips. Keep the original CSV as text because spreadsheets can reinterpret station IDs and DMS values.

## Independent verification and limits

**All formulas and software outputs require independent verification before engineering, construction or boundary decisions.** These examples and automated tests check specific cases. They do not establish survey accuracy, instrument calibration, legal boundaries or compliance with a local standard.

- Confirm datum, grid direction, control points, angular closure and permissible misclosure separately. Bowditch assumes broadly comparable angular and linear precision and checked bearings. It cannot diagnose blunders or replace a weighted network adjustment. No readings are automatically balanced.
- Only upright nonnegative staff readings, positive horizontal leg lengths and plane geometry are supported. No inverted staff, slope, atmospheric, curvature, refraction, magnetic, geodetic or projection corrections are applied.
- Area requires a simple, nondegenerate polygon without holes. Duplicate, crossing and touching edges are checked. Independently inspect very close or nearly collinear features. Plot labels can overlap at dense stations. Use the numeric table to inspect small errors.
- Calculations use JavaScript double precision. Most distances display to 0.001 m. Displays and report values are rounded separately. Preserve raw observations for higher precision. Numeric length and coordinate inputs are bounded in magnitude by 100,000,000 m. A field book supports 1,000 observations. CSV input is limited to 2 MB. Browser storage quotas vary.

Background reading includes [Anna University surveying laboratory exercises](https://www.annauniv.edu/IRS/labManuals/Survey%201.pdf), [University of Memphis traverse calculations](https://www.ce.memphis.edu/1112/notes/project_3/traverse/Surveying_traverse.pdf) and [MathWorld's shoelace formula](https://mathworld.wolfram.com/ShoelaceFormula.html).

## Tests and contributions

```sh
pnpm test
pnpm build
pnpm test:ui
```

The first command runs Node tests for all four modules, both levelling methods, CSV handling and the example files. Build runs TypeScript checks, Vite, the PWA asset generator and the offline cache generator. Playwright uses installed Google Chrome by default and starts an isolated local preview on port 4273. The tests check Chrome installability using a disposable profile, simulate prompt dismissal, and exercise phone layouts and offline relaunch. To use bundled Chromium instead, run `pnpm exec playwright install chromium` and set `$env:PW_CHANNEL = "chromium"` in PowerShell before running the UI tests.

See [CONTRIBUTING.md](CONTRIBUTING.md). The main files are `src/level.ts`, `src/geometry.ts`, `src/projects.ts`, `src/csv.ts`, `src/Book.tsx`, `src/main.tsx`, `src/Install.tsx`, `pwa-assets.mjs` and `offline.mjs`. Tests live in `tests/`.

## Publish source to GitHub when ready

These commands are optional. Choose the desired repository visibility when [creating an empty repository](https://github.com/new) named SurveyPro. Leave its README, license and gitignore uninitialized. Ensure your Git author identity is set. For a fresh source folder without an existing remote, run the following in PowerShell.

```powershell
if (-not (Test-Path .git)) { git init -b main }
git add .
git status --short
git commit -m "Build SurveyPro offline surveying workspace"
git branch -M main
$owner = Read-Host "GitHub owner or organization"
git remote add origin "https://github.com/$owner/SurveyPro.git"
git push -u origin main
```

Review staged files before committing. Sign in to GitHub when prompted by Git. These commands publish source only. See [GitHub's instructions for local repositories](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github).

## License

SurveyPro is released under the [MIT license](LICENSE). See [third-party notices](public/THIRD-PARTY-NOTICES.txt) for bundled libraries, icons and fonts.
