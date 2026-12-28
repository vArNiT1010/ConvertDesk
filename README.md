# ConvertDesk

A downloadable Windows, macOS, Linux and Android utility app with calculators, unit conversion, notes and 64 file tools. Processing takes place on the device.

## App downloads

Open the [latest release](https://github.com/vArNiT1010/ConvertDesk/releases/latest) and expand **Assets**. Choose the file for your device. You do not need Node.js to use the app.

## Installation

- **Windows** — Open the x64 or ARM64 `.exe` and complete setup. Launch ConvertDesk from the Start menu.
- **macOS** — Open the Apple silicon (arm64) or Intel (x64) DMG. Drag ConvertDesk into Applications, then open it there. The app is not notarized and macOS may block it.
- **Linux** — Open the matching DEB in your software installer, or enable execution in the AppImage's file properties and open it.
- **Android** — Open the APK from Downloads and review Android's installation prompt. This is a debug-signed test APK.

Choose x64/amd64/x86_64 for most Intel or AMD computers and ARM64 for ARM devices. See the release page for the full [installation guide](RELEASE_NOTES.md).

GitHub Actions builds Windows x64 and ARM64 installers, macOS DMGs for Apple silicon and Intel, Linux x64 and ARM64 AppImages and Debian packages, and an Android APK. Release builds appear under **Releases** when a version tag is pushed.

Windows and macOS builds are unsigned unless the project owner configures signing. The Android workflow produces a debug-signed APK for testing. A store release requires a separately signed Android release build.

## Sections

- Calculator with memory and history
- Scientific Calculator with degree and radian modes
- Unit Converter
- File Converter with PDF, image, document, spreadsheet, data, audio and archive tools
- Notes with local autosave and export

System, Light, Dark and Midnight themes are available. File tools support search, categories and favorites. The interface uses translucent panels, glass-like highlights, pointer reflections and subtle parallax artwork.

The interface includes brief section transitions, pointer highlights and button feedback. Reduced-motion preferences are respected. Narrow screens use a single-column tool list.

Storage conversion includes decimal and binary units, from bits through petabytes and tebibytes. Data rates are also supported. Mouse users get a lightweight pointer highlight and magnetic hover effect. Touch devices and reduced-motion settings skip the effect.

## Development

Install Node.js 22.12 or newer, then run

~~~sh
npm ci
npm test
npm run desktop
~~~

The desktop command builds the interface and opens the Electron app. To run only the development website, use `npm run dev`.

## Build installers

On Windows

~~~sh
npm run package:win
~~~

On macOS

~~~sh
npm run package:mac
~~~

On Linux

~~~sh
npm run package:linux
~~~

Install Android Studio and the Android SDK, then run

~~~sh
npm run android:sync
~~~

Open the `android` folder in Android Studio to build and run the Android app. For a debug APK, run `bash gradlew assembleDebug` from that folder on macOS or Linux, or `gradlew.bat assembleDebug` on Windows.

## GitHub releases

Push the project to a GitHub repository, including `.github/workflows/apps.yml`. Run **Build ConvertDesk apps** in the Actions tab to create test artifacts. To create a GitHub Release, push a version tag such as `v2.0.0`. The workflow builds and attaches the installers and APK.

The release workflow compiles Android instrumentation tests and runs local unit tests. Run **Android emulator checks** separately in Actions to execute the instrumentation tests on an emulator. Hosted emulator boot may time out.

## Conversion limits

Word, Markdown and HTML to PDF produce text-based PDFs and do not preserve complex layouts. Text-based PDF output replaces characters outside basic ASCII with question marks. Excel conversion uses the first worksheet. PDF compression rasterizes pages and removes selectable text, links and forms. Password-protected PDFs and OCR are not supported. Audio decoding depends on platform codecs. Large files may exceed available memory.

## License

Project source is MIT licensed. Dependencies retain their own licenses, including the MP3 encoder's LGPL-3.0 license.
