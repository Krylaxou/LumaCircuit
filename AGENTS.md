# LumaCircuit development instructions

These standing instructions apply repository-wide to every development session, regardless of model. Follow any applicable more specific instructions and the maintainer's current request.

## Start of each session

1. Read this file and [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) before investigating or editing application code.
2. Confirm the working directory, branch/revision, version and existing changes. Use `git status --short --branch`, a short `git log` and scoped diffs when Git metadata is available. If working from a source archive, identify the version in `package.json` and distinguish it from the public revision.
3. Identify the smallest relevant entry point, dependencies and tests. Prefer targeted `rg` searches, file reads, Git diffs and history. Reuse earlier findings and validated implementations. Do not repeatedly scan the entire repository or inspect generated output, dependencies, installers or caches unless needed for the task.
4. Expand the investigation when focused analysis cannot explain the behavior, when cross-component regressions are plausible, or when safety or correctness is uncertain.

## Implementation and reliability

- Make incremental, reviewable changes within the requested scope. Avoid unnecessary refactors, dependencies and unrelated formatting. Preserve working features, existing callers, user changes and backward compatibility, including saved profiles, selected devices, calibration and migrations.
- Prefer the existing rendering, capture, routing, profile and engine abstractions. Trace the normal entry point through preview and physical output when relevant.
- Hardware safety, HID input integrity, RGB stability and reliability take priority over tokens, speed and convenience.
- Keep lighting control isolated from ordinary keyboard/mouse input, headset audio and cooling. Do not send undocumented HID commands, claim unknown interfaces or change firmware to make RGB work. Never enable overlapping RGB writers on one device; respect ownership, supported modes, zones and reservations. Avoid blanket shutdown of unrelated vendor services.
- Validate device identity, capabilities and mapping before writes. Handle partial failures, disconnects, retries, relaunch and resource cleanup safely. For reported input failures, establish the cause before lifting any protective hold; use mocks or read-only diagnostics first.
- Do not silently drop unsupported devices or advertise compatibility based on detection alone. Explain actionable limitations. Keep Simple and Studio accessible and consistent, with clear state feedback and English/French parity where supported.

## Verification and releases

- After each modification, run the smallest relevant test(s), e.g. `node --test tests/<relevant>.test.cjs`. Build with `npm run build` when UI, TypeScript or packaging inputs change. Add or adjust regression tests when needed to catch the reported failure.
- Before a release, run `npm test`, a production build and applicable broader UI/integration regression tests. Follow [DISTRIBUTION.md](DISTRIBUTION.md) for native helper builds, Windows packaging, installer integrity and update checks. Use locked dependencies.
- For hardware, capture, background input, startup, reconnection or engine changes, validate the affected paths on Windows and representative hardware before claiming physical compatibility. Simulation and package checks are distinct from real-device validation.
- Report test results and any skipped, failed or unavailable checks accurately. Documentation-only tasks need documentation/diff verification, not application rebuilds.
- Keep test builds separate from the public stable version. Preserve user data and rollback paths. Publish code/release assets and tags for a new application version only after maintainer validation and authorization. Follow existing versioning and update-integrity requirements; do not reuse released version identifiers for changed binaries.

## Efficient use of context and tools

- Load skills, Figma, Context7 and external documentation only when necessary for the task, or when explicitly requested or required. Prefer relevant primary documentation and the installed dependency version. Reuse applicable findings.
- Keep command output bounded to useful lines, failures and summaries; avoid dumping full logs or large files when a focused excerpt suffices. Batch independent reads where practical. Do not trade safety or verification for token savings.
- Keep progress and final summaries concise: changed files/behavior, verification, limitations, and next step.

- Use the minimum number of agents necessary. Delegate only independent tasks with a clear benefit; avoid duplicate investigation, and integrate and verify all changes centrally. Adapt agent count and reasoning to complexity and quota without compromising safety or test coverage.

## Maintain development status

Update DEVELOPMENT_STATUS.md after significant fixes, features, architecture changes, test results, hardware findings or release decisions. Keep it a short, current handoff, not a second changelog. Record the date, exact baseline/revision (when known), completed changes, outstanding bugs, evidence and next tasks. Replace stale entries; preserve material unresolved risks. Distinguish user-reported, simulated and real-hardware results and public versus local builds. Do not store secrets, private logs, or personal identifiers.

At the end of every task, recommend the most economical suitable **available model and reasoning level** for the next task. Prefer a lightweight coding model and low reasoning for routine edits, a standard coding model and medium reasoning for normal implementation, and stronger reasoning for complex debugging, hardware/HID, concurrency, migration or release risks. Adapt to the currently available models and quota; do not reduce necessary investigation or testing.
