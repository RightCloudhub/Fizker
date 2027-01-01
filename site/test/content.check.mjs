import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addFrontmatter, rewriteLink } from '../scripts/content.mjs';
import { normalizeBase, parseGitRemoteUrl, resolveRepositoryUrl } from '../scripts/base.mjs';

test('normalizes Pages paths consistently and rejects non-path values', () => {
  for (const value of [undefined, '', '/']) assert.equal(normalizeBase(value), '/');
  for (const value of ['my-repo', '/my-repo', '/my-repo/']) {
    assert.equal(normalizeBase(value), '/my-repo/');
  }
  for (const value of ['https://example.test/docs', '/docs/../other', '/docs?q=1']) {
    assert.throws(() => normalizeBase(value), /DOCS_BASE/);
  }
});

const repository = 'https://github.com/example/project';
const options = { repository, base: '/project/', english: false };

test('rewrites local links and preserves Chinese heading fragments', () => {
  assert.equal(rewriteLink('./configuration.md#模型服务', options), '/project/configuration/#模型服务');
});

test('keeps English article links in their locale', () => {
  assert.equal(rewriteLink('cli.md', { ...options, base: '/', english: true }), '/en/cli/');
});

for (const { source, english, route, fragment } of [
  { source: 'README.md', english: false, route: 'guide/', fragment: '安装与启动' },
  { source: 'index.md', english: true, route: 'en/guide/', fragment: 'installation-and-startup' },
]) {
  test(`rewrites ${source} to ${route} at root or project base`, () => {
    for (const base of ['/', '/project/']) {
      const target = `${base}${route}`;
      assert.equal(rewriteLink(source, { ...options, base, english }), target);
      assert.equal(rewriteLink(`./${source}#${fragment}`, { ...options, base, english }), `${target}#${fragment}`);
    }
  });
}

test('links to repository files without changing unrelated paths', () => {
  assert.equal(rewriteLink('../README.md#quick-start', options), `${repository}/blob/HEAD/README.md#quick-start`);
  assert.equal(rewriteLink('../../../settings.example.json', { ...options, english: true }),
    `${repository}/blob/HEAD/settings.example.json`);
  assert.equal(rewriteLink('../../../releases', options), `${repository}/releases`);
  for (const url of ['https://example.com/cli.md', '#heading', '../other.md', 'image.png']) {
    assert.equal(rewriteLink(url, options), url);
  }
});

test('adds escaped frontmatter and removes only the source title', () => {
  const article = { source: 'README.md', title: '项目: "Fizker"', summary: '简介' };
  assert.equal(addFrontmatter('# 项目\r\n\r\n## 开始\n', article),
    '---\ntitle: "项目: \\"Fizker\\""\ndescription: "简介"\n---\n\n## 开始\n');
  assert.throws(() => addFrontmatter('No source heading', article), /README\.md/);
});

test('resolves repository URL from GitHub env, git remote, or current repo fallback', () => {
  assert.equal(
    resolveRepositoryUrl({
      env: { GITHUB_SERVER_URL: 'https://github.example.test/', GITHUB_REPOSITORY: '/org/fizker/' },
      gitRemoteUrl: 'https://github.com/other/repo.git',
    }),
    'https://github.example.test/org/fizker',
  );
  assert.equal(
    resolveRepositoryUrl({ env: {}, gitRemoteUrl: 'https://x-access-token:secret@github.com/TUNHE38/cc.git' }),
    'https://github.com/TUNHE38/cc',
  );
  assert.equal(
    resolveRepositoryUrl({ env: {}, gitRemoteUrl: 'git@github.com:TUNHE38/cc.git' }),
    'https://github.com/TUNHE38/cc',
  );
  assert.equal(
    resolveRepositoryUrl({ env: {}, gitRemoteUrl: 'ssh://git@github.com/TUNHE38/cc.git' }),
    'https://github.com/TUNHE38/cc',
  );
  assert.equal(resolveRepositoryUrl({ env: {}, gitRemoteUrl: '' }), 'https://github.com/RightCloudhub/Fizker');
  assert.equal(parseGitRemoteUrl('file:///tmp/local-repo'), null);
});
