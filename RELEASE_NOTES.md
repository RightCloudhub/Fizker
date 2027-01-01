# Fizker 0.2.0

- Standalone native binaries for Linux x64/arm64, macOS x64/arm64 and Windows x64. Bun is not required for native installation.
- Public GitHub Releases include installation scripts, SHA-256 checksums and an update manifest. Use `fizker update` to update a native installation.
- Model history is stored separately for each endpoint. Pending model switches are cancelled when the selection changes or the dialog closes.
- Added configurable Tavily, Exa and custom HTTP web-search providers, plus local voice input with a configured transcription endpoint.
- Improved background sessions, permissions, SDK control validation and processing of queued initial messages.
- No account sign-in is required; telemetry is off by default. Custom API keys and base URLs remain supported.

Website: https://rightcloudhub.github.io/Fizker/

Full changelog: https://github.com/RightCloudhub/Fizker/blob/main/CHANGELOG.md#020---2027-01-01

## Installation

macOS / Linux:

```sh
curl -fsSL https://github.com/RightCloudhub/Fizker/releases/latest/download/install.sh | sh
```

Windows PowerShell:

```powershell
irm https://github.com/RightCloudhub/Fizker/releases/latest/download/install.ps1 | iex
```

Verify manually downloaded archives against `SHA256SUMS.txt` or the accompanying `.sha256` file before extracting them.
