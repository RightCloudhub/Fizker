import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { visit } from 'unist-util-visit';
import { articles, rewriteLink } from './scripts/content.mjs';
import { normalizeBase, resolveRepositoryUrl } from './scripts/base.mjs';

const base = normalizeBase(process.env.DOCS_BASE);
const repository = resolveRepositoryUrl();

function remarkDocLinks({ base, repository, articles }) {
  return (tree, file) => {
    const english = /(?:^|[/\\])content[/\\]docs[/\\]en[/\\]/.test(file.path ?? '');
    visit(tree, ['link', 'definition'], (link) => {
      link.url = rewriteLink(link.url, { base, english, repository, articles });
    });
  };
}

export default defineConfig({
  site: process.env.DOCS_SITE_URL || undefined,
  base,
  trailingSlash: 'always',
  vite: { define: { 'import.meta.env.REPOSITORY_URL': JSON.stringify(repository) } },
  // Pass routing data into Astro's content cache key, including in dev mode.
  markdown: { processor: unified({ remarkPlugins: [[remarkDocLinks, { base, repository, articles }]] }) },
  integrations: [
    starlight({
      title: 'Fizker Docs',
      defaultLocale: 'root',
      locales: {
        root: { label: '简体中文', lang: 'zh-CN' },
        en: { label: 'English', lang: 'en' },
      },
      logo: { src: '../assets/fizker-mono.svg', alt: '' },
      social: [{ icon: 'github', label: 'GitHub', href: repository }],
      customCss: ['./src/styles/docs.css'],
      components: {
        LanguageSelect: './src/components/LanguageSelect.astro',
        PageTitle: './src/components/PageTitle.astro',
      },
      sidebar: [
        {
          label: '入门', translations: { en: 'Get started' },
          items: [{ slug: 'guide', label: '概览', translations: { en: 'Overview' } }],
        },
        {
          label: '使用指南', translations: { en: 'Guides' },
          items: ['configuration', 'sessions', 'cli'],
        },
      ],
      credits: false,
    }),
  ],
});
