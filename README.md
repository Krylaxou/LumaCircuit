<div align="center">

<img src="public/lumacircuit.png" width="120" alt="LumaCircuit logo">

# LumaCircuit

**Your setup. Your colors. Your rhythm.**

An open-source RGB lighting studio for Windows.

Synchronize supported keyboards, mice and PC lighting with your music, screen and keystrokes — all from one workspace.

[![Download](https://img.shields.io/badge/Download-Latest%20release-7657E8?style=for-the-badge)](https://github.com/Krylaxou/LumaCircuit/releases/latest)
[![Windows](https://img.shields.io/badge/Windows-x64-0078D4?style=for-the-badge)](https://github.com/Krylaxou/LumaCircuit/releases/latest)
[![License](https://img.shields.io/badge/License-MIT-2EA44F?style=for-the-badge)](LICENSE)

[Features](#features) · [Getting started](#getting-started) · [Compatibility](#hardware-compatibility) · [Community](#community)

</div>

---

## About LumaCircuit

LumaCircuit brings reactive lighting and creative control together in a single desktop application. Whether you want a subtle ambient glow, a keyboard that responds to every keystroke or an entire setup that follows your music, you can build your own lighting experience without writing code.

Choose **Simple** for everyday controls or **Studio** for detailed customization, device mapping and diagnostics.

## Features

| Experience | What you can do |
| :--- | :--- |
| 🎨 **Animations** | Customize colors, palettes, waves and dynamic lighting effects. |
| 🎵 **Audio visualizer** | React to Windows playback with frequency-based colors and smoothing. |
| 🖥️ **Screen reactive** | Sample screen colors across displays and route them to individual devices. |
| ⌨️ **Keyboard reactive** | Create ripples and Pulsar overlays, including optional background reactions. |
| 💡 **Device control** | Preview supported lighting, calibrate keyboard layouts and configure exposed LED zones. |
| 💾 **Profiles** | Save lighting setups, restore sessions and reconnect remembered devices. |
| ⚡ **Performance** | Choose performance presets and supported device refresh rates. |
| 🌐 **Languages** | Switch between English and French. |

## Getting started

### 1. Download

Visit the [latest release](https://github.com/Krylaxou/LumaCircuit/releases/latest) and download **LumaCircuit-Setup-X.Y.Z.exe** from Assets.

### 2. Install

Run the Windows x64 installer. When upgrading, quit the previous instance from the system tray first. Existing profiles are intended to be preserved. The installer is currently unsigned, so Windows may display a security warning.

### 3. Connect your lighting

The first-time setup wizard checks for RGB software conflicts and offers to install the managed OpenRGB engine separately. No previous RGB software is required. If you already have an OpenRGB SDK server, you can use the existing-server option instead.

Select **Detect devices**, then **Select my devices** and enable the supported lighting outputs you want to control.

### 4. Make it yours

Try a rainbow animation, keyboard ripple or audio visualizer. For music, select **Listen to Windows audio**; for screen lighting, choose a display or window. Save your setup as a profile.

Closing the window keeps lighting running in the background. Use the tray icon to quit completely.

## Hardware compatibility

LumaCircuit uses OpenRGB and offers a separate SignalRGB compatibility route. Actual support depends on the backend, device controller and available lighting modes.

| Hardware | Support |
| :--- | :--- |
| Keyboards and mice | Compatible RGB controllers; per-key control where exposed |
| Graphics cards and motherboards | Supported OpenRGB controllers |
| RAM, fans, AIOs and LED strips | Where supported directly or through an exposed controller or lighting header |
| Other USB devices | Read-only discovery; detection does not imply RGB control |

> [!IMPORTANT]
> Use only one RGB writer per device. Keep headset audio and cooling services available. LumaCircuit does not control fan speed or install unverified hardware drivers.

### Known limitations

- **Corsair M55 RGB Pro:** managed OpenRGB detection and lighting writes are blocked to protect normal mouse input while the [upstream issue](https://gitlab.com/CalcProgrammer1/OpenRGB/-/issues/3810) is investigated. Use iCUE separately for its lighting.
- **TECURS KB510:** USB diagnostics are available; RGB control is not verified. Shared USB identities are not sufficient to select a driver.
- Version 0.10.3 passed automated checks, but physical Windows validation is still pending. Version 0.10.1 remains available for rollback.

<details>
<summary><strong>Advanced setup, calibration and troubleshooting</strong></summary>

## Language, profiles and diagnostics

Select English or Français in Settings → Language / Langue. Changing language reloads the interface. Expand Profiles above the workspace to manage sessions. In Studio, select Audio to open the Windows playback controls at the top.

For a calibration check, open Visual alignment. The blue area and yellow outline are sampled at key positions and sent to enabled OpenRGB keyboards. Select Apply frame to Screen lighting to keep that projection on mapped keyboard outputs when you leave calibration. Hardware with grouped lighting zones has coarser boundaries. SignalRGB uses its installed canvas effect.

Settings → Diagnostics contains an optional session log. It stores the most recent 100 status events in memory. Disable recording or clear the log at any time.

The Corsair M55 family is held out of OpenRGB frame and single-shot writes while the upstream [right-click issue](https://gitlab.com/CalcProgrammer1/OpenRGB/-/issues/3810) is investigated. The hold covers model aliases and the USB identity 1B1C:1B70. Since 0.10.2, LumaCircuit disables the exact M55 detector in its managed OpenRGB 1.0 configuration before startup; external OpenRGB configurations are not changed. The maintainer reports that normal mouse input works with 0.10.2, but M55 RGB is unavailable by design. Keep iCUE for M55 lighting and do not test OpenRGB writes to this mouse. SignalRGB compatibility can be tested separately with the managed engine stopped; M55 synchronization is not verified.

In My devices, **Find a missing USB device** compares Windows USB identities before and after connecting one device. The result is a read-only diagnostic, not RGB support. The original 046D:C232 result is a Logitech virtual keyboard ID. The later physical USB parent reported for the TECURS KB510 is 05AC:0250, a shared identity used by multiple keyboard models. In Devices, expand **USB devices without active SDK output**, find that ID, then **Read USB properties** and **Copy USB properties**. This read-only report helps disambiguate the controller; it does not enable RGB. Never bind a driver based on the shared ID alone.

In My devices, Rescan devices restarts the managed engine for a fresh hardware inventory; Detection details lists inaccessible and unreadable controllers. In external compatibility mode it refreshes the existing SDK connection. LED header size must be configured in OpenRGB when needed. Zone switches disable individual exposed zones without changing other zone settings.

## Windows playback and keyboard calibration

In Audio, choose **Listen to Windows audio** and play sound through your default Windows output. This mode works with the window in the background. Stop and restart listening after switching playback devices. The local WASAPI helper sends frequency levels to the interface. It does not record an audio file.

In Simple view, open **Calibrate SignalRGB** below the live keyboard controls to resize the mapping frame. For a keyboard driven by managed OpenRGB, go to **Devices**, enable the keyboard, open its settings, choose per-key mapping and use **Identify an LED**.

## Troubleshooting

| Symptom | What to try |
| --- | --- |
| The wizard reports a conflict | Read the listed process names. Release the affected lighting device in the competing app or use the existing SDK server. |
| No devices appear | Wake the device, check USB and verify that OpenRGB lists lighting zones. Run detection again. |
| Windows refuses a capture | Unlock the desktop and choose an entire display or another visible window. Version 0.9.8 retries video alone when Windows reports a read failure. |
| A key lights up in the wrong place | Choose the correct keyboard size, then inspect the device layout and identify the physical LED. |


</details>

## Updates

Open **Updates → Check now** to check stable releases. Optional daily checks are available. Downloaded installers are checked for size and SHA-256 integrity.

See the [changelog](CHANGELOG.md) for release history and [French release notes](docs/CHANGELOG-fr.md).

## Development

Built with Electron, React, TypeScript and native Windows helpers. The project is under active development.

- [Build and distribution guide](DISTRIBUTION.md)
- [Development status](DEVELOPMENT_STATUS.md)
- [Development guidelines](AGENTS.md)

## Community

Feedback, bug reports and contributions are welcome. Open an [issue](https://github.com/Krylaxou/LumaCircuit/issues) with your device model, application version and steps to reproduce the problem. For hardware reports, include the read-only USB diagnostic when available, without personal information.

If you enjoy LumaCircuit, consider starring the repository to support its development.

## License

LumaCircuit is distributed under the [MIT license](LICENSE). Third-party components retain their respective licenses.

---

<div align="center">

**LumaCircuit** · Created by [Krylaxou](https://github.com/Krylaxou)

Light up your setup, your way.

</div>
