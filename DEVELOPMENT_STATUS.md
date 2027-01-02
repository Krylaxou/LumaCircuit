# LumaCircuit development status

Updated 2027-01-02. Maintain this file as the current handoff; use CHANGELOG.md and Git history for older details.

## Baselines

- Public baseline Krylaxou/LumaCircuit v0.11.0 (087a609750b904ed910631bb013390ac4e82e6ba). Source archive SHA-256 b8ae9352119d9e5219786cc8a72766f569b07dbcd0cc221ef9447c7f78953a9a.
- Public latest: v0.12.0 Creative Lighting, published with maintainer authorization on 2027-01-02 at commit a08547fdbe810b07f87aa3586de6b2675fb31bb0. GitHub API confirms stable Latest and exact installer/source asset digests and sizes; all 148 reviewed files match the tag. The v0.11.0 update parser recognizes 0.12.0. Physical Windows validation is pending; retain v0.11.0 for rollback.

## Architecture / where to look

| Area | Entry points |
| --- | --- |
| Desktop | Electron main/preload in electron/main.cjs and electron/preload.cjs; React 18, TypeScript, Vite in src/App.tsx and related components |
| Effects, capture and layout | src/engine/ (lights, audio, screen, routing, profiles); renderer previews and calibration in src/Board.tsx, src/Align.tsx, src/Calibration.tsx where present |
| Hardware | src/Bridge.tsx; electron/lighting.cjs, managed-engine.cjs, mapping.cjs; managed OpenRGB SDK (localhost:16742) or external SDK (default 6742); separate SignalRGB compatibility route |
| Background / Windows capture | native/Pulse.c and electron/pulse.cjs; native/Loopback.c and electron/playback.cjs for WASAPI loopback |
| Startup, profiles, updates | electron/login-policy.cjs where present, profile-data.cjs, updates.cjs; renderer settings and profiles |
| Build and tests | package.json scripts, scripts/prepare.py, distribution.py, DISTRIBUTION.md; tests/*.test.cjs and targeted Python Playwright scenarios |

The managed engine installs OpenRGB separately. Hardware availability, mappings and lighting modes depend on OpenRGB/backend support. Device identity and ownership must be checked before activation.

## 0.12.0 changes and verification

- src/engine/palette.ts normalizes legacy profiles, bounds JSON imports, and samples 1–16 gradient stops. src/Creative.tsx and src/swatches.ts provide an editor, 50 presets and a local library. A profile holds the current palettes, link choice and symmetry. Saved palette copies are local and export separately.
- Three continuous/reactive effects, four audio views, mirrored projection, optional linked audio palette, minimum light from palette or rotating RGB and a Pulsar palette option. No new HID, SDK or firmware paths. Fixed rainbow retains its original rendering.
- Production build and 130 Node tests passed. Simulated Chromium runs creative120, ui0101, capture098 and ui099 passed. Includes 16-stop palette and named profile round trips, Simple to Studio, French at 800 × 650, calibration, capture and device scenarios.
- Windows x64 installer unsigned. Cached helper binaries reused after native source comparison. Verified CRC, packaged renderer and Electron files, embedded app and native binaries. SHA-256 7649f3b3c257df84eb6e82826e2d8905b4f0b91757fe41f5f00af284d0972a4f.

## Open issues / current evidence

| Priority | Issue and next check |
| --- | --- |
| Critical | Corsair M55 right-click failure reported locally and upstream (OpenRGB #3810); cause unconfirmed. Candidate blocks OpenRGB frame and single-shot writes for this family. 0.10.2 inhibits the precise M55 detector before managed launch; external engines remain untouched. 0.10.2 user reports mouse input works with LumaCircuit running, but no RGB detection. Hold remains active until safe driver validation. |
| High | Physical blue/yellow frame previously missing or stale, Screen output sometimes returning only after restart. 0.10.0 reported working; continue routine regression checks. |
| High | GPU and motherboard detection on a second PC reported OK in 0.10.1. Physical zone toggling remains untested; broader device coverage still requires hardware validation. |
| High | TECURS KB510: Windows key events reach preview but device is absent from RGB SDK, no physical lighting. User now reports physical parent 05AC:0250 (15 interfaces); shared ID is not a unique controller identity. Earlier 046D:C232 is a Logitech virtual keyboard ID. Use selected USB property report; no generic write. |
| Medium | Verify startup confirmation, session/profile restoration, independent playback and screen capture on Windows, including audio/capture source changes and USB reconnection. Check French coverage for remaining technical labels and accessibility in both views. |

Past user confirmations include stable Pyro animation up to 25 FPS, Harpoon/GPU detection, multi-display capture, background operation and profile retention on earlier builds. These do not replace candidate regression testing. Preserve G HUB headset/audio coexistence and confirmed behavior.

## Next tasks

- Test upgrade on Windows with existing profiles and calibration. Compare Simple and Studio, reactive key positions, audio loopback and symmetry, screen capture, per-zone output and reconnect with G HUB active. Measure CPU and RAM at matching presets, including minimized mode.
- Check keyboard and mouse input independently of lighting. Keep unverified controllers protected. Confirm user validation and explicit authorization before publication.
