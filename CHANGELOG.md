# Changelog

## 0.10.1 · test build

- Responsive Studio workspace and profiles/audio shelf placement fixed.
- Read-only SDK controller enumeration preserves indices and reports unreadable descriptors.
- Device list notifications and periodic count checks trigger recovery; managed rescan restarts the independent engine.
- Per-zone enable/disable, validated zone settings and configurable LED header diagnostics.
- M55 input-safety hold extended to descriptor aliases and confirmed USB identity (OpenRGB #1951, #3810). Broader conflict detection for motherboard RGB software.

## 0.10.0 · test build

- Per-key calibration preview and physical output use the same moving frame. Optional frame projection for Screen mode.
- English and French interface selection, dedicated profiles area, Studio audio shortcut, sign-in feedback and local diagnostics.
- Corsair M55 identification and temporary OpenRGB write hold.

## 0.9.9 · test build

- Independent Windows playback capture using WASAPI loopback.
- Keyboard calibration controls in Simple view and a per-key setup shortcut for managed keyboards.

## 0.9.8

- English desktop interface and Windows installer.
- Six-step setup wizard with a managed OpenRGB engine, existing SDK server check, conflict reporting, device detection, startup settings and a rainbow preview.
- Screen capture retries the same source without system audio after a Windows read error.
- Keyboard calibration handles missing layout data, invalid saved calibration and interrupted pointer drags.

## 0.9.7

- Windows sign-in, session restoration and RGB reconnection preferences in the welcome guide.
- Manual update checks and optional daily notifications with verified installer downloads.

[Earlier release notes in French](docs/CHANGELOG-fr.md)
