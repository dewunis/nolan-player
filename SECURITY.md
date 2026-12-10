# Security Policy

## Supported Versions

Nolan Player is currently in early development.

Security fixes are primarily applied to the latest publicly available version.

| Version               | Security Support                 |
| --------------------- | -------------------------------- |
| Latest public release | Supported on a best-effort basis |
| Older releases        | Not actively supported           |

Users are encouraged to install the latest available release.

## Reporting a Vulnerability

Please report security vulnerabilities privately through GitHub's private vulnerability reporting feature.

Navigate to the repository's Security tab and select Report a vulnerability.

Do not disclose sensitive security issues through public GitHub Issues, pull requests or discussions.

If private vulnerability reporting is unavailable, open a public issue requesting a private reporting channel without disclosing technical vulnerability details.

## What to Include

A security report should contain:

- A clear description of the vulnerability.
- Affected Nolan Player versions.
- Relevant operating system information.
- Steps to reproduce the issue.
- Potential security impact.
- Relevant sanitized logs or screenshots.
- Suggested mitigation, if available.

Please remove all sensitive information from reports.

Never include:

- IPTV usernames or passwords.
- Private streaming URLs.
- Authentication tokens.
- Encryption keys.
- Personal user information.
- Database files containing private data.

## Scope

Security reports may include vulnerabilities related to:

- Credential storage.
- Local data handling.
- Native playback integration.
- Tauri IPC commands.
- Application permissions.
- Network requests.
- Malicious or malformed media input.
- Application installation.
- Third-party dependencies.

Issues affecting an external IPTV provider should be reported to the relevant provider.

## Responsible Disclosure

Please allow the maintainers a reasonable opportunity to investigate and address a reported vulnerability before publicly disclosing its technical details.

Nolan Player is currently maintained on a best-effort basis. Fixed response or remediation deadlines are not guaranteed.

Security researchers are expected to avoid accessing, modifying or disclosing other users' data during their investigations.

## User Recommendations

- Download Nolan Player from official project releases.
- Keep the application and operating system updated.
- Use authorized and trusted IPTV providers.
- Avoid sharing private playlist credentials.
- Verify installer checksums when available.
- Prefer HTTPS connections when supported by the provider.

Thank you for helping improve the security of Nolan Player.
