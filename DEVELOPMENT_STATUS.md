# LumaCircuit development status

Updated 2027-01-01. Maintain this file as the current handoff; use CHANGELOG.md and Git history for older details.

## Baselines

- Public repository: Krylaxou/LumaCircuit, main, release v0.10.1 published 2027-01-01. Verified release page marks it Latest and lists the exact tested Windows installer and source archive; tag package.json reports 0.10.1. Public version has profile/session restoration, Windows tray and startup, managed RGB, manual/daily update checks.
- Latest test build: 0.10.1 (source archive and unsigned Windows installer retained privately). 0.10.0 was reported working except for a Studio layout defect. 0.10.1 has five positive maintainer hardware/UI checks; zone toggling remains untested on physical devices. The exact tested installer was published unchanged; public release includes known hardware limitations.

## Architecture / where to look

| Area | Entry points |
| --- | --- |
| Desktop | Electron main/preload in electron/main.cjs and electron/preload.cjs; React 18, TypeScript, Vite in src/App.tsx and related components |
| Effects, capture and layout | src/engine/ (lights, audio, screen, routing, profiles); renderer previews and calibration in src/Board.tsx, src/Align.tsx, src/Calibration.tsx where present |
| Hardware | src/Bridge.tsx; electron/lighting.cjs, managed-engine.cjs, mapping.cjs; managed OpenRGB SDK (localhost:16742) or external SDK (default 6742); separate SignalRGB compatibility route |
| Background / Windows capture | native/Pulse.c and electron/pulse.cjs; candidate adds native/Loopback.c and electron/playback.cjs for WASAPI loopback |
| Startup, profiles, updates | electron/login-policy.cjs where present, profile-data.cjs, updates.cjs; renderer settings and profiles |
| Build and tests | package.json scripts, scripts/prepare.py, distribution.py, DISTRIBUTION.md; tests/*.test.cjs and targeted Python Playwright scenarios |

The managed engine installs OpenRGB separately. Hardware availability, mappings and lighting modes depend on OpenRGB/backend support. Device identity and ownership must be checked before activation.

## Completed in local candidate

- 0.9.8: first-run setup, English interface, screen capture retry without audio, calibration recovery for invalid saved data and interrupted drags.
- 0.9.9: independent Windows playback capture, Simple-view calibration and managed keyboard setup shortcut.
- 0.10.0: shared moving blue/yellow calibration frame for preview and enabled OpenRGB keyboards; optional screen projection for mapped keyboards; FR/EN selection; top-level profile workspace; Studio audio shortcut; actual Windows startup-state feedback; optional local session log (100 events); corrected M55 identification and temporary OpenRGB write hold.

- 0.10.1: responsive Studio layout, improved SDK controller enumeration and list-change recovery, managed rescans, independent zone toggles, M55 reservation by name/USB identity, and expanded vendor conflict diagnostics.

## Open issues / current evidence

| Priority | Issue and next check |
| --- | --- |
| Critical | Corsair M55 right-click failure reported locally and upstream (OpenRGB #3810); cause unconfirmed. Candidate blocks OpenRGB frame and single-shot writes for this family. Discovery is still delegated to OpenRGB. Keep input integrity and the hold until safe Windows investigation proves the cause/resolution. |
| High | Physical blue/yellow frame previously missing or stale, Screen output sometimes returning only after restart. 0.10.0 reported working; continue routine regression checks. |
| High | GPU and motherboard detection on a second PC reported OK in 0.10.1. Physical zone toggling remains untested; broader device coverage still requires hardware validation. |
| Medium | Verify startup confirmation, session/profile restoration, independent playback and screen capture on Windows, including audio/capture source changes and USB reconnection. Check French coverage for remaining technical labels and accessibility in both views. |

Past user confirmations include stable Pyro animation up to 25 FPS, Harpoon/GPU detection, multi-display capture, background operation and profile retention on earlier builds. These do not replace candidate regression testing. Preserve G HUB headset/audio coexistence and confirmed behavior.

## Latest test evidence (0.10.1, 2027-01-01)

- Production build succeeded; Node suite: 104 passed, 0 failed.
- UI and capture checks passed: tests/ui0101.py, tests/capture098.py, tests/ui099.py. Simulated zone switching, rescan, recovery, three viewport widths, capture and playback checks. SDK idle notification verified with a simulated TCP server.
- Unsigned Windows x64 NSIS installer contents, CRC and embedded executable verification passed. Installer SHA-256: `a6d9a708503c2d2eb38d6a48966a38e4a4651e7d140ac61772d93c33c99e0f6d`.
- Maintainer-reported physical Windows checks: Studio display and scrolling OK; keyboard, mouse, GPU detection OK; keyboard reconnection after unplug OK; Windows startup with G HUB active OK; GPU and motherboard detection on second PC OK.
- Individual RGB-zone activation/deactivation: not tested on physical hardware. M55 right-click resolution not established; keep RGB safety hold. The exact authorized installer is now published.

## Next tasks

1. Verify zone switching on a device with multiple exposed RGB zones. Keep other zones active and verify restoration.
2. M55 next-candidate mitigation: OpenRGB release_1.0 uses the exact detector name `Corsair M55 RGB PRO` and `Detectors.detectors[name]`. A local candidate disables only this detector in the managed configuration before launch; SDK write hold remains. Sixteen targeted tests passed; the candidate is not yet a release and Windows physical input validation is required. TECURS KB510: obtain actual USB VID/PID in wired mode using read-only PnP inventory, then compare supported backends; do not identify Logitech IDs as the keyboard.
3. Prepare 0.10.2 performance work: baseline CPU/RAM, frame cadence, background cost and capture/preview overhead; optimize incrementally and verify regressions on Windows.
