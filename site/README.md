# Fizker 文档站

网站在公开仓库 `RightCloudhub/Fizker` 中独立维护，本地目录为 `~/Fizker/site`。中文文稿、品牌资源、更新日志和配置示例均在本仓库，无需读取 CLI 源码仓库。

中文宣传页位于站点根路径，英文版位于 `/en/`。点击「快速开始」进入 `/guide/` 或 `/en/guide/`，其他指南仍使用原来的路径。宣传页共用 `src/components/LandingPage.astro`，底部是原创的海港日落像素画（`public/fizker-harbor.png`）。`src/harbor/` 使用 8×8 Bayer 矩阵绘制有序抖动、灯塔光束和海面倒影。移动指针或轻触画面可以看到局部细节；右下角按钮可同时暂停或恢复风景和吉祥物动画。系统开启「减少动态效果」、禁用 JavaScript 或不支持 Canvas 时直接显示原图。中文指南直接取自仓库的 [`docs/`](../docs/README.md)，英文源稿放在 [`content/en/`](content/en/)。`npm run dev` 和 `npm run build` 会准备 Starlight 所需的内容文件；不要编辑生成的 `src/content/docs/`。

## 本地开发

使用 Node.js 24 LTS 和 npm，在 `~/Fizker` 仓库根目录执行：

```sh
npm --prefix site ci
npm --prefix site run dev
```

不要在本仓库构建 CLI。Release 二进制由源码仓库的工作流发布，本仓库的 **Docs** 工作流只构建和部署网站。

保存源 Markdown 后，重新启动开发服务器以同步源稿。中文和英文的页面使用相同的 slug，语言切换会留在同一主题。增添页面时，在 `scripts/content.mjs` 登记中英文文件的对应关系，在 `astro.config.mjs` 更新侧栏，并为两种语言新增源文件。正文中的相对 Markdown 链接在构建时转为站点路由。

本地验证 GitHub Pages 的子路径（搜索须使用构建产物，开发模式下不生成索引）：

```sh
export DOCS_BASE=/test-docs
npm --prefix site run build
npm --prefix site test
(cd site && npx playwright install --only-shell chromium)
npm --prefix site run test:e2e
npm --prefix site run preview
```

在浏览器打开 `http://localhost:4321/test-docs/`。不设置 `DOCS_BASE` 时从 `/` 访问。所有搜索索引和静态资源均由本站提供，不需要第三方搜索服务。

## 部署到 GitHub Pages

1. 在 GitHub 仓库中打开 **Settings → Pages**，将 **Build and deployment → Source** 设置为 **GitHub Actions**（不是 `main` 分支下的 `/docs`）。
2. 合并到 `main` 后，包含文档站改动的推送会触发 **Docs** 工作流；也可以在 **Actions → Docs → Run workflow** 中选择默认分支手动部署一次。PR 只验证，不发布。
3. 在工作流的 `github-pages` 环境中打开最终地址。本仓库默认地址为 `https://rightcloudhub.github.io/Fizker/`；英文版追加 `en/` 即可。

工作流从 Pages 读取站点 origin 和路径前缀，不需要在源码中硬编码仓库子路径。上传目录是 `site/dist/`，与根目录下的 CLI 构建产物无关。
