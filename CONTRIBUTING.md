# Contributing to Nolan Player

Thank you for your interest in contributing to Nolan Player.

Contributions that improve performance, reliability, accessibility, usability and code quality are welcome.

## Getting Started

1. Fork the repository.
2. Clone your fork locally.
3. Install the required development tools.
4. Install project dependencies with `bun install`.
5. Create a branch for your changes.
6. Start the application with `bun run tauri dev`.

Read the README for detailed development requirements.

## Development Principles

Nolan Player prioritizes:

- Performance.
- Stability.
- Privacy.
- Maintainability.
- Simplicity.
- Consistent user experience.

Avoid unnecessary abstractions, dependencies and architectural changes.

New features should integrate with the existing architecture instead of duplicating established functionality.

## Project Architecture

Respect the existing frontend organization:

- `src/app`: application configuration and navigation.
- `src/components`: shared UI components.
- `src/core`: domain contracts and types.
- `src/features`: feature-specific logic.
- `src/infra`: technical implementations and native communication.
- `src/screens`: application screens.

Rust modules should follow the existing backend structure and native Rust naming conventions.

## Coding Standards

### TypeScript and React

- Use TypeScript with explicit and meaningful types.
- Avoid unnecessary use of `any`.
- Prefer named exports.
- Keep components focused and reusable.
- Follow existing feature boundaries.
- Avoid unnecessary global state.
- Clean up event listeners and subscriptions.
- Avoid unnecessary component renders.

### Rust

- Follow standard Rust naming conventions.
- Format code with `cargo fmt`.
- Address relevant Clippy warnings.
- Prefer explicit error handling.
- Avoid unnecessary allocations and cloning.
- Avoid blocking the application or playback event threads.
- Protect sensitive data.
- Preserve playback session isolation.

### User Interface

Nolan Player uses shadcn/ui with Base UI and the Nova preset.

- Reuse existing UI components.
- Use semantic Tailwind CSS classes.
- Respect existing design tokens.
- Preserve dark and light theme compatibility.
- Use Lucide icons.
- Provide accessible labels and tooltips for icon-only actions.
- Use confirmation dialogs for destructive operations.
- Avoid introducing inconsistent visual styles.

## Branch Naming

Use descriptive branch names.

Examples:

```text
feat/global-search
feat/playlist-management
fix/playback-freeze
perf/catalog-queries
refactor/player-session
docs/installation
```

## Commit Messages

Nolan Player follows the Conventional Commits specification.

The expected format is:

```text
type(scope): description
```

Supported commit types include:

| Type     | Purpose                           |
| -------- | --------------------------------- |
| feat     | New functionality                 |
| fix      | Bug fixes                         |
| perf     | Performance improvements          |
| refactor | Internal code restructuring       |
| docs     | Documentation changes             |
| style    | Formatting and visual adjustments |
| test     | Tests                             |
| build    | Build system changes              |
| ci       | Continuous integration changes    |
| chore    | Maintenance tasks                 |
| revert   | Reverted changes                  |

Examples:

```text
feat(player): add subtitle track selection
fix(live-tv): prevent playback freeze
perf(catalog): optimize SQLite queries
refactor(player): improve session lifecycle
docs: update installation instructions
```

Commit messages should be written in English.

Keep commits focused on a single logical change.

Breaking changes should be explicitly identified using the Conventional Commits breaking change notation.

## Testing

Before submitting a pull request, run the relevant checks.

Frontend:

```bash
bun run format:check
bun run typecheck
bun run build
```

Run `bun run format` to format frontend source and project documents with Prettier.
Generated files, native dependencies and lockfiles are excluded in `.prettierignore`.
Use `cargo fmt --all` for Rust; Prettier does not format Rust source.

Backend:

```bash
cd src-tauri

cargo fmt --check
cargo check
cargo clippy --all-targets
cargo test --lib
```

When modifying the playback engine, also test the affected behavior in the desktop application.

Do not claim that tests passed if they were not executed.

## Pull Requests

Pull requests should:

- Clearly describe the purpose of the change.
- Explain important technical decisions.
- Reference related issues when applicable.
- Include screenshots for significant UI changes.
- Include relevant test results.
- Document known limitations.
- Avoid unrelated modifications.

Large architectural changes should be discussed before implementation.

## Reporting Bugs

When reporting a bug, include:

- Nolan Player version.
- Windows version.
- Relevant hardware information.
- Steps to reproduce.
- Expected behavior.
- Actual behavior.
- Relevant sanitized logs or screenshots.

Never include IPTV credentials, private playlist URLs, authentication tokens or other sensitive information.

## Performance Reports

Performance reports should include sufficient context to reproduce the observed behavior.

Where applicable, include:

- CPU and GPU models.
- Available RAM.
- Media resolution and codec.
- Hardware acceleration status.
- Memory and CPU usage.
- Playback duration.
- Network conditions.

Avoid sharing private stream URLs.

## Security

Do not report security vulnerabilities through public GitHub Issues.

Follow the instructions in [SECURITY.md](SECURITY.md).

## License

By contributing, you agree that your contributions are provided under the applicable project license.

Third-party code must be compatible with the project's licensing requirements and properly attributed.
