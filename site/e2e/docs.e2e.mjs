import { devices, expect, test } from '@playwright/test';

const GUIDE = { route: 'guide/', lang: 'zh-CN', title: 'Fizker 使用指南' };
const ENGLISH_GUIDE = { route: 'en/guide/', lang: 'en' };
const CONFIGURATION = { route: 'configuration/', lang: 'zh-CN', title: '配置与权限' };
const ENGLISH_CONFIGURATION = { route: 'en/configuration/', lang: 'en', title: 'Configuration and permissions' };
const SESSIONS = { route: 'sessions/', lang: 'zh-CN', title: '会话管理' };

class DocsPage {
  constructor(page, baseURL) {
    this.page = page;
    this.baseURL = baseURL;
    this.sidebar = page.getByRole('navigation', { name: '主要', exact: true });
    this.configurationLink = this.sidebar.getByRole('link', { name: CONFIGURATION.title, exact: true });
    this.menuButton = this.sidebar.getByRole('button', { name: '菜单', exact: true });
    this.languageSelect = page.getByRole('combobox', { name: '选择语言', exact: true });
    this.searchButton = page.getByRole('button', { name: '搜索', exact: true });
    this.searchDialog = page.getByRole('dialog', { name: '搜索', exact: true });
  }

  url({ route }) {
    return new URL(route, this.baseURL);
  }

  async openGuide() {
    await this.page.goto(this.url(GUIDE).href);
    await this.expectArticle(GUIDE);
  }

  async expectArticle(article) {
    await expect(this.page).toHaveURL(this.url(article).href);
    await expect(this.page.locator('html')).toHaveAttribute('lang', article.lang);
    await expect(this.page.getByRole('heading', { level: 1, name: article.title, exact: true })).toBeVisible();
  }
}

test('defaults to Chinese and switches the configuration article to English', async ({ page, baseURL }) => {
  const docs = new DocsPage(page, baseURL);
  await docs.openGuide();
  await docs.configurationLink.click();
  await docs.expectArticle(CONFIGURATION);

  // The language switcher attaches its change handler from a page script.
  await page.waitForLoadState('domcontentloaded');
  await docs.languageSelect.selectOption({ label: 'English' });
  await docs.expectArticle(ENGLISH_CONFIGURATION);
});

test('finds the Chinese sessions article with a short Pagefind query', async ({ page, baseURL }) => {
  const docs = new DocsPage(page, baseURL);
  await docs.openGuide();
  await docs.searchButton.click();
  await docs.searchDialog.getByPlaceholder('搜索', { exact: true }).fill('后台会话');

  const result = docs.searchDialog.getByRole('link', { name: SESSIONS.title, exact: true });
  await expect(result).toHaveAttribute('href', docs.url(SESSIONS).pathname);
  await result.click();
  await docs.expectArticle(SESSIONS);
});

test('keeps landing anchors and opens bookmarks to former guide sections', async ({ page, baseURL }) => {
  for (const [source, target] of [
    ['#title', '#title'],
    ['#_top', 'guide/#_top'],
    ['#安装与启动', 'guide/#安装与启动'],
    ['en/#installation-and-startup', 'en/guide/#installation-and-startup'],
  ]) {
    await page.goto(new URL(source, baseURL).href);
    await expect(page).toHaveURL(new URL(target, baseURL).href);
  }
});

async function followLink(page, url, scope = page) {
  await scope.getByRole('link').and(scope.locator(`a[href=${JSON.stringify(url.pathname)}]`)).click();
  await expect(page).toHaveURL(url.href);
}

async function expectNoHorizontalOverflow(page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
    message: 'The page should fit the mobile viewport horizontally',
  }).toBeLessThanOrEqual(page.viewportSize().width);
}

test.describe('mobile docs and landing pages', () => {
  const { viewport, deviceScaleFactor, isMobile, hasTouch, userAgent } = devices['Pixel 5'];
  test.use({ viewport, deviceScaleFactor, isMobile, hasTouch, userAgent });

  test('opens the sidebar, follows a link, and closes on navigation', async ({ page, baseURL }) => {
    const docs = new DocsPage(page, baseURL);
    await docs.openGuide();
    await expect(docs.configurationLink).toBeHidden();

    await docs.menuButton.click();
    await expect(docs.configurationLink).toBeVisible();
    await docs.configurationLink.click();
    await docs.expectArticle(CONFIGURATION);
    await expect(docs.configurationLink).toBeHidden();
  });

  for (const { route, mirror, guide } of [
    { route: '', mirror: 'en/', guide: ENGLISH_GUIDE },
    { route: 'en/', mirror: '', guide: GUIDE },
  ]) {
    test(`switches to ${guide.lang} and opens its guide without horizontal overflow`, async ({ page, baseURL }) => {
      const heading = page.getByRole('heading', { level: 1, name: /Fizker/ });
      await page.goto(new URL(route, baseURL).href);
      await expect(heading).toBeVisible();
      await expectNoHorizontalOverflow(page);

      await followLink(page, new URL(mirror, baseURL));
      await expect(page.locator('html')).toHaveAttribute('lang', guide.lang);
      await expect(heading).toBeVisible();
      await expectNoHorizontalOverflow(page);

      await followLink(page, new URL(guide.route, baseURL), page.getByRole('main'));
      await expect(page.locator('html')).toHaveAttribute('lang', guide.lang);
      await expect(heading).toBeVisible();
      await expectNoHorizontalOverflow(page);
    });
  }
});
