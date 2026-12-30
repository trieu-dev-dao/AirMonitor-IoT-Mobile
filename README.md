# AirMonitor

AirMonitor is a Vietnamese-language mobile app for monitoring indoor air quality and controlling an ESP32 over MQTT. It opens in demo mode and connects only when you choose to.

- View live sensor readings, charts for the past 1–24 hours, and hourly sleep summaries.
- Sync device history and cache recent samples locally.
- Control the fan and mist relays after fresh telemetry arrives. The app waits for the ESP32 to confirm each change.

Built with React Native, Expo SDK 58, Expo Router, TypeScript, MQTT.js, React Native SVG, and AsyncStorage.

## Development

Install Node.js 24 and npm, then run these commands from the project root.

```sh
npm ci
npm start
```

Scan the QR code with an SDK 58-compatible version of Expo Go. For a local emulator or simulator, use `npm run android` or `npm run ios` (macOS).

### MQTT configuration

Demo mode needs no configuration. To prefill the connection form, copy `.env.example` to `.env`, set the following values, and restart Metro.

| Variable | Format |
| --- | --- |
| `EXPO_PUBLIC_MQTT_BROKER_URL` | `wss://broker.example.com:8084/mqtt` |
| `EXPO_PUBLIC_MQTT_CHIP_ID` | 12 uppercase hexadecimal digits |

All `EXPO_PUBLIC_*` values are visible in the app. Enter your MQTT username and password only in **Thiết bị**, then tap **Kết nối thiết bị**. Credentials stay in memory.

### Checks

```sh
npm test
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
npx expo-doctor
```

Tests use a simulated MQTT connection and require no device or credentials.

## Android APK

Use an Expo account with access to the linked EAS project. For a fork, remove `expo.extra.eas.projectId` from `app.json` and run `npx eas-cli@latest init` after login to link your own project.

Local `.env` files are excluded from uploads. To prefill the APK connection form, set the same two public variables in the project's **preview** environment on Expo.

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Follow the signing prompts and download the APK from the build page.
