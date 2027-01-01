# 命令行与脚本

返回 [Fizker 使用指南](README.md)

在系统终端运行以下命令。先[配置模型服务](configuration.md#模型服务)，并进入可信的项目目录。

## 单次提问

`fizker` 默认打开交互会话。`-p`（`--print`）在完成这一轮请求后输出结果并退出，适合脚本和管道。

```sh
fizker -p "根据 README 列出启动项目的步骤。"
```

**仅在可信目录中使用 `-p`**，因为它会跳过工作区信任对话框。它并不意味着只读。如需限制操作，请使用[权限设置](configuration.md#操作权限)，不要仅依赖提示词。

## 选择输出格式

| 需要的结果 | 参数 |
| --- | --- |
| 终端直接阅读的文本 | 默认，或 `--output-format text` |
| 一个完整的 JSON 结果 | `--output-format json` |
| 每行一个 JSON 事件 | `--output-format stream-json --verbose` |

例如，安装了 `jq` 后，可以只提取成功结果中的回复文本：

```sh
fizker -p --output-format json "概括项目用途。" | jq -r '.result'
```

要实时处理事件，请逐行解析标准输出。若还需要接收生成中的消息片段，加上 `--include-partial-messages`：

```sh
fizker -p --output-format stream-json --verbose --include-partial-messages "解释程序的启动流程。"
```

统计用量时，读取最终 `result` 事件的 `usage`，或用 `modelUsage` 查看按模型汇总的用量。一个回复中的多次 `message_delta` 报告的是累计值，不要把它们逐条相加。

脚本应检查 Fizker 的退出状态，把标准错误与标准输出分开。不要用 `2>&1` 把诊断信息混入 JSON 流。使用管道时，Bash 和 Zsh 可先执行 `set -o pipefail`，避免后续命令掩盖 Fizker 的失败。

## 控制无人值守的运行

```sh
fizker -p --permission-prompts none --no-session-persistence "说明当前项目的目录结构。"
```

- `--permission-prompts none`：拒绝原本需要弹窗询问的操作，不影响已经允许的操作。若任务缺少必要权限，请先在交互会话中检查 `/permissions rules`。
- `--no-session-persistence`：不把本次对话保存为可恢复的会话，仅用于 `-p`。它不会阻止模型请求，也不会清除工具产生的文件或脚本自己保存的输出。
- `--model 模型ID`：仅为本次调用指定模型，替换为服务端支持的 ID。

运行 `fizker --help` 查看当前版本支持的参数。需要让任务在关闭当前终端后继续运行时，请改用[后台会话](sessions.md#启动后台会话)。
