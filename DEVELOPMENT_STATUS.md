# LumaCircuit development status

Updated 2027-01-02. Maintain this file as the current handoff; use CHANGELOG.md and Git history for older details.

## Baselines

- Public repository: Krylaxou/LumaCircuit, main. Release v0.10.3 published as Latest on 2027-01-01 at maintainer request (tag commit 45aa529529dc676963055dafe782b8ffbd907757). GitHub API confirms stable publication and exact installer/source digests; tag tree matches the tested archive. v0.10.1 remains available for rollback. Public version has profile/session restoration, Windows tray and startup, managed RGB, manual/daily update checks.
- Latest public build: 0.10.3, built from 0.10.2; automated validation passed, physical acceptance remains pending. Latest maintainer-validated candidate: 0.10.4 (maintainer approved 2027-01-01; detailed per-device results not supplied). 0.10.1 remains a previously tested rollback. 0.10.0 was reported working except for a Studio layout defect. 0.10.1 has five positive maintainer hardware/UI checks; zone toggling remains untested on physical devices. The exact tested installer was published unchanged; public release includes known hardware limitations.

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

- 0.10.2: managed OpenRGB pre-launch exact M55 detector exclusion (SDK write hold retained), on-demand USB identity comparison, virtual keyboard warning for 046D:C232, no raw serial/instance paths exposed; deduplicated unchanged preview frame updates.

- 0.10.3: read-only passive keyboard/mouse inventory in Devices and previews; M55 safety card; shared 05AC:0250 warning; selected USB property report; deduplicated inventory requests and translation fixes.

## Open issues / current evidence

| Priority | Issue and next check |
| --- | --- |
| Critical | Corsair M55 right-click failure reported locally and upstream (OpenRGB #3810); cause unconfirmed. Candidate blocks OpenRGB frame and single-shot writes for this family. 0.10.2 inhibits the precise M55 detector before managed launch; external engines remain untouched. 0.10.2 user reports mouse input works with LumaCircuit running, but no RGB detection. Hold remains active until safe driver validation. |
| High | Physical blue/yellow frame previously missing or stale, Screen output sometimes returning only after restart. 0.10.0 reported working; continue routine regression checks. |
| High | GPU and motherboard detection on a second PC reported OK in 0.10.1. Physical zone toggling remains untested; broader device coverage still requires hardware validation. |
| High | TECURS KB510: Windows key events reach preview but device is absent from RGB SDK, no physical lighting. User now reports physical parent 05AC:0250 (15 interfaces); shared ID is not a unique controller identity. Earlier 046D:C232 is a Logitech virtual keyboard ID. Use selected USB property report; no generic write. |
| Medium | Verify startup confirmation, session/profile restoration, independent playback and screen capture on Windows, including audio/capture source changes and USB reconnection. Check French coverage for remaining technical labels and accessibility in both views. |

Past user confirmations include stable Pyro animation up to 25 FPS, Harpoon/GPU detection, multi-display capture, background operation and profile retention on earlier builds. These do not replace candidate regression testing. Preserve G HUB headset/audio coexistence and confirmed behavior.

## Latest test evidence (0.10.1, 2027-01-01)

- Production build succeeded; Node suite: 104 passed, 0 failed.
- UI and capture checks passed: tests/ui0101.py, tests/capture098.py, tests/ui099.py. Simulated zone switching, rescan, recovery, three viewport widths, capture and playback checks. SDK idle notification verified with a simulated TCP server.
- Unsigned Windows x64 NSIS installer contents, CRC and embedded executable verification passed. Installer SHA-256: `a6d9a708503c2d2eb38d6a48966a38e4a4651e7d140ac61772d93c33c99e0f6d`.
- Maintainer-reported physical Windows checks: Studio display and scrolling OK; keyboard, mouse, GPU detection OK; keyboard reconnection after unplug OK; Windows startup with G HUB active OK; GPU and motherboard detection on second PC OK.
- Individual RGB-zone activation/deactivation: not tested on physical hardware. M55 right-click resolution not established; keep RGB safety hold. The exact authorized installer is now published.

## Latest test evidence (0.10.2, 2027-01-01)

- Node suite: 112 passed, 0 failed. Targeted USB and managed-engine safety: 19 passed. Production build passed with exact cached locked dependency versions.
- Simulated UI tests: ui0101.py extended with USB comparison, safety, zone and recovery checks; capture098.py and ui099.py passed. No Windows hardware or performance measurements in this environment.
- Native source byte-identical to prior validated build, reused matching compiled native helpers. Packaged ASAR version and relevant source and frontend asset bytes checked. Unsigned Windows x64 NSIS installer CRC and included app/native binaries verified; SHA-256: `da37731326dbdaea55cb28d2c542a80594d0b5dc6c9b0b80eab5074bce38c201`.

## Latest test evidence (0.10.3, 2027-01-01)

- Production build and 116 Node tests passed (11 targeted USB/safety tests). Simulated UI scenarios ui0101.py, capture098.py and ui099.py passed, including passive-device report, SDK M55 reservation, calibration and playback. No physical Windows validation.
- Native code unchanged and matching compiled helpers reused. Unsigned Windows x64 NSIS installer CRC and included app/native binaries verified. Packaged ASAR version and relevant source and frontend asset bytes checked. Installer SHA-256: `76a75427f70280f57d17d2012b54b6b25fed9de560450c78e91244d728756cfd`.

## Latest test evidence (0.10.4 candidate, 2027-01-01)

- Private local candidate based on the verified 0.10.3 source archive (SHA-256 `57636b21704550875d7b79792aaf9cf945870bee4bfb8cf3e021b97e3c8b2e20`) and synchronized public documentation. No GitHub publication or public update change.
- Bounded read-only SDK audit rotates through controller descriptors after the count check; changed identity, mode capabilities or mapping invalidates the connection. RGB frames pause during the audit. SDK selection release clears stale bookkeeping, not physical LEDs. Safety hold remains active; passive USB inventory refreshes on discovery and loss.
- Stable saved device signature format; restore uses linear matching with duplicate rejection. Renderer caches signatures per discovery and shares identical screen projections within a frame. No physical FPS or resource saving numbers claimed.
- Node suite: 117 passed, 0 failed. Targeted SDK tests check same-count replacement, mapping drift, no writes during audit, and one-time output after deselection. Production build passed. Simulated UI scenarios ui0101.py, capture098.py and ui099.py passed, including automatic passive refresh, release and recovery, existing USB protection, calibration and audio.
- Windows x64 physical validation still required: 0.10.3 is Latest, 0.10.1 remains rollback. Candidate installer is unsigned; native sources unchanged with matching cached helpers. Installer CRC and packaged executable/ASAR/native helpers verified. SHA-256: `d63921dc8900e009f458fe83f97af94dbf97206d4ad5b0c61393db359a42bf7e`.

## Latest test evidence (0.10.5 candidate, 2027-01-01)

- Incremental private candidate based on the 0.10.4 maintainer-approved build (local checkpoint d115755). Public release remains 0.10.3: publishing a complete validated 0.10.4 release is pending access to upload the EXE and source assets.
- Renderer skips identical SDK IPC frames after main-process acknowledgement, with a 500 ms heartbeat. Busy/rate-limited attempts are not acknowledged as settled; changed effects keep the selected cadence. M55 exclusion, conflict checks and identity monitor are unchanged. Static 25 FPS simulation sends at most 20 requests per 10 s instead of 250; this is an IPC count, not measured CPU/RAM savings.
- Screen smoothing preserves byte-exact existing output and avoids redundant state updates. Unused hidden capture video requests 5 FPS (may be ignored by the device/OS), restores configured rate upon visible window or Screen mode. Native playback avoids redundant capture audio analysis; hidden inactive polling reduced.
- Build and 120 Node tests passed; simulated UI/scenario tests ui0101.py, capture098.py and ui099.py passed. UI static frame regression passed. Unsigned Windows x64 installer CRC, embedded executable/ASAR/native helpers verified; native source byte-identical to prior helper build. Installer SHA-256: `e16fddae6cb025b2609f834de6443ffc851013a482264de7551206485d7133b5`. Real Windows performance, hardware, startup and installer testing pending. Maintain equivalent test conditions; do not claim measured resource savings.

## 0.11.0 Universal Hardware — private test candidate (2027-01-02)

- Local source baseline 0.10.5, SHA-256 `b435b1f98f229eb5e0948e2d72c81c06e576e1b0df8b4537e7e10d665391ca82`. No new publication. Maintainer approval recorded for 0.10.4 only.
- Hardware inventory now filters SDK categories and recognizes additional passive USB cooling devices. Managed reservations cover recognized NZXT CAM and L-Connect families. No new direct USB driver or firmware commands. M55 stays protected and shared keyboard IDs remain unverified.
- Per-zone non-keyboard projection uses exact validated zone boundaries, bounded geometry caching and existing master intensity/zone settings. Unconfigured headers shown on mixed controllers.
- Local selection bindings supplement legacy signatures with a digest of controller metadata and zone geometry. Duplicate signatures are skipped. A legacy selection can only be bound on its first unambiguous match. SDKs without stable identifiers cannot distinguish every physical replacement, and port changes can require reselection. Early startup retries now restore available outputs while waiting for missing devices.

- Production build passed, 125 Node tests passed with no failures. Simulated UI tests ui0101.py, capture098.py and ui099.py passed, including mixed zones, AIO category filter, replacement requiring reselection, calibration and playback. Unsigned Windows x64 installer CRC, embedded executable/ASAR/native helpers and packaged source/asset bytes verified. Matching cached helpers reused after native source comparison. Installer SHA-256 `bb0fcabcbf0c476d6ea87f0cd486901dc350b749b513ee892cc4e8f39929c8f1`. Physical Windows tests still required.

## Next tasks

1. Test the M55 with the managed engine, without standalone OpenRGB: confirm normal right-click and buttons before/after detection; M55 RGB must remain excluded. Other devices should still animate. Use iCUE separately for mouse lighting.
2. On TECURS KB510 in cabled USB mode, open Devices → USB devices without active SDK output → 05AC:0250 → Read USB properties → Copy USB properties. Confirm controller and compatible driver before any writes. Confirm onboard lighting responds to Fn + PgUp. If no passive device is listed, use the existing unplug/compare diagnostic.
3. Validate CPU/RAM on Windows using the same profile/effect as 0.10.1, check background Pulsar, reconnect and profiles. Broader compatibility and performance remain progressive.
4. Test candidate 0.11.0 on Windows, verify per-zone lighting on a mixed controller, vendor coexistence and reconnect after a topology change, compare idle/active CPU and RAM at the same preset, GPU/keyboard/mouse/zone output, deactivate then single-shot test, unplug/replug with other devices present, screen/audio/Pulsar and startup with G HUB. Check CPU/RAM at equivalent settings. Verify update download and profile migration. Keep 0.10.1 available for rollback. Publish only after maintainer validation and authorization.
