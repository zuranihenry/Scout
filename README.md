# Scout

![The Scout icon, a CD rising like the sun over a barcode landscape with a red sky](assets/images/icon-128.png)

Scan the barcode on a CD or record. Scout looks the release up on Discogs and tells you whether it is on RED and OPS, and whether there is a request for it.

This is a fork of [frog-tools/Scout](https://github.com/frog-tools/Scout). It installs as a separate app (`net.zurani.scout`) next to the original and doesn't share its collection or API keys.

<p>
  <img src="assets/images/screenshot-android.png" width="300" alt="The Collection screen on Android, which lists scanned releases with their status on RED and OPS">
  <img src="assets/images/screenshot-ios.png" width="300" alt="The Collection screen on iOS">
</p>

## Features

- Scan EAN/UPC barcodes with the camera, or look a release up by catalog number or title
- Scan a whole stack in one go
- Pick the right pressing when a barcode matches several, or decide later
- Status on RED and OPS: missing, trumpable, no FLAC, open requests with their bounty
- Keep releases in a collection and in your own lists, filter and sort them, share a list as text
- Export the collection to a file and import it again
- Light and dark, with system colors on Android 12 and later

## Install

**Android:** Download the `.apk` from the [latest release](https://github.com/zuranihenry/Scout/releases/latest). For updates, add `https://github.com/zuranihenry/Scout` in [Obtainium](https://obtainium.imranr.dev).

Release APKs are signed with this certificate (SHA-256):

```
6349c27024f44568c283db3b94ff15237087074c66d003158473928a3c39e659
```

**iOS:** Add the `.ipa` from the latest release in [SideStore](https://sidestore.io). Needs iOS 16.4 or later. The iOS build has only run in the simulator so far.

## Setup

In Settings:

- **Discogs:** a [personal access token](https://www.discogs.com/settings/developers). Required, Discogs rejects requests without one.
- **RED:** an API key with Torrents and Requests permissions. Optional.
- **OPS:** an API token. Optional. It has full access to your account.

Keys are checked when you save them. You can also read them off a screen with the camera.

## Moving from the original app

The original has no export, so releases and API keys have to be entered again.

## Building

Needs Node.js 22.13+, and the Android SDK (platform and build-tools 37) or Xcode 26.4+.

```bash
npm install
npm start
```

Release APK, at `android/app/build/outputs/apk/release/app-release.apk`:

```bash
npx expo prebuild --platform android --clean
cd android
./gradlew assembleRelease
```

Unsigned iOS app, at `ios/build/Build/Products/Release-iphoneos/Scout.app`:

```bash
npx expo prebuild --platform ios --clean
cd ios
xcodebuild -workspace Scout.xcworkspace -scheme Scout -configuration Release -sdk iphoneos -derivedDataPath build CODE_SIGNING_ALLOWED=NO
```

## Contributing

Bugs and feature requests go to the [issues page](https://github.com/zuranihenry/Scout/issues). Pull requests are welcome.

Most of the code in this fork was written by AI coding agents. I decide what goes in and test it on my own phone.

## License

GPL-3.0, see [LICENSE.md](LICENSE.md).
