# Fizker

Fizker 的公开网站、使用指南和发行资产仓库。各平台原生二进制、SHA-256 校验清单、更新清单和安装脚本由源码仓库的 GitHub Actions 构建并发布到 [Releases](https://github.com/RightCloudhub/Fizker/releases)。

[中文网站](https://rightcloudhub.github.io/Fizker/) · [English](https://rightcloudhub.github.io/Fizker/en/) · [使用指南](docs/README.md) · [更新日志](CHANGELOG.md)

当前稳定版：[Fizker 0.2.0](https://github.com/RightCloudhub/Fizker/releases/tag/v0.2.0)。详细说明见 [Release Notes](RELEASE_NOTES.md)。

## 网站开发

网站项目在 [site/](site/README.md)，中文文稿在 `docs/`，英文文稿在 `site/content/en/`。使用 Node.js 24 LTS，在本仓库根目录执行：

```sh
npm --prefix site ci
npm --prefix site run dev
```

合并到 `main` 的网站改动由 **Docs** 工作流验证并部署到 GitHub Pages；PR 只验证网站。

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

CLI 源码与二进制构建流程在源码仓库维护。
