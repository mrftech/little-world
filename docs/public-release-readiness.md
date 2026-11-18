# Public release readiness

**Current state: release candidate preparation only. Do not publish yet.** The Windows app is an unsigned portable preview, not an installer. Website/PWA and Windows app releases share the React build but have separate release checks.

## Prepared release path

- `pnpm run desktop:package -- -Version desktop-v0.1.0-preview` packages the complete self-contained .NET app and `wwwroot` into an x64 ZIP, omits PDB debug symbols, and writes a SHA-256 checksum.
- A manually dispatched GitHub Actions workflow accepts an existing preview tag such as `desktop-v0.1.0-preview`, installs the pinned pnpm and .NET SDK, runs web/native release checks, produces the ZIP, then creates or refreshes a **draft GitHub Release**. It refuses to overwrite a published release.
- The Parent settings page links web users to the GitHub Releases page. The download instructions and limitations ship beside the app.
- The app writes startup diagnostics under `%LOCALAPPDATA%\LittleWorld\Windows`, not beside its executable, so a future per-user install can run without writing to its installation directory.

## Required before publishing a Windows build

1. Complete the physical-keyboard acceptance matrix in [desktop README](../desktop/README.md), including Num Lock LED/state, both Windows keys, F1–F24, modifier/lock keys, and Avro F12 behavior on the supported Windows/WebView2 device. Automated hook tests and simulated WebView2 checks are not physical acceptance.
2. Install and launch the packaged ZIP on a clean Windows x64 profile with WebView2 already present and with it absent. Confirm the missing-runtime recovery instructions are understandable and successful. Confirm screen-reader, high-contrast, display scaling, multi-monitor, shutdown/relaunch, and app-data behavior.
3. Have caregivers review all animal clips and child-facing content; resolve the Microsoft Zira generated-speech redistribution question or replace those clips with assets whose redistribution rights are clear. Record final asset provenance and license notices.
4. Decide the public distribution terms, publisher/support contact, privacy wording for the actual hosting provider/log retention, and the release channel. The repository currently has no app license or publisher certificate configured.
5. Decide whether the first public download may be an unsigned portable preview. Windows may display publisher/reputation warnings. For a trusted installer experience, obtain and configure a signing path before building the installer; no signing certificate is stored in this repository.
6. Complete the remaining web/PWA physical-device and production-host checks in [implementation status](implementation-status.md), including Android and iOS/iPadOS install, audio, touch, offline, and a real deploy/rollback drill.
7. Review the draft release assets, checksum, notes, version, and download link. Publishing the draft is a separate manual action.

## Release steps after gates pass

1. Commit and push the reviewed release code.
2. Create and push an annotated tag such as `desktop-v0.1.0-preview` from the reviewed commit.
3. Run **Windows preview release draft** from GitHub Actions with that tag.
4. Confirm checks pass and the draft contains the ZIP, SHA-256 file, and install instructions.
5. Publish the GitHub draft only after the release owner signs off on the checklist above.
