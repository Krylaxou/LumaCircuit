# Changelog

## 0.10.3 · public release

Published at maintainer request; physical Windows validation is still pending.

- Show additional Windows USB keyboards and mice in Devices and previews, clearly distinguished from available RGB outputs. No RGB commands are sent to unverified devices.
- Show the M55 safety hold even when the managed detector excludes it. Do not lift the existing protections.
- Report shared VID/PID 05AC:0250 without assigning a TECURS driver; add read-only selected USB property inspection (manufacturer, bus description, revision, interface and usage tokens). Reports exclude raw instance paths.
- Coalesce USB inventory reads and correct audio-frequency labels and selected French translations.

## 0.10.2 · maintainer test build

- Disable the exact Corsair M55 RGB PRO detector before launching the managed OpenRGB 1.0 engine; retain SDK RGB write hold. Requires physical input validation.
- Add on-demand read-only USB identity comparison for missing devices, including generic vendors and the Logitech virtual keyboard ID warning. Reports omit raw instance paths; detection is not RGB driver support.
- Avoid redundant unchanged RGB device preview state updates without changing physical output cadence.

## 0.10.1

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
