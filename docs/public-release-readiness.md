# Public release readiness

**Current state: release candidate preparation.** The Windows app has a per-user Setup installer and a portable ZIP. Both are unsigned preview builds. Website/PWA and Windows app releases share the React build but have separate release checks.

## Prepared release path

- `pnpm run desktop:package -Version desktop-v0.1.0-preview` stages the complete self-contained .NET app and `wwwroot` and creates an x64 portable ZIP with a SHA-256 checksum.
- `pnpm run desktop:installer -Version desktop-v0.1.0-preview` creates a per-user Setup.exe with a Start menu shortcut, optional desktop shortcut, uninstall registration, and its own SHA-256 checksum. It requires Inno Setup 6.
- Pushing a preview tag such as `desktop-v0.1.0-preview` starts GitHub Actions, installs the pinned pnpm and .NET SDK, runs web/native release checks, produces the installer and ZIP, then creates or refreshes a **draft GitHub Release**. It refuses to overwrite a published release.
- The Parent settings page links web users to the GitHub Releases page. The download instructions and limitations ship beside the app.
- The app writes startup diagnostics under `%LOCALAPPDATA%\LittleWorld\Windows`, not beside its executable, so the per-user install can run without writing to its installation directory.

## Owner review checklist for publishing a Windows build

1. Complete the physical-keyboard acceptance matrix in [desktop README](../desktop/README.md), including Num Lock LED/state, both Windows keys, F1–F24, modifier/lock keys, and Avro F12 behavior on the supported Windows/WebView2 device. Automated hook tests and simulated WebView2 checks are not physical acceptance. On 2026-12-08 the owner reported that key blocking works on their own PC; the full matrix has not been recorded.
2. Install and launch Setup on a clean Windows x64 profile with WebView2 already present, then try the missing-runtime recovery instructions on a separate profile. Also launch the portable ZIP. Confirm screen-reader, high-contrast, display scaling, multi-monitor, shutdown/relaunch, and app-data behavior.
3. Have caregivers review all animal clips and child-facing content; the spoken names now use the open-source Kokoro voice (Apache 2.0 weights; see the Kokoro notes in the asset inventory), so confirm that note, and replace the synthesized animal calls with real recordings whose redistribution rights are clear. Record final asset provenance and license notices.
4. Decide the public distribution terms, publisher/support contact, privacy wording for the actual hosting provider/log retention, and the release channel. Code is MIT; artwork, audio and name are reserved (`LICENSE-ASSETS.md`). No publisher certificate is configured.
5. Decide whether the first public download may be an unsigned Setup installer and portable preview. Windows may display publisher/reputation warnings. For a trusted publisher experience, obtain and configure a signing path; no signing certificate is stored in this repository.
6. Complete the remaining web/PWA physical-device and production-host checks in [implementation status](implementation-status.md), including Android and iOS/iPadOS install, audio, touch, offline, and a real deploy/rollback drill.
7. Review the draft release assets, checksum, notes, version, and download link. Publishing the draft remains a separate manual action. Publish it as the latest release, not as a pre-release, or the README download link keeps serving the previous one.

## Build a review draft

1. Commit and push the release code.
2. Create and push an annotated tag such as `desktop-v0.1.0-preview` from the chosen commit.
3. The tag starts the **Windows preview release draft** workflow automatically.
4. Review the run, then inspect the draft Setup.exe, portable ZIP, checksums, notes, and install instructions.
5. Publish the draft whenever you decide the public release is ready.
