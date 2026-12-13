# Fresh-Ink
An app for research papers: new research in a news feed, with a plain-language summary for everyone and the abstract for researchers.

## The app (`mobile/`)
Built with [Expo](https://expo.dev) (React Native): one codebase for iPhone and Android.

### Try it on your phone
1. Install **Expo Go** from the App Store or Google Play.
2. On your computer:
   ```
   cd mobile
   npm install
   npx expo start
   ```
3. Scan the QR code: with the Camera app on iPhone, or inside Expo Go on Android. Phone and computer must be on the same Wi-Fi.

`npx expo start --web` opens it in a browser instead.

### Build for the App Store / Google Play
Use EAS (builds in the cloud, no Mac needed): `npx eas-cli@latest build --platform all`. You need an Expo account, an Apple Developer account (99 USD/year) and a Google Play developer account (25 USD once).

## Prototype
`index.html` is the first clickable web prototype. Open it in a browser.
