# 配置与权限

返回 [Fizker 项目首页](../README.md)

## 模型服务

在启动 Fizker 的终端中，通过密钥管理器或环境变量提供 `FIZKER_API_KEY`。已有 `ANTHROPIC_API_KEY` 也可以使用。不要把真实密钥写入项目文件、提示词或可分享的命令记录。

**自定义模型服务只需设置 `FIZKER_BASE_URL`。** 直连模型时，同一配置来源内优先使用 `FIZKER_BASE_URL`，未设置或为空白时才读取 `ANTHROPIC_BASE_URL`。两者均未设置或为空白时使用 SDK 默认地址。管理员策略和桌面宿主固定的地址仍按原有优先级生效。

例如，假设兼容 Messages API 的服务已在本机 8080 端口启动：

```sh
export FIZKER_BASE_URL="http://127.0.0.1:8080"
fizker
```

使用远程服务时，换成可信的 HTTPS 基础地址，不要追加 `/v1/messages`。切换服务前确认密钥属于目标服务。上述 `export` 会影响从这个终端启动的其他程序；如果不想影响其他程序，可在单独的终端中操作。

- 在会话里输入 `/model` 打开模型选择器；也可直接输入 `/model 模型ID` 切换模型。成功使用的模型会按当前 Provider 和服务地址保存在本机模型历史中，可通过 `/model list` 查看、通过 `/model remove 模型ID` 移除，并会出现在 `/model` 选择器中。模型历史不包含 API Key。
- 直接输入和选择历史模型会使用相同的白名单与可用性检查；未知模型的最小验证请求可能产生少量 API 费用。验证失败或在验证期间按 Esc 取消时，保持当前模型、历史和推理强度设置不变；重复确认不会重复切换。OpenAI 兼容服务的等价地址写法共享历史；Vertex 历史和验证缓存按 API 实际目标项目隔离，包括从服务账号或默认应用凭据解析的项目；显式 `FIZKER_VERTEX_PROJECT_ID` 优先。无法解析目标项目时，不共享历史或复用验证缓存。
- 启动时也可用 `fizker --model 模型ID`。若要设置默认模型，使用 `FIZKER_MODEL`。`FIZKER_EFFORT_LEVEL` 调整推理强度，`FIZKER_MAX_OUTPUT_TOKENS` 设置单次回复的输出上限。
- 如果返回 `401`，先检查服务地址与密钥是否匹配。若提示模型不可用，核对服务端提供的模型 ID。

### OpenAI 兼容协议（OpenAI / Ollama / LM Studio / vLLM）

Fizker 内置原生 OpenAI Chat Completions (`/v1/chat/completions`) 协议适配器，无需外部转换代理即可直连 OpenAI、Ollama、LM Studio、vLLM 或其他兼容网关。

#### 内置预设

| 预设 | 默认地址 | 密钥要求 | 快速启动示例 |
| --- | --- | --- | --- |
| `openai` | `https://api.openai.com/v1` | 需要（`FIZKER_OPENAI_API_KEY`、`OPENAI_API_KEY` 或 `FIZKER_API_KEY`） | `FIZKER_OPENAI_PRESET=openai FIZKER_MODEL=gpt-4.1 fizker` |
| `ollama` | `http://127.0.0.1:11434/v1` | 本机可选 | `FIZKER_OPENAI_PRESET=ollama FIZKER_MODEL=qwen2.5-coder fizker` |
| `lmstudio` | `http://127.0.0.1:1234/v1` | 本机可选 | `FIZKER_OPENAI_PRESET=lmstudio FIZKER_MODEL=local-model fizker` |

#### 自定义 OpenAI 兼容网关（如 vLLM）

通过环境变量显式开启 `openaiCompatible` 模式并指定基础地址与模型 ID：

```sh
export FIZKER_API_PROVIDER="openaiCompatible" # 或 FIZKER_USE_OPENAI_COMPATIBLE=1
export FIZKER_BASE_URL="http://127.0.0.1:8000/v1" # 远程服务须使用 HTTPS
export FIZKER_MODEL="Qwen/Qwen2.5-Coder-32B-Instruct"
export FIZKER_OPENAI_API_KEY="your-token" # 仅通过终端环境或密钥管理器提供
fizker
```

#### 在 `~/.fizker/settings.json` 中配置

将以下字段合并到个人设置 `~/.fizker/settings.json`（切勿将真实密钥写入设置文件；密钥只通过环境变量提供）：

```json
{
  "apiProvider": "openaiCompatible",
  "model": "qwen2.5-coder",
  "openaiCompatible": {
    "preset": "ollama"
  }
}
```

使用远程 OpenAI 或第三方网关时，可指定自定义 `baseUrl` 和存放密钥的环境变量名 `apiKeyEnvVar`：

```json
{
  "apiProvider": "openaiCompatible",
  "model": "gpt-4.1",
  "openaiCompatible": {
    "baseUrl": "https://api.openai.com/v1",
    "apiKeyEnvVar": "OPENAI_API_KEY"
  }
}
```

#### 支持的环境变量与安全约束

- `FIZKER_API_PROVIDER`（或 `FIZKER_PROVIDER`）：设为 `openaiCompatible`（也接受 `openai`、`ollama`、`lmstudio` 作为快捷值）。
- `FIZKER_USE_OPENAI_COMPATIBLE=1`：显式启用 OpenAI 兼容适配器。
- `FIZKER_OPENAI_PRESET`：选择内置预设 `openai`、`ollama` 或 `lmstudio`。
- `FIZKER_OPENAI_BASE_URL` / `FIZKER_BASE_URL`：覆盖端点基础地址（优先级：`FIZKER_OPENAI_BASE_URL` > `FIZKER_BASE_URL` > 设置文件中的 `openaiCompatible.baseUrl` > 预设地址）。
- `FIZKER_OPENAI_API_KEY` / `OPENAI_API_KEY` / `FIZKER_AUTH_TOKEN` / `FIZKER_API_KEY`：按顺序解析 Bearer 密钥；不会向 OpenAI 兼容端点发送 `x-api-key` 或 `anthropic-beta` 请求头（除非你在 `FIZKER_CUSTOM_HEADERS` 中显式配置）。
- 远程地址必须使用 `https://`，仅本机回环地址（`127.0.0.1`、`localhost`、`::1`）允许使用 `http://`，且禁止在 URL 中嵌入用户名或密码。
- 在 `openaiCompatible` 模式下，Fizker 自动跳过 Anthropic 专用 Beta 头、配额探测与 `/v1/messages/count_tokens` 请求，改用本地估算，避免非 Anthropic 服务报错。
- 出于仓库隔离安全考虑，`.fizker/settings.json` 不能覆盖 `apiProvider` 或 `openaiCompatible` 配置。

## 设置文件

输入 `/config` 可打开配置面板。仓库根目录的 [settings.example.json](../settings.example.json) 是用户设置示例，不会自动加载。把需要的字段合并到 `~/.fizker/settings.json`，不要覆盖已有设置。

示例假设模型服务运行在 `127.0.0.1:8080`。使用前请替换 `env.FIZKER_BASE_URL` 和 `model`，或删除这两个字段以沿用当前配置。搜索默认使用 `native`，只有选择 `custom` 时才会使用示例中的 `/search` 地址。密钥通过终端环境或密钥管理器提供。

直接编辑文件时，请根据设置的使用范围选择位置：

| 位置 | 适用范围 |
| --- | --- |
| `~/.fizker/settings.json` | 个人偏好，适用于所有项目。 |
| `.fizker/settings.json` | 项目共享设置，可随项目一起提交。 |
| `.fizker/settings.local.json` | 仅在本机使用的项目设置，不应提交。 |

例如，想要中文回复、行内显示并减少动画，可把以下字段合并到个人设置中，保留已有的其他字段：

```json
{
  "language": "Chinese",
  "tui": "inline",
  "reduceMotion": true
}
```

保存后重新启动 Fizker。若设置无法加载，检查 JSON 语法和字段类型。会话保留天数 `cleanupPeriodDays` 必须是正整数，默认值为 30。

想为不同用途保留独立的设置和会话记录，可在启动时指定用户配置目录：

```sh
FIZKER_CONFIG_DIR="$HOME/.fizker-work" fizker
```

下次恢复这些会话时，请使用相同的目录。此设置不会改变当前项目的路径，也不是文件访问沙箱。

## 联网搜索 WebSearch

默认使用模型自带的 `native` 搜索。模型端点没有联网能力时，只要模型支持工具调用，就可以让 Fizker 直接请求 **Tavily**、**Exa** 或自己的 HTTP 搜索服务。无需修改模型的 Base URL 或 API Key。

在启动 Fizker 前，通过密钥管理器或终端环境提供相应密钥。打开 `/config`，搜索 `Web Search`，按空格进入；用 ↑/↓ 选择选项，←/→ 或空格修改，Enter 应用草稿，再按 Enter 保存。Esc 取消。下轮对话生效。切回 `native` 不会删除自定义字段。

| 服务 | `~/.fizker/settings.json` 中的最小示例 | 环境变量（按优先级） |
| --- | --- | --- |
| 模型自带 | `{"webSearch":{"provider":"native"}}` | 不需要搜索密钥 |
| Tavily | `{"webSearch":{"provider":"tavily"}}` | `FIZKER_TAVILY_API_KEY`、`TAVILY_API_KEY` |
| Exa | `{"webSearch":{"provider":"exa"}}` | `FIZKER_EXA_API_KEY`、`EXA_API_KEY` |
| 自定义 | `{"webSearch":{"provider":"custom","custom":{"endpoint":"http://127.0.0.1:8080/search"}}}` | 启用认证时使用 `FIZKER_WEB_SEARCH_API_KEY` |

可用 `FIZKER_WEB_SEARCH_PROVIDER=exa fizker` 临时覆盖用户选择；`FIZKER_WEB_SEARCH_ENDPOINT` 只覆盖自定义服务的地址。环境变量优先，单独提供端点或密钥不会切换服务。恢复默认时，请同时取消相应环境变量覆盖。

### 搜索配置与沙箱隔离

- `.fizker/settings.json` 和 `.fizker/settings.local.json` 不能选择搜索服务、覆盖搜索环境变量，或更改用户设置目录。请从启动终端设置 `FIZKER_CONFIG_DIR`，不要写在项目配置里。
- `sandbox.network.httpProxyPort` 和 `sandbox.network.socksProxyPort` 只从用户设置、显式 CLI/SDK 设置或管理员受管设置读取。如果原来在项目设置里指定了外部代理，请将端口移到用户设置；项目的域名允许和拒绝规则仍然有效。
- `--setting-sources` 只选择启用哪些设置来源，不改变优先级。即使 `--settings` 显式加载了项目目录里的文件，管理员受管设置仍优先于它。

### 自定义 HTTP 接口

默认以 POST 发送 JSON `{"query":"搜索词","limit":5}`，期望返回 `{"results":[{"title":"标题","url":"https://example.org/article","snippet":"摘要"}]}`。`snippet` 可省略。切换到 GET 后，字段会作为 URL 查询参数发送，可能出现在服务端的访问日志中。远程地址须使用 HTTPS，只有本机回环地址可使用 HTTP。填写完整请求路径，不要包含密钥、查询参数或片段；不跟随重定向。

例如，若网关接收 `q` 和 `count`，返回 `data.items` 数组，每项包含 `title`、`link` 和 `summary`，将下面的字段合并到**用户**设置中：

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

- `auth` 支持 `none`（默认）、`bearer`（Authorization 头）和 `x-api-key`。密钥只通过环境变量提供，不写入地址或配置文件。修改地址前，请确认目标服务可信且密钥匹配。
- 高级字段映射在文件中设置。响应字段可用点分路径。外部搜索的 `maxResults` 为 1–20，`timeoutMs` 为 1000–60000。自定义接口只在返回的这一页内做域名过滤和去重，因此可能少于上限甚至为空。如果服务默认返回更多候选项，可将 `limitField` 设为 `""`，不发送数量参数，仅在本地限制最终结果数。
- 搜索权限仍由 `/permissions` 控制。允许后，外部服务会收到搜索词和必要参数，不会收到整段对话；标题、链接和摘要会返回主模型。搜索词本身可能包含敏感信息。搜索服务可能单独计费。
- 搜索失败不会自动改用其他服务。缺密钥或 `401` 时检查所选服务的环境变量，`429` 时检查额度，响应格式错误时核对字段映射。沙箱限制网络时检查搜索端点是否允许访问。

## 项目指令

把希望 Fizker 每次都遵守的约定写入项目根目录的 `FIZKER.md`，例如：

```md
# 项目约定

- 用中文解释改动。
- 修改前先说明会影响哪些文件。
- 不要直接编辑生成的文件。
```

Fizker 也会读取项目中的 `AGENTS.md`、`.fizker/FIZKER.md` 和 `.fizker/rules/*.md`。仅个人使用的项目说明可放在 `FIZKER.local.md`；跨项目生效的个人说明放在 `~/.fizker/FIZKER.md`。用 `/memory` 查看或编辑。指令用于说明偏好，不能替代权限规则。

## 操作权限

在对话中输入 `/permissions`，根据任务选择当前会话的权限：

| 选项 | 何时使用 |
| --- | --- |
| **Default** | 希望按常规流程逐项确认需要审批的操作。拿不准时选这一项。 |
| **Workspace edits** | 允许常规文件编辑和部分文件命令自动通过，其他操作仍可能询问。 |
| **Full access** | 跳过大多数确认，包括可能造成破坏的命令。仅在了解后果且环境可信时使用。 |

开启 **Full access** 需要再次确认。按 `Esc` 或选择 **Go back** 会保留原设置。要关闭它，重新打开 `/permissions`，选择 **Default**。安全模式、受限会话或管理策略可能不允许开启该选项。

这些选项不会更改沙箱和网络设置。要查看拒绝原因、管理允许、询问和拒绝规则，或调整工作目录，请使用 `/permissions rules`。
