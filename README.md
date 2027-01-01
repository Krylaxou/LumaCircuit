<p align="center"><img src="public/lumacircuit.png" width="96" alt="LumaCircuit"></p>

# LumaCircuit

Turn your Windows keyboard, mouse and other supported RGB devices into a live display of your screen colors, music or keystrokes.

**[Download the latest Windows release](https://github.com/Krylaxou/LumaCircuit/releases/latest)** · [Report a problem](https://github.com/Krylaxou/LumaCircuit/issues) · [Build from source](DISTRIBUTION.md)

## First installation

1. Open the latest release. Under **Assets**, download **LumaCircuit-Setup-X.Y.Z.exe** for Windows x64.
2. Run the installer. If you are upgrading, quit LumaCircuit from its tray icon first. The installer uses your Windows account and keeps your saved profiles.
3. In version 0.9.8, **First-time setup** checks for software conflicts and offers to install the verified OpenRGB engine. If you already run an OpenRGB SDK server, choose **Check existing OpenRGB SDK server**.
4. Choose **Detect devices**, then **Select my devices**. Enable the lights you want LumaCircuit to control. Assign each lighting output to one RGB controller. Headset audio and cooling services can stay running.
5. Try a rainbow wave, a reactive keyboard ripple or a frequency-based audio effect. Screen and system audio effects require you to select a capture source.

You can skip the wizard and reopen it in **Settings**. Closing the main window keeps your lights running. Use the tray icon to quit.

## Features

- Live device previews and adjustable keyboard mapping
- Screen sampling across displays and device-specific routing
- Audio visualization with frequency colors and adjustable smoothing
- Local animations, keyboard ripples and performance presets
- Named profiles, optional startup at sign-in and reconnection of remembered devices

Hardware coverage depends on the selected backend and device lighting modes. Device detection alone does not guarantee per-key control. The managed engine downloads OpenRGB separately on first use.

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

## Updates and license

Use **Updates → Check now** to check stable GitHub releases. Daily checks are optional. LumaCircuit checks the downloaded installer's size and SHA-256 digest before opening its folder. Windows builds are unsigned.

LumaCircuit is distributed under the [MIT license](LICENSE). Third-party components retain their own licenses.
