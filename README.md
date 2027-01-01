
<div align="center">

# LumaCircuit

### Your setup. Your colors. Your atmosphere.

**A unified, customizable RGB lighting experience for Windows.**

[![Latest release](https://img.shields.io/github/v/release/Krylaxou/LumaCircuit?style=for-the-badge&color=8B5CF6)](https://github.com/Krylaxou/LumaCircuit/releases/latest)
![Platform](https://img.shields.io/badge/Windows-x64-0078D4?style=for-the-badge)
[![License](https://img.shields.io/github/license/Krylaxou/LumaCircuit?style=for-the-badge)](https://github.com/Krylaxou/LumaCircuit)
[![Downloads](https://img.shields.io/github/downloads/Krylaxou/LumaCircuit/total?style=for-the-badge&color=22C55E)](https://github.com/Krylaxou/LumaCircuit/releases)

**[Download LumaCircuit](https://github.com/Krylaxou/LumaCircuit/releases/latest)** · [Getting Started](#getting-started) · [Report an Issue](https://github.com/Krylaxou/LumaCircuit/issues)

</div>

---

## Version 0.10.1 — important compatibility information

- The first-time setup wizard installs or reuses the supported OpenRGB engine. The Windows installer is the recommended download. Portable assets may be available for older releases.
- This release adds French/English language selection, Windows playback capture, a profile workspace, improved visual keyboard alignment, device reconnection and zone controls.
- **Corsair M55 RGB Pro:** an [upstream OpenRGB issue](https://gitlab.com/CalcProgrammer1/OpenRGB/-/issues/3810) can affect right-click input. LumaCircuit blocks lighting writes to this family, but OpenRGB discovery itself has not been proven safe. Keep the LumaCircuit managed RGB engine and OpenRGB stopped while an affected M55 is connected; use iCUE alone for this mouse. If input is affected, stop the RGB engines and reconnect the mouse. Do not remove the safety hold.
- **TECURS KB510:** PC-controlled RGB compatibility is not verified. Use the keyboard's built-in lighting controls for now. Report its actual USB hardware ID and whether OpenRGB detects it, rather than assuming a driver based on its name.
- Device category support depends on the exact controller and the OpenRGB backend; physical zone switching has not yet been validated by the maintainer.

## Discover LumaCircuit

Your computer is more than a machine. It is your personal space, your creative environment, and your gaming setup.

LumaCircuit is a free, open-source RGB lighting application designed to bring compatible devices together through a single interface.

Whether you want a clean and minimalist workspace, an immersive gaming atmosphere, or lighting that reacts to your favorite music, LumaCircuit gives you the tools to make your setup truly yours.

No programming skills or previous experience with RGB software are required.

## Make your setup come alive

| Feature | Experience |
| :--- | :--- |
| 🎨 Dynamic lighting | Create personalized lighting environments with colors and animated effects. |
| 🎵 Audio visualizer | Turn music, games, and system audio into reactive lighting. |
| ⌨️ Keyboard reactivity | Make your lighting respond to your keystrokes in real time. |
| 🖥️ Screen synchronization | Extend the colors of your screen into your physical environment. |
| 🌈 Multi-device control | Synchronize compatible RGB devices from one application. |
| 📺 Multi-monitor support | Create lighting experiences using multiple displays. |
| 💾 Custom profiles | Save different lighting configurations for gaming, work, or relaxation. |
| ⚡ Performance settings | Adjust lighting refresh rates to suit your computer. |
| 🔄 Session restoration | Automatically restore your previous lighting configuration. |
| 🔔 Update checker | Stay informed about new releases directly from the application. |

---

## Download

LumaCircuit is available for **Windows 64-bit**.

Visit the [latest release page](https://github.com/Krylaxou/LumaCircuit/releases/latest) and choose your preferred edition under **Assets**.

| Edition | Recommended for |
| :--- | :--- |
| **Windows Installer (.exe)** | Most users, especially first-time users. |
| **Portable Edition (.7z)** | Advanced users who prefer to run the application without a standard installation. |
| **Source Code** | Developers who want to explore or build the application. |

### [Download the latest version](https://github.com/Krylaxou/LumaCircuit/releases/latest)

You do not need to download the source code to use LumaCircuit.

---

## Getting Started

### Never used RGB software before?

You are in the right place.

RGB lighting allows compatible keyboards, mice, graphics cards, and other hardware to display customizable colors and lighting effects.

LumaCircuit brings supported devices together so that you can manage their lighting from one place.

### Step 1 — Install LumaCircuit

1. Open the [latest release page](https://github.com/Krylaxou/LumaCircuit/releases/latest).
2. Scroll down to the **Assets** section.
3. Download the file named `LumaCircuit-Setup-...exe`.
4. Run the installer and follow the instructions.
5. Launch LumaCircuit.

The installer is the recommended option for new users.

### Step 2 — Configure the lighting engine

Open the **Devices** section inside LumaCircuit.

The lighting engine communicates with your RGB hardware and sends colors and animations to your devices.

LumaCircuit offers different approaches depending on your existing configuration.

| Your situation | Recommended approach |
| :--- | :--- |
| You have never installed RGB software | Managed OpenRGB engine |
| You already use OpenRGB | Compatibility mode |
| You already use SignalRGB | Compatibility mode |
| You use manufacturer software for audio or cooling | Keep the required services and avoid conflicting RGB control |

The managed engine downloads OpenRGB separately when required.

You do not need to manually configure an OpenRGB server when using the managed engine.

### Step 3 — Connect your devices

1. Open the **Devices** section.
2. Allow the lighting engine to detect your hardware.
3. Select the devices you want LumaCircuit to control.
4. Choose an animated or static lighting effect.
5. Check that your physical devices respond correctly.

Device availability depends on hardware compatibility and the selected lighting engine.

### Step 4 — Create your first lighting experience

Start with a simple static color to confirm that your devices respond correctly.

Once everything is working, explore more advanced experiences:

- **Static lighting:** a clean, consistent color.
- **Animated lighting:** dynamic colors and movement.
- **Audio reactive:** lighting that follows your music.
- **Keyboard reactive:** effects triggered by your keystrokes.
- **Screen synchronization:** lighting inspired by the colors displayed on your monitor.

Customize your settings until you find an atmosphere that suits you.

### Step 5 — Save your setup

Open the **Profiles** section to save your lighting configuration.

You can create different profiles for gaming, productivity, entertainment, or everyday use.

LumaCircuit can restore your previous session and reconnect recognized devices when Windows starts.

---

## Already using another RGB application?

LumaCircuit is designed to accommodate different lighting configurations.

However, multiple applications attempting to control the same physical LEDs simultaneously may cause flickering, interruptions, or unexpected behavior.

Avoid assigning the same RGB device to multiple lighting engines.

You can keep software such as Logitech G HUB running for audio features, provided that it does not conflict with LumaCircuit's lighting control.

Do not disable services required for cooling, audio, or other essential hardware functions.

---

## Hardware compatibility

LumaCircuit uses supported lighting backends to communicate with RGB hardware.

Potentially supported device categories include:

- RGB keyboards
- RGB mice
- Graphics cards
- Motherboards
- RGB controllers
- Fans and LED strips

Compatibility depends on the exact hardware model, firmware, and lighting backend.

Not every RGB device supports individual LED control, animations, or every available effect.

For more information about OpenRGB hardware support, visit the [OpenRGB website](https://openrgb.org/).

## Performance

Different computers have different performance capabilities.

LumaCircuit provides adjustable lighting refresh rates to help balance animation smoothness and system resource usage.

Lower refresh rates may be useful for older computers or resource-intensive gaming sessions, while higher refresh rates can provide smoother lighting on compatible hardware.

---

## Background operation

LumaCircuit can continue running when its main window is closed.

Your lighting remains active while the application runs in the Windows system tray.

To completely stop LumaCircuit, right-click its system tray icon and select **Quit**.

### Windows startup

LumaCircuit can automatically:

- Launch when you sign into Windows.
- Restore your previous lighting session.
- Reconnect previously selected and recognized RGB devices.
- Load your saved configuration.

These behaviors can be customized through the application settings.

---

## Updating LumaCircuit

You can check for new versions directly from the application.

1. Open the **Updates** section.
2. Select **Check now**.
3. Download the available update.
4. Completely close LumaCircuit from the system tray.
5. Run the new installer.

Existing profiles and preferences are designed to be preserved during updates.

You can also manually download updates from the [GitHub Releases page](https://github.com/Krylaxou/LumaCircuit/releases).

---

## Troubleshooting

| Problem | Suggested solution |
| :--- | :--- |
| My device is not detected | Check the selected lighting engine and hardware compatibility. |
| My LEDs are flickering | Make sure another RGB application is not controlling the same device. |
| My lighting does not respond | Check that the device is selected as an active output. |
| Screen synchronization is not working | Check Windows capture permissions and competing capture applications. |
| Audio visualization is not working | Check the selected audio source and Windows audio output. |
| LumaCircuit is still running after closing the window | Use the system tray icon and select Quit. |
| Animations are not smooth | Try adjusting the lighting refresh rate. |

If your issue persists, please [open a GitHub issue](https://github.com/Krylaxou/LumaCircuit/issues).

Include your LumaCircuit version, hardware model, selected lighting engine, and a description of the problem.

---

## Security and privacy

LumaCircuit is currently under active development, and its Windows installer is unsigned.

Windows SmartScreen may display an unknown publisher warning.

Always download LumaCircuit from its official GitHub repository and verify the file integrity before installation.

SHA-256 checksums can be used to verify downloaded release assets. File integrity verification does not establish the identity of the software publisher.

The update checker contacts GitHub without sending your lighting profiles, screen captures, or device information.

---

## Development status

LumaCircuit is an independent open-source project under active development.

Some features may behave differently depending on your hardware configuration. Bugs and compatibility limitations may occur.

### Roadmap

Future development priorities include:

- A dedicated first-time setup wizard.
- Improved automatic hardware detection.
- Expanded device compatibility.
- Improved LED mapping and visual calibration.
- More lighting effects and color palettes.
- Advanced audio visualization.
- Improved screen synchronization.
- Performance and stability improvements.
- English and French interface localization.
- Improved diagnostics and troubleshooting tools.

The roadmap represents planned improvements, not guaranteed release dates.

---

## Contributing

Community feedback is an important part of LumaCircuit's development.

You can support the project by:

- Reporting bugs.
- Sharing hardware compatibility results.
- Suggesting new features.
- Contributing code or documentation.
- Sharing LumaCircuit with others.
- Giving the repository a star.

For build and distribution instructions, see [DISTRIBUTION.md](DISTRIBUTION.md).

## License

LumaCircuit is distributed under the MIT License.

Third-party components retain their respective licenses. OpenRGB is distributed separately.

---

<div align="center">

## LumaCircuit

**Light beyond limits.**

Free. Open source. Built for personalization.

Developed by [Krylaxou](https://github.com/Krylaxou).

[Download](https://github.com/Krylaxou/LumaCircuit/releases/latest) · [GitHub](https://github.com/Krylaxou/LumaCircuit) · [Feedback](https://github.com/Krylaxou/LumaCircuit/issues)

⭐ If you enjoy LumaCircuit, consider starring the repository.

</div>
