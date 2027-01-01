# LumaCircuit development status

Updated 2027-01-01. Maintain this file as the current handoff; use CHANGELOG.md and Git history for older details.

## Baselines

- Public repository: Krylaxou/LumaCircuit, main, version 0.9.7 (confirmed from package.json at the time of this update). Public version has profile/session restoration, Windows tray and startup, managed RGB, manual/daily update checks.
- Latest local test build: 0.10.0, developed through 0.9.8 and 0.9.9. Installer and source archive prepared; maintainer hardware acceptance pending. The 0.10.0 source is a separate working snapshot, not yet in public main. Check the actual working version before using candidate-specific paths or tests.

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

## Completed in local candidate (pending Windows acceptance)

- 0.9.8: first-run setup, English interface, screen capture retry without audio, calibration recovery for invalid saved data and interrupted drags.
- 0.9.9: independent Windows playback capture, Simple-view calibration and managed keyboard setup shortcut.
- 0.10.0: shared moving blue/yellow calibration frame for preview and enabled OpenRGB keyboards; optional screen projection for mapped keyboards; FR/EN selection; top-level profile workspace; Studio audio shortcut; actual Windows startup-state feedback; optional local session log (100 events); corrected M55 identification and temporary OpenRGB write hold.

## Open issues / current evidence

| Priority | Issue and next check |
| --- | --- |
| Critical | Corsair M55 right-click failure reported; cause unconfirmed. Candidate blocks OpenRGB frame and single-shot writes for this family. Discovery is still delegated to OpenRGB. Keep input integrity and the hold until safe Windows investigation proves the cause/resolution. |
| High | Physical blue/yellow frame previously missing or stale, Screen output sometimes returning only after restart. Candidate fix verified with mocked hardware; validate on a real full-size keyboard and after leaving calibration, minimizing and restarting. |
| High | GPU/motherboard reported visible in standalone OpenRGB but absent in LumaCircuit on another configuration. Compare the same hardware using external SDK vs managed engine, including controller inventory, modes and zones. Do not assume broader hardware coverage is already validated. |
| Medium | Verify startup confirmation, session/profile restoration, independent playback and screen capture on Windows, including audio/capture source changes and USB reconnection. Check French coverage for remaining technical labels and accessibility in both views. |

Past user confirmations include stable Pyro animation up to 25 FPS, Harpoon/GPU detection, multi-display capture, background operation and profile retention on earlier builds. These do not replace candidate regression testing. Preserve G HUB headset/audio coexistence and confirmed behavior.

## Latest test evidence (0.10.0, 2027-01-01)

- Production build succeeded; Node suite: 98 passed, 0 failed.
- Python UI checks passed: tests/ui0100.py, tests/capture098.py, tests/ui099.py. Covered simulated RGB frame delivery, M55 reservation, Studio playback, profile placement, startup feedback, French, capture retry and corrupted calibration recovery.
- Windows x64 unsigned NSIS installer contents, CRC and embedded app/native executables verified against the build.
- Physical Windows hardware and installer acceptance for this candidate are pending. Documentation-only workflow changes do not rerun application tests.

## Next tasks

1. Validate candidate keyboard frame, screen recovery, Audio/Studio, language, startup feedback and profile migration on Windows.
2. Investigate M55 input integrity and GPU/motherboard enumeration using safe diagnostics. Exercise zones and additional device families supported by OpenRGB.
3. Fix regressions incrementally, rerun targeted and release regression tests, verify installation/update integrity and obtain maintainer approval before publishing a new application version.
