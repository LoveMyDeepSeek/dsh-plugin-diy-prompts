# Custom Prompts

Set additional prompts for DeepSeek Harness from the Web UI, at global, working-directory, and per-session scopes.

## Installation

In DSH, open **Plugins** → **Add plugin** and select this `.tgz` package. Enable it and refresh the page.

All runtime dependencies are bundled; no network access is required to install.

## Usage

Open **Settings → Prompts**:

- **Global prompt**: fallback applied when no more specific prompt matches. Empty by default.
- **Directory prompts**: absolute directory paths. The longest matching path wins; child directories inherit their parent's prompt.
- **Session prompts**: keyed by session ID; highest priority.

By default only the most specific match is applied (session > directory > global). Enable **Combine all matching prompts** to inject the global, matching directory, and matching session prompts together (in that order, separated by blank lines).

Changes take effect on subsequent steps without restarting; they do not rewrite past requests.

## Compatibility

Pure JavaScript, no native modules or platform restrictions. Works on any DSH version with the Web UI, including arm64 Linux. Directory path matching is case-insensitive.

## Implementation

- `index.js`: Host half; registers a `systemPrompt.section` and a scoped shadow section selected by session/cwd on `agent/created`.
- `client.js`: Web UI; registers into `settings.section` and reads/writes config through `ctx.configForms`.
- `vendor/`: bundled Schemastery and Cosmokit runtimes (MIT license).

## License

MIT
