import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { normalizeBase, resolveRepositoryUrl } from '../scripts/base.mjs';

// Run after building: DOCS_DIST=/path/to/dist DOCS_BASE=/test-docs node --test site/test/site.check.mjs
const dist = resolve(process.env.DOCS_DIST || fileURLToPath(new URL('../dist/', import.meta.url)));
const base = normalizeBase(process.env.DOCS_BASE).slice(0, -1);
const origin = 'https://docs.example.test';
const repository = new URL(resolveRepositoryUrl());
const articles = ['guide', 'cli', 'configuration', 'sessions'];
const guideAnchors = new Map([
  ['guide', '安装与启动'],
  ['en/guide', 'installation-and-startup'],
]);
const pagefindManifest = 'pagefind/pagefind-entry.json';

async function readArtifact(relativePath) {
  const file = join(dist, relativePath);
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    assert.fail(`Missing build artifact: ${file}. Build the site first or set DOCS_DIST to its output directory.`);
  }
}

// Read opening tags from generated HTML without treating comments or raw text as markup.
const htmlTokens = /<!--[\s\S]*?-->|<(script|style|textarea|title)(?=[\s/>])((?:[^"'<>]|"[^"]*"|'[^']*')*)>[\s\S]*?<\/\1\s*>|<([a-z][\w:-]*)(?=[\s/>])((?:[^"'<>]|"[^"]*"|'[^']*')*)>/gi;
const htmlAttributes = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const entities = { amp: '&', apos: "'", gt: '>', lt: '<', quot: '"' };

function decodeAttribute(value) {
  return value.replace(/&(?:(amp|apos|gt|lt|quot)|#(\d+)|#x([\da-f]+));/gi, (_, name, decimal, hex) => {
    if (name) return entities[name.toLowerCase()];
    const codePoint = decimal ? Number(decimal) : Number.parseInt(hex, 16);
    return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : '�';
  });
}

function* openingTags(html) {
  for (const [, rawName, rawAttrs, name, attrs] of html.matchAll(htmlTokens)) {
    const tag = rawName ?? name;
    if (!tag) continue;
    yield {
      name: tag.toLowerCase(),
      attrs: new Map(Array.from((rawAttrs ?? attrs).matchAll(htmlAttributes),
        ([, key, double, single, bare]) => [key.toLowerCase(), decodeAttribute(double ?? single ?? bare ?? '')])),
    };
  }
}

function elementContents(html, name) {
  const markup = html.replace(htmlTokens, (token, raw, attrs, tag) => tag ? token : '');
  const element = new RegExp(String.raw`<${name}(?=[\s>])(?:[^"'<>]|"[^"]*"|'[^']*')*>([\s\S]*?)<\/${name}\s*>`, 'i');
  return element.exec(markup)?.[1] ?? '';
}

function pageUrl(route) {
  return new URL(`${base}/${route ? `${route}/` : ''}`, origin);
}

function routePath(pathname) {
  return pathname.replace(/\/index\.html$/, '/').replace(/\/$/, '');
}

function isPageLink(target, current, destination) {
  if (!target) return false;
  const url = new URL(target, current);
  return url.origin === destination.origin && routePath(url.pathname) === routePath(destination.pathname);
}

function hasMirrorLink(tags, current, mirror) {
  return tags.some(({ name, attrs }) => {
    // Starlight uses a select; custom layouts can use ordinary links instead.
    const target = name === 'option' ? attrs.get('value') : name === 'a' ? attrs.get('href') : undefined;
    return isPageLink(target, current, mirror);
  });
}

function hasAnchor(tags, current, destination) {
  return tags.some(({ name, attrs }) => name === 'a' && isPageLink(attrs.get('href'), current, destination));
}

function* srcsetUrls(srcset) {
  let remaining = srcset;
  for (let candidate; (candidate = /^[,\s]*([^\s]+)/.exec(remaining));) {
    const url = candidate[1];
    yield url.replace(/,+$/, '');
    remaining = remaining.slice(candidate[0].length);
    // Commas inside the URL are valid (e.g. data URLs); skip only descriptor text.
    if (url.endsWith(',')) continue;
    const separator = remaining.indexOf(',');
    if (separator === -1) return;
    remaining = remaining.slice(separator + 1);
  }
}

function* references({ name, attrs }) {
  const urlAttributes = ['href', 'xlink:href', 'src', 'poster'];
  if (name === 'object') urlAttributes.push('data');
  for (const attr of urlAttributes) {
    if (attrs.has(attr)) yield [attr, attrs.get(attr)];
  }
  for (const attr of ['srcset', 'imagesrcset']) {
    if (!attrs.has(attr)) continue;
    for (const target of srcsetUrls(attrs.get(attr))) yield [attr, target];
  }
}

function assertBasedReferences(tags, current) {
  for (const tag of tags) {
    for (const [attr, target] of references(tag)) {
      const url = new URL(target, current);
      if (url.origin !== origin) continue;
      assert.ok(url.pathname === base || url.pathname.startsWith(`${base}/`),
        `${current.pathname}: <${tag.name}> ${attr}="${target}" is outside DOCS_BASE ${JSON.stringify(base || '/')}`);
    }
  }
}

function assertPage(tags, { route, mirror, lang }) {
  const current = pageUrl(route);
  const target = pageUrl(mirror);
  assert.equal(tags.find(({ name }) => name === 'html')?.attrs.get('lang')?.toLowerCase(), lang.toLowerCase(),
    `${current.pathname}: expected <html lang="${lang}">`);
  if (route === 'configuration') {
    assert.ok(tags.some(({ attrs }) => attrs.get('id') === '模型服务'),
      `${current.pathname}: missing #模型服务 anchor`);
  }
  assert.ok(hasMirrorLink(tags, current, target),
    `${current.pathname}: no language switch to ${target.pathname}`);
  assertBasedReferences(tags, current);
}

function assertIllustration(html) {
  const tags = [...openingTags(elementContents(html, 'pixel-harbor'))];
  const image = tags.find(({ name }) => name === 'img')?.attrs;
  const canvas = tags.find(({ name }) => name === 'canvas')?.attrs;
  assert.equal(image?.get('src'), `${base}/fizker-harbor.png`);
  assert.ok(canvas?.has('hidden'), 'Keep the image visible until the first frame is ready');
  for (const key of ['width', 'height']) assert.equal(canvas.get(key), image.get(key));
}

for (const page of [
  { route: '', mirror: 'en', lang: 'zh-CN', guide: 'guide' },
  { route: 'en', mirror: '', lang: 'en', guide: 'en/guide' },
]) {
  const current = pageUrl(page.route);
  test(`built ${page.lang} landing page at ${current.pathname}`, async () => {
    const html = await readArtifact(page.route ? `${page.route}/index.html` : 'index.html');
    const tags = [...openingTags(html)];
    assertPage(tags, page);
    const heading = decodeAttribute(elementContents(html, 'h1').replaceAll(htmlTokens, ''));
    assert.match(heading, /Fizker/, `${current.pathname}: expected Fizker in the h1`);
    assert.ok(hasAnchor(tags, current, pageUrl(page.guide)),
      `${current.pathname}: no explicit link to ${pageUrl(page.guide).pathname}`);
    assert.ok(hasAnchor(tags, current, repository), `${current.pathname}: missing GitHub repository link`);
    assertIllustration(html);
  });
}

test('built Starlight documentation', async (t) => {
  for (const article of articles) {
    const english = `en/${article}`;
    for (const page of [
      { route: article, mirror: english, lang: 'zh-CN' },
      { route: english, mirror: article, lang: 'en' },
    ]) {
      await t.test(`${page.lang} ${pageUrl(page.route).pathname}`, async () => {
        const html = await readArtifact(`${page.route}/index.html`);
        const tags = [...openingTags(html)];
        assertPage(tags, page);
        const anchor = guideAnchors.get(page.route);
        if (anchor) {
          assert.ok(tags.some(({ attrs }) => attrs.get('id') === anchor),
            `${page.route}: missing former documentation home content (#${anchor})`);
        }
      });
    }
  }

  for (const [route, guide] of [['cli', 'guide'], ['en/cli', 'en/guide']]) {
    await t.test(`${route} links back to ${guide} in its article body`, async () => {
      const html = await readArtifact(`${route}/index.html`);
      const content = [...openingTags(elementContents(html, 'main'))];
      assert.ok(hasAnchor(content, pageUrl(route), pageUrl(guide)), `Missing body link from ${route} to ${guide}`);
    });
  }

  await t.test('article links keep their locale and resolve to real anchors', async () => {
    for (const [route, href, target, anchor] of [
      ['cli', '/configuration/', 'configuration', '模型服务'],
      ['en/cli', '/en/configuration/', 'en/configuration', 'model-service'],
    ]) {
      const source = await readArtifact(`${route}/index.html`);
      assert.ok([...openingTags(source)].some(({ name, attrs }) => {
        if (name !== 'a' || !attrs.has('href')) return false;
        const url = new URL(attrs.get('href'), pageUrl(route));
        return url.origin === origin && url.pathname === `${base}${href}` && decodeURIComponent(url.hash) === `#${anchor}`;
      }), `Missing link to ${target}#${anchor} from ${route}`);
      const destination = await readArtifact(`${target}/index.html`);
      assert.ok([...openingTags(destination)].some(({ attrs }) => attrs.get('id') === anchor));
    }
  });

  await t.test('ships the favicon and does not link to untranslated 404 pages', async () => {
    assert.match(await readArtifact('favicon.svg'), /<svg\b/);
    const notFound = await readArtifact('404.html');
    assert.equal(hasMirrorLink([...openingTags(notFound)], pageUrl('404.html'), pageUrl('en/404')), false);
  });

  await t.test(`search indexes Chinese and English in ${pagefindManifest}`, async () => {
    const { languages } = JSON.parse(await readArtifact(pagefindManifest)) ?? {};
    assert.ok(languages && typeof languages === 'object' && !Array.isArray(languages),
      'Pagefind manifest must have a languages object');
    const locales = new Set(Object.keys(languages).map((lang) => lang.toLowerCase()));
    const found = [...locales].join(', ') || '(none)';
    assert.ok(locales.has('zh-cn') || locales.has('zh'), `Missing Chinese Pagefind index; found ${found}`);
    assert.ok(locales.has('en'), `Missing English Pagefind index; found ${found}`);
  });
});
