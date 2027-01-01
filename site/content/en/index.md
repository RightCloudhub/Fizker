---
title: Fizker documentation
description: Install Fizker, start your first coding session, and find the guides for configuration, sessions, and scripting.
---

Fizker is a coding assistant you use from your terminal. It can explain code, edit files, and run commands. No sign-in is required, and telemetry is off by default. Your model service receives your prompts and relevant context, so verify the service address before sending anything.

| I want to… | Start here |
| --- | --- |
| Connect a model, set the reply language, or add project rules | [Configuration and permissions](configuration.md) |
| Resume a conversation, try a different approach, or run a background task | [Session management](sessions.md) |
| Call Fizker from a script, parse JSON, or read streamed events | [CLI and scripting](cli.md) |

## Installation and startup

If `fizker` is already installed, run it from your project directory. Standalone binaries are published in the public [Fizker Releases](https://github.com/RightCloudhub/Fizker/releases) repository and do not require Bun.

On macOS and Linux:

```sh
curl -fsSL https://github.com/RightCloudhub/Fizker/releases/latest/download/install.sh | sh
```

On Windows (PowerShell):

```powershell
irm https://github.com/RightCloudhub/Fizker/releases/latest/download/install.ps1 | iex
```

Run `fizker --version` after installation and `fizker update` to update. For manual installation, download your platform's `.tar.gz` or `.zip` and verify its SHA-256 against the accompanying checksum file before extracting it. Set `FIZKER_RELEASE_REPO=<owner>/<repo>` to use your own release repository.

To install from source, install Bun 1.4 or later, then run these commands from the root of the Fizker repository:

```sh
bun install
bun run build
./dist/cli.js --version
```

The current version should print `0.1.6 (Fizker)`. If `fizker --version` and `./dist/cli.js --version` differ, run `command -v fizker` to check which file your shell is using.

On macOS or Linux, you can link the CLI into your personal executable directory. These commands will not overwrite an existing `fizker` at the link location:

```sh
mkdir -p "$HOME/.local/bin"
ln -s "$PWD/dist/cli.js" "$HOME/.local/bin/fizker"
export PATH="$HOME/.local/bin:$PATH"
fizker --help
```

The `export` applies only to the current shell. If a new terminal cannot find `fizker`, add that line to your shell startup file. The link points into the repository, so keep both the repository and Bun installed. After updating the source, run `bun run build` again from the repository root.

## Your first conversation

1. [Configure your model service](configuration.md#model-service), then open a terminal in the project you want to work on.
2. Run `fizker`. Confirm that you trust the current directory before allowing Fizker to load project configuration.
3. Describe the task in the input box. For example: `Read the README and tell me how to start this project. Do not edit any files yet.`
4. If you want changes, state the goal and scope. When prompted for permission, check the paths and commands first. If you are unsure, deny the request and ask for an explanation.
5. Enter `/diff` to review changes and `/exit` to quit. Next time, run `fizker --continue` from the same directory to pick up the conversation.

## Common commands

Enter these slash commands in the **Fizker conversation**, not in your system shell.

| Command | What it does |
| --- | --- |
| `/help`, `/status` | Show available commands or the current session status. |
| `/model`, `/effort` | Select a model or adjust reasoning effort if the model supports it. |
| `/plan` | Discuss an approach before making changes, or view the current plan. |
| `/permissions` | View and adjust permissions for the current session. |
| `/context`, `/compact` | Check context usage or summarize a long conversation. You can give summarization instructions, such as `/compact Keep the reproduction steps and unresolved issues`. |
| `/clear` | Clear the conversation context and start a new topic. This does not undo file changes. |
| `/memory`, `/skills` | Edit instruction files or view available skills. |
| `/mcp` | Manage configured MCP servers. If connections drop, use `/mcp reconnect all`. |
| `/theme`, `/tui fullscreen`, `/tui inline` | Change the theme or switch between fullscreen and inline display. |
| `/doctor` | Check the installation and configuration. For startup or connection problems, check the paths and settings it reports. |

If the terminal display is garbled, switch back to `/tui inline`. If model requests fail, check the [service address, API key, and model ID](configuration.md#model-service). Do not paste your API key into the conversation.
