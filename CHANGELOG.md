# Changelog

## 0.13.0 · User Experience

- Switch between Lighting, Devices, Profiles and Settings. Simple and Studio share a keyboard preview. Pause or enlarge it and adjust glow independently of physical brightness.
- Browse Studio controls by effect, contrast, Pulsar and screen routing. New installations start in Simple. Existing view preferences are retained.
- Save a copy from Lighting. To replace a saved configuration, select it in Profiles and use Update.
- Windows device validation is pending.

## 0.12.0 · Creative Lighting

- Create gradients with up to 16 colors, choose from 50 presets and share palettes as JSON. Edit in Simple or Studio and preview the result before applying.
- Try Silk ribbons, Prism spiral and Ember drift, plus four new audio views with optional symmetry. Audio and animation palettes can be linked or kept separate.
- Use palette or cycling RGB backgrounds and palette-based Pulsar highlights. Existing profiles remain supported. Windows device testing is pending.

## 0.11.0 · Universal Hardware

- Filter SDK devices by category and see active, reserved and unavailable LED counts. Recognize more cooling and controller names, including passive Windows USB entries. USB presence alone does not grant RGB control.
- Select independent ring, horizontal, vertical or perimeter layouts for multi-LED zones on supported non-keyboard controllers. Mixed controllers can now show unconfigured headers next to working zones. No resizing or firmware changes.
- Keep existing selections and profiles. After an explicit selection or an unambiguous restore, compare the controller identity and zone topology on reconnect. A change can require manual confirmation by enabling the output again. Devices with indistinguishable descriptors remain limited by what the SDK reports.
- Restore recognized outputs during delayed startup retries. Extend managed-mode lighting reservations to recognized NZXT CAM and Lian Li L-Connect devices. Preserve input and cooling safeguards.
- Windows x64 test build. Physical device validation pending.

## 0.10.5 · Performance (test candidate)

- Skip unchanged managed/external SDK frame requests only after an acknowledgement; preserve immediate changed-frame processing, rate limits and connection heartbeats.
- Reuse identical smoothed screen samples and avoid duplicate capture audio analysis while native playback is active.
- Reduce unused hidden video capture to 5 FPS where Windows supports it, restoring the chosen performance preset when required. Reduce idle polling while hidden.
- Keep existing profiles, hardware safety, RGB output cadence and calibration logic. Physical CPU/RAM improvements require Windows measurements.

## 0.10.4 · Hardware & Stability (test candidate)

- Add bounded, read-only SDK identity checks to detect same-count controller replacements and mapping changes even after a missed list notification. Stop output and recover when the inventory changes.
- Release deselected RGB outputs immediately without changing the physical light; restore one-time testing after the last output is disabled.
- Refresh the shared passive USB inventory after hardware loss and rediscovery; keep protected or unsupported devices read-only.
- Avoid repeated LED signature calculation and duplicate screen projection; retain the existing output cadence and profile compatibility.
- Keep the M55 safety hold and manufacturer-software coexistence rules. No experimental USB driver is enabled.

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
