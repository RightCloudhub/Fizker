---
title: Session management
description: Resume and filter saved conversations, branch or fork a session, and manage background tasks.
---

[Back to Fizker documentation](index.md)

## Resume a conversation

Open a terminal in your project directory and choose a command:

```sh
fizker --continue                   # Resume this directory's latest conversation; short form: -c
fizker --resume                     # Open the session list; short form: -r
fizker --resume "Search improvements" # Look up a custom session title
```

You can also pass a session ID to `--resume`. A single exact title match resumes immediately; otherwise, the text filters the session list. If you are already in a conversation, enter `/resume` to open the list without quitting Fizker.

## Find a session in the list

Type a title, agent ID, or source to search. If you are in the search field, press `Enter` to return to the list before using the keyboard shortcut to change the source.

| Key | Action |
| --- | --- |
| `Ctrl+F` | Cycle through sources: All → Main → Agent → ACP → MCP → SDK. |
| `Tab` | Switch between session tabs. |
| `Ctrl+A` | Toggle whether other projects are included, keeping the current source filter. |
| `Ctrl+V` / `Esc` | Preview / go back. |
| `Enter` | Resume a main conversation. Subagent and team records can only be previewed. |

The list shows only Fizker sessions saved in the current configuration directory. It does not read private histories from other tools. If a session started from your editor is missing, check that the editor and terminal use the same `FIZKER_CONFIG_DIR` and that session saving is enabled.

## Try a different approach from the current conversation

Enter one of these commands in the conversation. The name is optional.

- `/branch alternative`: Copy the current conversation and switch to the new session. You can still resume the original. Both sessions share a working directory, so file changes in one affect the other.
- `/fork alternative`: Create a separate worktree in a Git repository and start a background session without closing the current conversation. The new session gets excerpts from recent messages for reference, not the full history.

## Start a background session

In the system terminal, text passed to `--bg` is a model prompt by default. To run a local command directly, explicitly add `--exec` (or `-e`).

```sh
fizker --bg --name overview "Read README.md and summarize what the project does without editing files."
fizker --bg --name status --exec "git status --short"
```

Run only commands you trust. Prompts go to your configured model service, and command arguments and output may appear in local records. Do not include API keys or other secrets, and redact sensitive information before sharing logs.

## View logs, attach, and stop a session

Run `fizker agents` to see active sessions. Replace `ID` below with the background session ID printed at startup or shown in the list.

```sh
fizker logs ID --tail 20   # Show the 20 most recent log entries
fizker logs ID --follow    # Follow output without sending input
fizker attach ID --follow  # Attach from an interactive terminal and send input
fizker stop ID             # Request a stop; sends SIGTERM by default
```

Pressing `Ctrl+C` stops following logs or detaches you. It does not stop the background task. To end the task, verify the ID and run `stop`. Stopping a task does not remove its logs or undo file changes.
