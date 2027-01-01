---
title: CLI and scripting
description: Run Fizker without the interactive interface, parse JSON output, and configure unattended runs.
---

[Back to Fizker documentation](index.md)

Run these commands in your system terminal. First [configure your model service](configuration.md#model-service) and switch to a trusted project directory.

## Make a single request

By default, `fizker` opens an interactive session. Use `-p` (`--print`) to print the result and exit after one turn, which is useful in scripts and pipelines.

```sh
fizker -p "Use the README to list the steps for starting this project."
```

**Use `-p` only in trusted directories.** It skips the workspace trust dialog, and it does not make the session read-only. Use [permissions](configuration.md#permissions) to restrict operations instead of relying on the prompt alone.

## Choose an output format

| What you need | Flags |
| --- | --- |
| Text to read in the terminal | Default, or `--output-format text` |
| A single JSON result | `--output-format json` |
| One JSON event per line | `--output-format stream-json --verbose` |

If you have `jq`, you can extract the reply text from a successful result:

```sh
fizker -p --output-format json "Summarize what this project does." | jq -r '.result'
```

To handle events as they arrive, parse standard output one line at a time. Add `--include-partial-messages` if you also need message fragments as they are generated:

```sh
fizker -p --output-format stream-json --verbose --include-partial-messages "Explain how this program starts."
```

Scripts should check Fizker's exit status and keep standard error separate from standard output. Do not use `2>&1` to merge diagnostics into the JSON stream. In Bash or Zsh, run `set -o pipefail` before using a pipeline so a later command does not mask a Fizker failure.

## Control unattended runs

```sh
fizker -p --permission-prompts none --no-session-persistence "Describe this project's directory structure."
```

- `--permission-prompts none` denies operations that would otherwise prompt for approval. It does not block operations that are already allowed. If your task lacks a required permission, check `/permissions rules` in an interactive session first.
- `--no-session-persistence` prevents this conversation from being saved as a resumable session and works only with `-p`. It does not prevent model requests or remove files created by tools or output saved by your script.
- `--model MODEL_ID` selects the model for this invocation only. Replace `MODEL_ID` with one your service supports.

Run `fizker --help` to see the options supported by your version. If the task needs to keep running after you close the current terminal, use a [background session](sessions.md#start-a-background-session) instead.
