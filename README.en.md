# Dual Apps Fix

[Português](README.md) · Windows · MIT · Experimental

A local desktop tool for a duplicate Chrome installation in Xiaomi Dual Apps. It can remove or reinstall Chrome in XSpace only. We tested diagnosis, restore and removal in the development app on one POCO X5 Pro 5G. The links tested afterward opened in the primary Chrome. Other Xiaomi, Redmi and POCO firmware may behave differently. Independent project, unaffiliated with Xiaomi or Google.

**Links in cloned apps may stop opening.** Removing the browser does not force forwarding to the owner profile. Back up important clone data first. Reinstalling cannot guarantee recovery of data or defaults.

## Download 0.1.0 Beta

Download `Dual-Apps-Fix-0.1.0-windows-x64.exe` and `SHA256SUMS.txt` from the [release page](https://github.com/phsa7/dual-apps-fix/releases/tag/v0.1.0). The portable Windows x64 executable is unsigned and Windows may display a warning. It requires WebView2 and separate [Android SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools). Add the extracted platform-tools directory to PATH.

Run `Get-FileHash .\Dual-Apps-Fix-0.1.0-windows-x64.exe -Algorithm SHA256` in PowerShell from the download directory. Stop if the hash differs from the checksum file. Open the executable and follow steps 3 and 4 below.

## Run from source

1. Install Node.js 24, stable Rust, [Tauri Windows prerequisites](https://v2.tauri.app/start/prerequisites/) and official [Android SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools). Use the standard SDK directory, ANDROID_HOME, ANDROID_SDK_ROOT or a trusted platform-tools directory on PATH.
2. Run `npm ci` and `npm run tauri dev`.
3. Under About phone, tap the OS or MIUI version seven times. Enable USB debugging in Additional settings → Developer options. Connect one phone, close emulators and authorize only your own computer.
4. Diagnose first. Confirm removal only if you recognize the Dual Apps badge. Test links in both regular and cloned apps. To undo, diagnose again and choose restore. Reselect browser defaults if prompted. Turn USB debugging off when done.

## Scope and privacy

Requires Xiaomi manufacturer, active user 0 with Chrome enabled, and an XSpace profile with ID 999. Work profiles and Second Space are unsupported. The app checks the ADB transport and installation again before making changes.

Removal runs `pm uninstall -k --user 999 com.android.chrome`, requesting data retention. Restore runs `cmd package install-existing --user 999 com.android.chrome`. The app does not explicitly change browser defaults. Android may update them. If an operation fails, diagnose again.

No app telemetry. Device identifiers, users and packages are read locally. Never post raw ADB logs, serial numbers, personal profile names or private screenshots.

## Contributing

Use `npm run build` for frontend checks, `npm test` for Rust tests without a phone, and `npm run tauri build -- --no-bundle` for a local executable. Include synthetic test data and preserve the profile safeguards. [MIT license](LICENSE).
