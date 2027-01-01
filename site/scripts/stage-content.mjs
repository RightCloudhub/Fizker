import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { addFrontmatter, articles } from './content.mjs';

const output = new URL('../src/content/docs/', import.meta.url);
const chinese = new URL('../../docs/', import.meta.url);
const english = new URL('../content/en/', import.meta.url);
const outputEnglish = new URL('en/', output);

const publicDir = new URL('../public/', import.meta.url);
await Promise.all([
  mkdir(outputEnglish, { recursive: true }),
  mkdir(publicDir, { recursive: true }),
]);
await copyFile(new URL('../../assets/fizker-mono.svg', import.meta.url), new URL('favicon.svg', publicDir));

// Old generated homepages would compete with the new Astro landing pages.
await Promise.all([output, outputEnglish].map((directory) =>
  rm(new URL('index.md', directory), { force: true })));

await Promise.all(articles.flatMap((article) => {
  const filename = `${article.slug}.md`;
  return [
    readFile(new URL(article.source, chinese), 'utf8').then((markdown) =>
      writeFile(new URL(filename, output), addFrontmatter(markdown, article))),
    copyFile(new URL(article.englishSource ?? filename, english), new URL(filename, outputEnglish)),
  ];
}));
