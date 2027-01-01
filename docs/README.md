# Fizker 使用指南

Fizker 是在终端里使用的编程助手。你可以让它解释代码、修改文件或运行命令。无需登录，默认不发送遥测。模型服务会收到你发送的提示和相关上下文，请先确认服务地址。

| 我想…… | 从这里开始 |
| --- | --- |
| 连接模型、设置回复语言、添加项目规则 | [配置与权限](configuration.md) |
| 找回对话、尝试另一种方案、在后台运行任务 | [会话管理](sessions.md) |
| 在脚本中调用、解析 JSON 或读取流式事件 | [命令行与脚本](cli.md) |

## 安装与启动

已安装 `fizker` 的用户可以直接在自己的项目目录运行 `fizker`。

### 安装 Release 原生包

公开发行包位于 [RightCloudhub/Fizker Releases](https://github.com/RightCloudhub/Fizker/releases)。可使用随 Release 发布的安装脚本：

```sh
curl -fsSL https://github.com/RightCloudhub/Fizker/releases/latest/download/install.sh | sh
```

Windows PowerShell：

```powershell
irm https://github.com/RightCloudhub/Fizker/releases/latest/download/install.ps1 | iex
```

也可以手动下载并验证：

1. 在公开仓库的 [Releases](https://github.com/RightCloudhub/Fizker/releases) 中下载适合当前平台的 `fizker-v<version>-bun-<os>-<arch>.tar.gz`（Windows 为 `.zip`）。共五种目标：Linux x64 和 arm64（`linux-x64`、`linux-arm64`），macOS x64 和 arm64（`darwin-x64`、`darwin-arm64`），Windows x64（`windows-x64`）。
2. 同时下载归档对应的 `.sha256` 文件和汇总清单 `fizker-v<version>-SHA256SUMS.txt`。计算归档的 SHA-256，与 `.sha256` 及清单中该归档的条目核对，确认一致后再解包到新的空目录。
3. 在解包目录运行 `./fizker --version`；Windows PowerShell 中运行 `.\fizker.exe --version`。确认输出与下载版本一致。原生包不需要另外安装 Bun。

目前发布流程只在 Linux x64 上实际运行打包后的程序做冒烟测试，其他目标均为交叉编译。

安装后运行 `fizker update` 获取公开仓库的最新版本。自行托管发行包时，可用 `FIZKER_RELEASE_REPO=<owner>/<repo>` 覆盖下载仓库。

### 从源码安装

请先安装 Bun 1.4 或更高版本，再在 Fizker 仓库根目录运行：

```sh
bun install
bun run build
./dist/cli.js --version
```

当前版本应输出 `0.2.0 (Fizker)`。如果 `fizker --version` 显示的版本与 `./dist/cli.js --version` 不同，用 `command -v fizker` 检查终端实际调用的文件。

在 macOS 或 Linux 上，可以把命令链接到个人可执行目录。以下命令不会替换已有的 `fizker`：

```sh
mkdir -p "$HOME/.local/bin"
ln -s "$PWD/dist/cli.js" "$HOME/.local/bin/fizker"
export PATH="$HOME/.local/bin:$PATH"
fizker --help
```

`export` 只对当前终端生效。如果新开终端找不到 `fizker`，将这一行加入 Shell 启动文件。链接指向仓库里的文件，请保留仓库和 Bun。更新源码后在仓库根目录重新运行 `bun run build` 即可。

## 第一次对话

1. [配置模型服务](configuration.md#模型服务)，然后在终端进入要处理的项目目录。
2. 运行 `fizker`。确认当前目录可信后，再允许加载项目配置。
3. 在输入框描述任务。例如：`阅读 README，告诉我如何启动这个项目。先不要修改文件。`
4. 如需改动，说明目标和范围。出现权限提示时，先核对路径和命令；不确定就拒绝并要求解释。
5. 输入 `/diff` 查看改动，输入 `/exit` 退出。下次在同一目录运行 `fizker --continue` 可继续对话。

## 常用操作

以下斜杠命令在 **Fizker 对话框**中输入，不是在系统终端运行。

| 命令 | 用途 |
| --- | --- |
| `/help`、`/status` | 查看当前可用的命令和会话状态。 |
| `/model`、`/effort` | 选择或切换模型（支持 `/model <模型ID>` 直接切换、`/model list` 查看历史、`/model remove <模型ID>` 移除），或调整支持该功能的模型推理强度。 |
| `/plan` | 先讨论方案，或查看当前计划。 |
| `/permissions` | 查看和调整当前会话的操作权限。 |
| `/context`、`/compact` | 查看上下文占用，或用摘要缩短长对话。可附加要求，如 `/compact 保留复现步骤和未解决的问题`。 |
| `/clear` | 清空当前对话上下文，开始新话题。不会撤销文件改动。 |
| `/memory`、`/skills` | 编辑指令文件，或查看当前可用的技能。 |
| `/mcp` | 管理已配置的 MCP 服务。连接中断时可用 `/mcp reconnect all` 重连。 |
| `/theme`、`/tui fullscreen`、`/tui inline` | 更换主题，或切换全屏与行内显示。 |
| `/doctor` | 检查安装和配置。遇到启动或连接问题时，先确认提示中涉及的路径与设置。 |

如果终端显示异常，先切回 `/tui inline`。如果模型请求失败，请检查[服务地址、密钥和模型名称](configuration.md#模型服务)，不要把密钥粘贴到对话中。
