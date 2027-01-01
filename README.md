# Fizker

Fizker 的公开发行资产仓库。各平台原生二进制、SHA-256 校验清单、更新清单和安装脚本由源码仓库的 GitHub Actions 构建并发布到 [Releases](https://github.com/RightCloudhub/Fizker/releases)。

## 安装

macOS / Linux：

```sh
curl -fsSL https://github.com/RightCloudhub/Fizker/releases/latest/download/install.sh | sh
```

Windows PowerShell：

```powershell
irm https://github.com/RightCloudhub/Fizker/releases/latest/download/install.ps1 | iex
```

安装后执行 `fizker --version` 检查版本，用 `fizker update` 更新。也可从 Releases 手动下载当前平台的 `.tar.gz` 或 `.zip`，核对对应 `.sha256` 或 `SHA256SUMS.txt` 后解包。

本仓库只存放发行说明和资产，源码与构建流程在源码仓库维护。首次 Release 发布前，安装链接暂不可用。
