# Build and release

Install Node.js 24 with npm, Python 3.11 or later, Zig 0.13 and NSIS 3. Make python, npm, zig and makensis available on PATH.

Run `python scripts/prepare.py` from the source directory. The script installs locked dependencies, builds the native keyboard helper, compiles the interface, runs the Node tests and builds the Windows x64 installer. Output is written to release-public. To prepare a different version, pass its three-part version number to the script.

For the desktop interface tests, install Python Playwright and its Chromium runtime. After building the interface, run `python tests/ui098.py` and `python tests/capture098.py`. These scenarios simulate the Windows host. Validate USB detection, startup, keyboard events, audio loopback and screen capture on Windows before distribution.

## Publish an approved version

1. Verify the source revision, the signed or unsigned status, and the SHA-256 digest of the final installer.
2. After maintainer acceptance, push the reviewed sources and English documentation to Krylaxou/LumaCircuit. Tag the matching commit vX.Y.Z.
3. Publish a stable GitHub release. Attach LumaCircuit-Setup-X.Y.Z.exe and compare the published asset digest and size with the tested installer.
4. Open Updates in the previous stable version, check availability, download the installer and verify profile migration on Windows.
