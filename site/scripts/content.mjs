export const articles = [
  { source: 'README.md', englishSource: 'index.md', slug: 'guide', title: 'Fizker 使用指南', summary: '安装 Fizker，开始第一次对话，了解配置、会话和命令行用法。' },
  { source: 'configuration.md', slug: 'configuration', title: '配置与权限', summary: '连接模型服务，管理设置、项目指令、搜索和操作权限。' },
  { source: 'sessions.md', slug: 'sessions', title: '会话管理', summary: '查找和继续对话，尝试不同方案，管理后台会话。' },
  { source: 'cli.md', slug: 'cli', title: '命令行与脚本', summary: '从脚本运行 Fizker，选择输出格式，控制无人值守的运行。' },
];

export function addFrontmatter(markdown, { source, title, summary }) {
  const heading = /^# [^\r\n]+\r?\n(?:\r?\n)?/;
  if (!heading.test(markdown)) throw new Error(`${source}: expected a top-level Markdown heading`);
  return `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(summary)}\n---\n\n${markdown.replace(heading, '')}`;
}

export function rewriteLink(url, { base, english, repository, articles: routes = articles }) {
  const [target, hash] = url.split(/(?=#)/, 2);
  const file = target.replace(/^\.\//, '');
  if (file === '../../../releases') return `${repository}/releases${hash ?? ''}`;
  const repoFile = /^(?:\.\.\/){1,3}(README\.md|settings\.example\.json)$/.exec(file)?.[1];
  if (repoFile) return `${repository}/blob/HEAD/${repoFile}${hash ?? ''}`;

  const article = routes.find(({ source, englishSource, slug }) =>
    file === source || file === englishSource || file === `${slug}.md`);
  if (!article) return url;
  const prefix = base.replace(/\/$/, '');
  const locale = english ? '/en' : '';
  return `${prefix}${locale}/${article.slug}/${hash ?? ''}`;
}
