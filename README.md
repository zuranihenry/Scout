# Scout

![The Scout icon, a CD rising like the sun over a barcode landscape with a red sky](assets/images/icon-128.png)

A quick and easy way to manage potential uploads. Scan barcodes to look up physical releases (CDs, vinyls, etc) on Discogs, and check availability and request status on RED.

![Screenshot of the Scout app showing the Collections screen, which lists scanned releases and shows upload and request status on RED](assets/images/screenshot.png)

## Features

- **Barcode scanning** - Use your camera to scan EAN/UPC barcodes on vinyl records and CDs
- **Discogs lookup** - Automatically fetches release info (artist, title, cover art) from the Discogs database
- **RED integration** - Check whether a scanned release is uploaded, has open requests, or has other editions on Redacted
- **OPS integration** - The same checks on Orpheus, next to RED when both are set up
- **Collection management** - Browse, reorder (drag-and-drop), multi-select, and delete releases
- **Custom lists** - Sort releases into your own lists, choose a list when adding a scan, and move releases between lists
- **Theming** - Light, dark, and system-default appearance modes

## Releases

See the [releases](https://github.com/frog-tools/Scout/releases) page of this project to get the latest version.

## Configuration

In the app's Settings tab:

- **Discogs API** - Add a [personal access token](https://www.discogs.com/settings/developers). Discogs requires one for every request, so lookups don't work without it
- **RED API** - Add an API key (generated in your RED user settings, must have Torrents and Requests permissions) to enable upload/request checking
- **OPS API** - Add an API token (created in your OPS user settings) to check releases on Orpheus. Scout keeps to OPS's limit of 5 API requests per 10 seconds, and stops calling OPS after a failed login until the token is changed

## Install on Android

Allow untrusted sources and install using an `.apk` file.

## Install on iOS

Install [SideStore](https://sidestore.io) and add [frog tools](sidestore://source?url=https://frogtools.app/sidestore) as a source. Scout needs iOS 16.4 or later.

## Building

### Prerequisites

- [Node.js](https://nodejs.org/) (22.13+, 24.3+ or 26)
- [Expo CLI](https://docs.expo.dev/get-started/installation/)
- For Android builds: [Android SDK](https://developer.android.com/studio) with platform 37+ and build-tools 37+
- For iOS builds: Xcode 26.4+ (macOS only)

### Quick-start

Install dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npm start
```

Then press `a` to open on a connected Android device/emulator, or `i` for iOS simulator.

### Building an APK

Generate the native Android project and build a release APK:

```bash
export ANDROID_HOME=~/Android/Sdk
npx expo prebuild --platform android --clean
cd android
./gradlew assembleRelease
```

The APK will be at `android/app/build/outputs/apk/release/app-release.apk`.

### Building for iOS

Requires macOS with Xcode installed. Generate the native iOS project and build:

```bash
npx expo prebuild --platform ios --clean
cd ios
pod install
xcodebuild -workspace Scout.xcworkspace -scheme Scout -configuration Release -sdk iphoneos -derivedDataPath build
```

The `.app` bundle will be at `build/Build/Products/Release-iphoneos/Scout.app`.

To install on a connected device via the command line:

```bash
xcrun devicectl device install app --device <device-id> build/Build/Products/Release-iphoneos/Scout.app
```

You can find your device ID with `xcrun devicectl list devices`.

## Contributing

Bug reports and feature requests are always welcome! Create them on the project's [issues page](https://github.com/frog-tools/Scout/issues). Please also feel free to open a [Pull Request](https://github.com/frog-tools/Scout/pulls) with changes.
