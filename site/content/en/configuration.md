---
title: Configuration and permissions
description: Connect a model service, isolate your settings, choose a WebSearch provider, and manage what Fizker can do.
---

[Documentation home](index.md) · [Fizker repository](../../../README.md)

## Model service

Provide `FIZKER_API_KEY` from a secret manager or in the environment of the terminal that launches Fizker. An existing `ANTHROPIC_API_KEY` also works. Never put real keys in project files, prompts, or command logs you might share.

**To use a custom model service, set `FIZKER_BASE_URL`.** For direct model requests, within the same configuration source, Fizker prefers `FIZKER_BASE_URL` and falls back to `ANTHROPIC_BASE_URL` only if the first is unset or blank. If both are unset or blank, it uses the SDK default address. Addresses set by administrator policy or pinned by a desktop host keep their existing precedence.

For example, if a service compatible with the Messages API is already running locally on port 8080:

```sh
export FIZKER_BASE_URL="http://127.0.0.1:8080"
fizker
```

For a remote service, use a trusted HTTPS base URL without appending `/v1/messages`. Before switching services, check that the key belongs to the destination service. `export` also affects other programs launched from that shell, so use a separate terminal if you want to limit its scope.

- Enter `/model` in a session to choose a model, or start Fizker with `fizker --model MODEL_ID`, replacing `MODEL_ID` with a name your service supports.
- Use `FIZKER_MODEL` to set your default model. `FIZKER_EFFORT_LEVEL` adjusts reasoning effort, and `FIZKER_MAX_OUTPUT_TOKENS` caps output per reply.
- If you get a `401`, check that the service address and key match. If the model is unavailable, verify its ID with the service.

## Settings files

Enter `/config` to open the settings panel. The repository's [settings.example.json](../../../settings.example.json) is an example of user settings and does not load automatically. Merge the fields you need into `~/.fizker/settings.json` without overwriting your existing settings.

The example assumes a model service at `127.0.0.1:8080`. Replace `env.FIZKER_BASE_URL` and `model` before using it, or remove both fields to keep your current configuration. Search defaults to `native`; Fizker uses the example `/search` endpoint only if you choose `custom`. Provide API keys through the terminal environment or a secret manager.

Choose the file that matches the scope of the setting:

| Location | Scope |
| --- | --- |
| `~/.fizker/settings.json` | Personal preferences across projects. |
| `.fizker/settings.json` | Shared project settings that can be committed with the project. |
| `.fizker/settings.local.json` | Project settings for this machine only. Do not commit this file. |

For example, to get replies in Chinese, use inline display, and reduce animations, merge these fields into your user settings, leaving the other fields intact:

```json
{
  "language": "Chinese",
  "tui": "inline",
  "reduceMotion": true
}
```

Restart Fizker after saving. If settings fail to load, check the JSON syntax and field types. `cleanupPeriodDays`, the number of days to retain sessions, must be a positive integer and defaults to 30.

To keep separate settings and session histories for different uses, set the user configuration directory at launch:

```sh
FIZKER_CONFIG_DIR="$HOME/.fizker-work" fizker
```

Use the same directory when resuming those sessions. This setting does not change the current project path or sandbox file access.

## WebSearch

Fizker defaults to the model provider's built-in (`native`) search. If your model endpoint has no built-in search but supports tool calls, Fizker can query **Tavily**, **Exa**, or your own HTTP search service directly. You do not need to change the model's base URL or API key.

Provide the search key through a secret manager or the terminal environment before starting Fizker. Open `/config`, search for `Web Search`, and press Space to open it. Use ↑/↓ to select an option and ←/→ or Space to change it. Press Enter to apply the draft, then Enter again to save. Press Esc to cancel. Changes take effect on the next turn. Switching back to `native` does not delete your custom settings.

| Service | Minimal example in `~/.fizker/settings.json` | Environment variables, in order of precedence |
| --- | --- | --- |
| Built-in | `{"webSearch":{"provider":"native"}}` | No separate search key required |
| Tavily | `{"webSearch":{"provider":"tavily"}}` | `FIZKER_TAVILY_API_KEY`, `TAVILY_API_KEY` |
| Exa | `{"webSearch":{"provider":"exa"}}` | `FIZKER_EXA_API_KEY`, `EXA_API_KEY` |
| Custom | `{"webSearch":{"provider":"custom","custom":{"endpoint":"http://127.0.0.1:8080/search"}}}` | `FIZKER_WEB_SEARCH_API_KEY` when authentication is enabled |

Use `FIZKER_WEB_SEARCH_PROVIDER=exa fizker` to override your choice for one launch. `FIZKER_WEB_SEARCH_ENDPOINT` overrides only the custom service's address. Environment overrides take precedence; setting only an endpoint or key does not switch the provider. Unset the relevant environment overrides when restoring the defaults.

### Search settings and sandbox isolation

- Neither `.fizker/settings.json` nor `.fizker/settings.local.json` can choose the search provider, override search environment variables, or change the user configuration directory. Set `FIZKER_CONFIG_DIR` in the launching terminal, not in a project settings file.
- Fizker reads `sandbox.network.httpProxyPort` and `sandbox.network.socksProxyPort` only from user settings, explicit CLI or SDK settings, or administrator-managed settings. If you previously configured an external proxy in project settings, move the ports to user settings. Project domain allow and deny rules still apply.
- `--setting-sources` selects which settings sources are enabled; it does not change their precedence. Administrator-managed settings still take precedence over a file explicitly loaded with `--settings`, even if that file is in the project directory.

### Custom HTTP interface

By default, Fizker sends a POST request with JSON such as `{"query":"search terms","limit":5}` and expects a response such as `{"results":[{"title":"Title","url":"https://example.org/article","snippet":"Summary"}]}`. `snippet` is optional. With GET, Fizker sends the fields as URL query parameters, which may appear in server access logs. Use HTTPS for remote endpoints; HTTP is allowed only for loopback addresses. Provide the full request URL, including its path, with no credentials, query string, or fragment. Fizker does not follow redirects.

For example, if your gateway accepts `q` and `count` and returns a `data.items` array whose entries contain `title`, `link`, and `summary`, merge the following into your **user** settings:

```json
{
  "webSearch": {
    "provider": "custom",
    "maxResults": 5,
    "timeoutMs": 15000,
    "custom": {
      "endpoint": "https://search.example.com/search",
      "method": "POST",
      "auth": "bearer",
      "queryField": "q",
      "limitField": "count",
      "resultsPath": "data.items",
      "titleField": "title",
      "urlField": "link",
      "snippetField": "summary"
    }
  }
}
```

- `auth` supports `none` (the default), `bearer` (the `Authorization` header), and `x-api-key`. Supply the key only through the environment, not in the URL or settings file. Before changing the endpoint, check that the destination is trusted and the key is meant for it.
- Set advanced field mappings in the settings file. Response fields can use dot-separated paths. For external search, `maxResults` ranges from 1 to 20 and `timeoutMs` from 1,000 to 60,000 milliseconds. For a custom endpoint, Fizker filters by domain and removes duplicates only within the page returned, so you may get fewer results than requested or none at all. If the service returns more candidates by default, set `limitField` to `""` to omit the count from the request and cap the final results locally.
- `/permissions` still controls search access. When a search is allowed, the external service receives the search terms and required parameters, not the whole conversation. Titles, links, and snippets go back to the main model. Search terms can still contain sensitive information, and the search service may bill separately.
- Fizker does not switch providers automatically if a search fails. For a missing key or `401`, check the selected provider's environment variables. For `429`, check its quota. For response format errors, check the field mappings. If the sandbox restricts network access, check whether it allows the search endpoint.

## Project instructions

Put conventions Fizker should follow each time in `FIZKER.md` at the project root. For example:

```md
## Project conventions

- Explain changes in Chinese.
- Before editing, say which files will be affected.
- Do not edit generated files directly.
```

Fizker also reads the project's `AGENTS.md`, `.fizker/FIZKER.md`, and `.fizker/rules/*.md`. Put private instructions for one project in `FIZKER.local.md` and personal instructions for all projects in `~/.fizker/FIZKER.md`. Use `/memory` to view or edit instructions. Instructions express preferences and do not replace permission rules.

## Permissions

Enter `/permissions` in the conversation to choose permissions for the current session:

| Option | When to use it |
| --- | --- |
| **Default** | Use the normal approval flow for operations that require confirmation. Choose this if you are unsure. |
| **Workspace edits** | Automatically allow routine file edits and some file commands. Other operations may still prompt for approval. |
| **Full access** | Skip most confirmations, including for potentially destructive commands. Use only in a trusted environment when you understand the consequences. |

Enabling **Full access** requires a second confirmation. Press `Esc` or choose **Go back** to keep the current setting. To turn it off, reopen `/permissions` and select **Default**. Safe mode, restricted sessions, or administrator policy may prevent enabling Full access.

These options do not change sandbox or network settings. Use `/permissions rules` to see why an operation was denied, manage allow, ask, and deny rules, or adjust working directories.
