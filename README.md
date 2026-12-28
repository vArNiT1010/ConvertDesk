# ConvertDesk

A downloadable Windows, macOS and Android utility app with calculators, unit conversion, notes and 64 file tools. Processing takes place on the device.

## App downloads

GitHub Actions builds Windows x64 and ARM64 installers, macOS DMGs for Apple silicon and Intel, and an Android APK. Release builds appear under **Releases** when a version tag is pushed.

Windows and macOS builds are unsigned unless the project owner configures signing. The Android workflow produces a debug-signed APK for testing. A store release requires a separately signed Android release build.

## Sections

- Calculator with memory and history
- Scientific Calculator with degree and radian modes
- Unit Converter
- File Converter with PDF, image, document, spreadsheet, data, audio and archive tools
- Notes with local autosave and export

System, Light, Dark and Midnight themes are available. File tools support search, categories and favorites.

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

Install Android Studio and the Android SDK, then run

~~~sh
npm run android:sync
~~~

Open the `android` folder in Android Studio to build and run the Android app. For a debug APK, run `bash gradlew assembleDebug` from that folder on macOS or Linux, or `gradlew.bat assembleDebug` on Windows.

## GitHub releases

Push the project to a GitHub repository, including `.github/workflows/apps.yml`. Run **Build desktop and Android apps** in the Actions tab to create test artifacts. To create a GitHub Release, push a version tag such as `v1.0.0`. The workflow builds and attaches the installers and APK.

## Conversion limits

Word, Markdown and HTML to PDF produce text-based PDFs and do not preserve complex layouts. Text-based PDF output replaces characters outside basic ASCII with question marks. Excel conversion uses the first worksheet. PDF compression rasterizes pages and removes selectable text, links and forms. Password-protected PDFs and OCR are not supported. Audio decoding depends on platform codecs. Large files may exceed available memory.

## License

Project source is MIT licensed. Dependencies retain their own licenses, including the MP3 encoder's LGPL-3.0 license.
