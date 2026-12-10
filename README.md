# Nolan Player

A modern, native-powered IPTV player for desktop, built with Rust, Tauri and libmpv.

Nolan Player focuses on performance, reliability, simplicity and privacy. It is designed to provide a smooth media playback experience while keeping user data local.

## Features

### Media Playback

- Live TV, movies and TV series.
- Native video playback powered by libmpv.
- Hardware-accelerated decoding on supported devices.
- Fullscreen playback.
- Picture-in-Picture.
- Audio and subtitle track selection.
- Playback speed controls.
- Video seeking and keyboard shortcuts.

### Playlist Management

- Xtream Codes playlist support.
- Multiple playlist management.
- Secure credential storage.
- Local catalog synchronization.
- Category-based browsing.
- Paginated and virtualized media catalogs.

### User Experience

- Modern desktop interface.
- Dark and light themes.
- Local media catalog storage.
- Desktop-focused navigation.

## Download

Windows x64 builds will be available on the [GitHub Releases](../../releases) page.

Download the latest installer and follow the installation instructions.

Early releases may contain bugs, compatibility issues and incomplete features.

## System Requirements

- Windows 10 or Windows 11, 64-bit.
- Microsoft Edge WebView2 Runtime.
- An internet connection for streaming.
- A valid IPTV playlist from an authorized provider.

Hardware acceleration depends on the device, graphics drivers and media codec.

## Technology Stack

| Technology       | Purpose                        |
| ---------------- | ------------------------------ |
| Rust             | Native application logic       |
| Tauri 2          | Desktop application framework  |
| libmpv           | Native media playback          |
| React            | User interface                 |
| TypeScript       | Type-safe frontend development |
| Tailwind CSS     | Styling                        |
| shadcn/ui        | UI components                  |
| Zustand          | State management               |
| TanStack Query   | Data fetching and caching      |
| TanStack Virtual | List and grid virtualization   |
| SQLite           | Local data persistence         |
| SQLx             | Database access                |
| Keyring          | Secure credential storage      |
| Bun              | JavaScript tooling             |
| Vite             | Frontend build tooling         |

## Architecture

Nolan Player separates the user interface, application logic, local persistence and native playback engine.

The React frontend communicates with the Rust backend through Tauri IPC. Media decoding and rendering are handled by libmpv, while SQLite provides local catalog storage.

The application does not require a dedicated remote backend.

## Project Structure

```text
nolan-player/
├── src/
│   ├── app/
│   ├── components/
│   ├── core/
│   ├── features/
│   ├── infra/
│   └── screens/
├── src-tauri/
│   ├── migrations/
│   ├── resources/
│   ├── src/
│   └── vendor/
├── public/
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Git
- Bun
- Rust and Cargo
- Microsoft Visual Studio C++ Build Tools
- Microsoft Edge WebView2 Runtime

The required native libmpv resources must also be available in the expected project directory.

Refer to the official Tauri documentation for additional Windows development requirements.

### Install Dependencies

```bash
bun install
```

### Development

```bash
bun run tauri dev
```

### Production Build

To generate a Windows NSIS installer:

```bash
bun run tauri build --bundles nsis
```

The installer is generated in:

```text
src-tauri/target/release/bundle/nsis/
```

## Code Quality

### TypeScript

```bash
bunx tsc -p tsconfig.app.json --noEmit
```

### Rust

```bash
cd src-tauri

cargo fmt --check
cargo check
cargo clippy --all-targets
cargo test --lib
```

## Performance

Nolan Player is designed around:

- Native video decoding and rendering.
- Local database queries.
- Paginated catalog access.
- Virtualized media lists.
- Efficient playback session management.
- Hardware acceleration when available.

Performance is an ongoing development priority. Actual results depend on the hardware, media format, network conditions and IPTV provider.

## Privacy

Nolan Player is designed to keep playlists, preferences and user activity on the local device.

IPTV credentials are stored using the operating system's credential storage mechanism.

Streaming requests are sent to the configured IPTV provider. Nolan Player does not operate an intermediary streaming server.

## Roadmap

- Playback performance improvements.
- Improved network resilience and buffering.
- Broader IPTV provider compatibility.
- Extended electronic program guide support.
- Catch-up playback.
- M3U playlist support.
- Improved accessibility.
- Additional platform support.
- Automatic application updates.

The roadmap may evolve based on user feedback and development priorities.

## Contributing

Contributions, bug reports and feature requests are welcome.

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a contribution.

## Security

For security-related issues, please follow the instructions in [SECURITY.md](SECURITY.md).

## License

See the [LICENSE](LICENSE) file for project licensing information.

Third-party components remain subject to their respective licenses.

## Disclaimer

Nolan Player is a media player only.

It does not provide IPTV subscriptions, channels, playlists, movies, television series or other audiovisual content.

Users must provide their own authorized media sources and comply with applicable laws and content provider terms.

---

Built with Rust, Tauri and React.
