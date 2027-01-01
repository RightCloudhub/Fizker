# Changelog

All notable changes to Fizker CLI are documented in this file.

## [0.2.0] - 2027-01-01

### Public releases and documentation
- Publish native binaries for Linux x64/arm64, macOS x64/arm64 and Windows x64 to [RightCloudhub/Fizker Releases](https://github.com/RightCloudhub/Fizker/releases), with SHA-256 checksums, an update manifest and installation scripts.
- Native installs and automatic updates use the public release repository; CLI source and binary builds remain in the source repository.
- Host the bilingual website and usage guides at [rightcloudhub.github.io/Fizker](https://rightcloudhub.github.io/Fizker/), maintained independently in the public repository.

### Model switching
- Keep recently used model IDs separately for each endpoint, including Vertex model history.
- Cancel pending model switches when the selection changes or the dialog closes.

### Initial messages
- Process a second queued initial message after a fast model turn without waiting for a timer or another loading-state change.

### Model endpoints
- Fixed direct model requests ignoring `FIZKER_BASE_URL`. Setting it alone now works, while `ANTHROPIC_BASE_URL` remains supported and managed endpoint settings retain priority.

### Web search
- Choose Tavily, Exa, or a custom HTTP API in `/config` → `Web Search` to search with models that lack native search. Native search remains the default. Saved changes take effect on the next turn.
- Custom providers support GET and POST requests, configurable field mappings, and domain filters. See the [configuration guide](docs/configuration.md#联网搜索-websearch) for examples.
- Search keys come from the environment. Set `FIZKER_SUBPROCESS_ENV_SCRUB=1` to strip them from child process environments. Search failures never fall back to another provider.
- Shared and local project settings cannot change the user settings location, override search environment variables, or set external sandbox proxy ports. Managed policy retains precedence even when `--setting-sources` and `--settings` are used together.
- Fixed tool availability after `/model` changes and `--model` overrides in print mode. Explicit `--tools` lists still apply when WebSearch becomes available mid-session.

### Sessions and terminal UI
- Cached parsed history to speed up repeated session lookups. The resume picker lets you preview subagent and team transcripts while keeping resume limited to main conversations.
- Added source previews to workspace diffs, improved horizontal scrolling and Vim selections, and enabled plugins to load mods for the current session.
- Added voice input that records speech locally and sends it to a configured transcription endpoint.

### Permissions, SDK, and upgrades
- Fizker rechecks tool presets and revokes permission bypass when it is disabled. Local IDE edits now go through tool permission checks.
- Added validation for streaming SDK control requests and generated SDK types from the protocol schemas.
- Development builds, packaged builds, and background sessions now use the version from `package.json`. Fizker recognizes older version numbers in saved update preferences and skips release notes you have already seen.

### Follow-up fixes — Runtime integration
- Use `fizker agents` to find a background session and `fizker attach <id> --follow` to continue it from a terminal. `/fork` starts a background session in a separate Git worktree; `/branch` copies the conversation only.
- Routed Workflow and CodeMode tool calls through the same input validation, permissions, and hooks as interactive tools.
- Connected MCP tasks, events, server skills, and file transfers to the CLI client.

###  Offline notes, themes, and model switching
- `/release-notes` and `/changelog` read local release notes without a network request.
- Added custom JSON themes and automatic light/dark selection on terminals that report their background color via OSC 11.
- When a conversation is too large for a smaller model context window, Fizker summarizes it before switching. If summarization fails, the current model stays active.

## [0.1.6] - 2026-12-24

Fizker `0.1.0` → `0.1.6` runs locally without an account login. Telemetry is off by default. Existing update preferences and release notes history are recognized under the new version numbers.

### Foundation & Security Baseline
- Enforced `cleanupPeriodDays >= 1` in settings schema and validation tips.
- Added immutable `projectSettingsGuard` blocking repository-level privilege escalation, prototype pollution (`__proto__`/`constructor`/`prototype`), `PATH`/`TMPDIR`/`OTEL_*` overrides, and sandbox weakening.
- Stripped `OTEL_*` environment variables across Bash, Hook, `execFile`, MCP, and LSP subprocesses.
- Added idempotent `0.1.0` → `0.1.6` migration runner and `scripts/bench.ts` performance baseline.

### Models, Reasoning, Compaction & Prompt Cache
- Registered 5.x & Fable model configs (`opus-5-5`/`5-6`, `sonnet-5-5`/`5-6`, `haiku-5-5`, `fable-5-2`), local pricing, and native 1M default context windows (with `FIZKER_MODEL_CONTEXT_WINDOW` override).
- Added `xhigh` effort level, per-model `effortByModel` persistence, `--session`/`-s`, single-turn `ultrathink` elevation, and cache-safe effort switching.
- Added 5-minute idle stream watchdog, 3-model ordered fallback chain, Sonnet 5.6 thinking guard, and custom `BASE_URL` + `AUTH_TOKEN` `x-api-key` omission.
- Added `SYSTEM_PROMPT_DYNAMIC_BOUNDARY` splitter, `promptCacheTtl` / `subagentPromptCacheTtl` (`5m`/`1h`), TTL-aware cache break diagnostics, ~400K 1M auto-compact threshold, fast compaction summary, 54-minute Idle Compaction scheduler, `AGENTS.md` auto-discovery, `FIZKER_CONFIG_DIR` isolation, and `MEMORY.md` 200-line / 25 KB limits.

### Local Security, Parameter Permissions, Sandbox & Local Auto Mode
- Added unconditional cross-platform catastrophic `rm`/`rmdir`/`Remove-Item` deletion guard, invisible Unicode sanitizer/detector, and local Git email leak guard.
- Added parameter-level permission rules `Tool(param:value)`, wildcard deny precedence, symlink-safe working-directory boundary enforcement, `denyInsteadOfPrompting`, `acceptEdits` `mv` prompting, and `xargs` non-inheritance.
- Hardened local sandbox: default `autoAllowBashIfSandboxed=false`, default blocking of `~/.ssh`/`~/.aws`/credential dirs, fixed trusted Linux paths for `bwrap`/`socat`, CSPRNG credential masking with header/domain bindings, and fail-fast network blocking with `Ctrl+X O/Y/D` approval.
- Promoted local Auto Mode to first-class mode with 2-tier local L1/L2 safety classifier, `Ctrl+X Y/O/D` chord state machine, `/auto-mode-setup`, and `fizker auto-mode reset`.

### Hooks, CLI/Headless & Core Built-in Tools
- Registered all 8 target hook events, shell-free `args[]` execution with `SIGKILL` escalation, `type: "mcp_tool"` hooks, `onFailure: "block"`, `PreToolUse` `"defer"`, fail-closed Zod `updatedInput` validation, and `if: dir/**` cwd anchoring.
- Enforced single-value comma-separated `--allowedTools`/`--tools`, added `--safe-mode`, `--restricted`, `--permission-prompts none`, `--bare`, `--forward-subagent-text`, `--system-prompt-snapshot off`, strict `fizker purge`, headless stream continuation + `earlier_results` + `keep_alive` cleanup, skill-build failure exit code `1`, and atomic config backup/restore.
- Removed `TeamCreate`, `TeamDelete`, and `TaskOutput`; gated Todo/Task tools on 5.x/Fable models; added `Read` `allow_large`, relaxed `Write`/`Edit`, `Bash` sibling abort isolation / workspace diff capture / Linux memory cgroup, GitLab `glab` helpers, and new built-in tools `Monitor`, `EndConversation`, `PushNotification`, and `Artifact`.

### Multi-Agent Orchestration, Local MCP v2, Plugins/Skills & Mods
- Upgraded Subagents (32/64 memory-aware concurrency pool, default background & `fork`, 3-level nesting cap, low-cost `haiku-5-5` summaries), local cross-session IPC registry + `ListAgentsTool`, persistent background sessions (`--bg`, `attach`/`logs`/`stop`/`respawn`/`rm`, `Ctrl+T` pin, `/fork` worktree), and `fizker agents` view.
- Added Worker-isolated Dynamic Workflows engine (`meta` literal parser, positional resume cache, single-agent stop, same-prefix stagger, 429 auto-pause/resume), local `/code-review` & `/eval-builder` (`git >= 2.31`), and opt-in Worker-isolated `CodeModeTool`.
- Added local MCP v2 (`2026-07-28`, v1/XAA removal, >50K offload / 500K cap, `--web`, URL elicitation validation, param-level permissions, `McpTaskManager`, GA `server:skill`, `McpEventSubscriptionManager`, `O_NOFOLLOW` connector file transfer), local plugin toolchain (`init`/`configure`/`details`/`prune`/`tag`/`eval`, bomb-safe archives, verified hot-reload), nested skills discovery, `/dataviz`, and error-isolated `ModRuntime` + toggleable Built-in plugins.

### Fullscreen TUI/UX & Slash Commands Consolidation
- Added DEC 2026 synchronized fullscreen renderer, virtualized compaction-preserving scrollback (50K+ lines), horizontal scroll, word selection, `U+XXXX` highlighting, Kitty/iTerm2 image thumbnails, multi-repo `/diff` sidebar + Click-to-view, OSC 7501, Reduce Motion, and `--ax-screen-reader`.
- Added Send Now (`Ctrl+Enter`/`Ctrl+X Ctrl+S`), `Ctrl+C`→`↑` draft+image restore, active-draft prompt deferral, Bash/Readline editing + kill-ring, race-safe session lock, Vim Visual (`v`/`V`) + `%` + timed insert remaps + `/` search, OSC 11 `Auto` & `O_NOFOLLOW` custom JSON themes, and 10-minute streaming voice buffer.
- Added `/goal`, `/cd`, `/recap`, `/subtask`, `/tui`, `/focus`, `/scroll-speed`, `/skill-doctor`, local `/changelog`, `/config key=value`, `/mcp reconnect all`, unified local `/usage` (merging `/cost` + `/stats`), streaming-safe mid-turn commands, `respondToBashCommands` default-true switch, and removed `/tag`, `/vim`, and `/ultraplan`.

### Performance, AOT Build, Local OTel, `/doctor` & Local IDE Protocol
- Added SHA-256-verified deduplicated incremental transcript compaction + lazy reverse tail reader, 300+ MCP tool pool inverted index, 16–33ms TUI frame coalescer, Windows direct `git.exe` / batched `rg` fast paths, POSIX `>= 540 KB` stack check, and `scripts/build-native.ts` AOT + `.tar.zst` builder.
- Added strict zero-telemetry-default opt-in local OTel GenAI exporter (6 default-off privacy gates, W3C `traceparent` + `x-fizker-agent-id`, IPv6 & backoff retry) and `/doctor` (`/checkup`) 6-category checkup + `f` auto-fix prompt + `/doctor prompt-audit`.
- Added loopback-only local IDE integration protocol (`127.0.0.1`/Unix socket, `0600` CSPRNG handshake token, DNS-rebinding & strict `Origin` defense, Agent Map, race-safe per-hunk Accept/Reject, Continue After Reload, and editor-aware tools) and full Part 10 release gate suite.

## [0.1.0] - 2026-12-23
- Added local settings in `~/.fizker/` and disabled telemetry by default.
