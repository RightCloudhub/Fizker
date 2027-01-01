import { expect, test } from '@playwright/test';

const image = '.scenery img';
const canvas = '.scenery canvas';

async function expectFallback(page) {
  await expect(page.locator(canvas)).toBeHidden();
  await expect(page.locator(image)).toBeVisible();
  await expect.poll(() => page.locator(image).evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
}

test.beforeEach(async ({ context, baseURL }) => {
  const { origin } = new URL(baseURL);
  await context.route('**/*', route => new URL(route.request().url()).origin === origin
    ? route.continue() : route.abort());
});

test('harbor keeps animating after becoming visible and stays centered at desktop and mobile widths', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(baseURL);
  const art = page.locator(canvas);
  await expect(art).toBeVisible();
  await expect(art).toHaveJSProperty('width', 544);
  await expect(art).toHaveJSProperty('height', 224);
  let previous = await art.screenshot();
  for (let change = 0; change < 2; change++) {
    await expect.poll(async () => {
      const frame = await art.screenshot();
      const changed = !frame.equals(previous);
      previous = frame;
      return changed;
    }, { message: 'The visible harbor should continue changing' }).toBe(true);
  }
  for (const width of [1200, 375]) {
    await page.setViewportSize({ width, height: 800 });
    const viewport = await page.locator('.scenery').boundingBox();
    const drawing = await art.boundingBox();
    expect(drawing.width).toBeGreaterThanOrEqual(viewport.width - 1);
    expect(Math.abs(drawing.x + drawing.width / 2 - viewport.x - viewport.width / 2)).toBeLessThan(1);
  }
});

test('animated and static skies ease out of the same paper edge', async ({ page, baseURL }) => {
  await page.goto(baseURL);
  const drawing = page.locator(canvas);
  await expect(drawing).toBeVisible();
  const picture = page.locator(image);
  const sample = element => {
    const strip = document.createElement('canvas');
    strip.width = element.naturalWidth || element.width;
    const bandHeight = 8;
    strip.height = bandHeight * 6;
    const ctx = strip.getContext('2d');
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    const paper = ctx.getImageData(0, 0, 1, 1).data;
    ctx.drawImage(element, 0, 0);
    const edge = ctx.getImageData(0, 0, strip.width, 1).data;
    const matchesPaper = edge.every((channel, i) => channel === paper[i % 4]);
    const bands = [];
    for (let y = 0; y < strip.height; y += bandHeight) {
      const { data } = ctx.getImageData(0, y, strip.width, bandHeight);
      let brightness = 0;
      for (let i = 0; i < data.length; i += 4) brightness += (data[i] + data[i + 1] + data[i + 2]) / 3;
      bands.push(brightness / (strip.width * bandHeight));
    }
    return { matchesPaper, bands };
  };
  for (const layer of [picture, drawing]) {
    const { matchesPaper, bands } = await layer.evaluate(sample);
    expect(matchesPaper).toBe(true);
    expect(bands[0]).toBeGreaterThan(239);
    expect(bands[2]).toBeGreaterThan(175);
    expect(bands[5]).toBeLessThan(155);
  }
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await drawing.boundingBox()).toEqual(await picture.boundingBox());
  }
});

test('reacts to reduced motion on load and when the system preference changes', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(baseURL);
  await expectFallback(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator(canvas)).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expectFallback(page);
});

test('pausing freezes the frame and resuming restarts it', async ({ page, baseURL }) => {
  await page.goto(new URL('en/', baseURL).href);
  const button = page.getByRole('button', { name: 'Pause animations' });
  const art = page.locator(canvas);
  await expect(art).toBeVisible();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  // Read only the pixels, not the button's hover state layered above them.
  const capture = () => art.evaluate(element => element.toDataURL());
  const paused = await capture();
  await page.mouse.move(0, 0, { steps: 10 });
  expect(await capture() === paused).toBe(true);
  await button.click();
  await expect.poll(async () => await capture() !== paused).toBe(true);
});

test('the animation control also pauses and resumes the mascot', async ({ page, baseURL }) => {
  await page.goto(baseURL);
  const button = page.locator('.scenery button');
  const states = () => page.locator('.mascot').evaluate(element =>
    [...new Set(element.getAnimations({ subtree: true }).map(animation => animation.playState))]);
  await button.click();
  await expect.poll(states).toEqual(['paused']);
  await button.click();
  await expect.poll(states).toEqual(['running']);
});

test('scrolling beneath a stationary pointer reveals the newly hovered pixels', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1088, height: 620 });
  await page.goto(baseURL);
  const art = page.locator(canvas);
  await expect(art).toBeVisible();
  const sample = () => art.evaluate(element =>
    Array.from(element.getContext('2d').getImageData(264, 112, 16, 16).data).join(','));
  const coarse = await sample();
  await page.locator('.harbor-art').evaluate(element => {
    const bounds = element.getBoundingClientRect();
    element.dispatchEvent(new PointerEvent('pointermove', {
      bubbles: true, pointerType: 'mouse', clientX: bounds.width / 2, clientY: bounds.top + 72,
    }));
    window.addEventListener('pointermove', event => event.stopImmediatePropagation(), true);
    window.scrollBy(0, 168);
  });
  await expect.poll(async () => await sample() !== coarse).toBe(true);
});

test('a quick tap reveals fine pixels even between animation frames', async ({ page, baseURL }) => {
  await page.goto(baseURL);
  const art = page.locator(canvas);
  await expect(art).toBeVisible();
  const sample = () => art.evaluate(element => {
    const ctx = element.getContext('2d');
    return Array.from(ctx.getImageData(240, 108, 64, 24).data).join(',');
  });
  const coarse = await sample();
  await page.locator('.harbor-art').evaluate(element => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const tap = { bubbles: true, pointerType: 'touch', clientX: x + width / 2, clientY: y + height * 120 / 224 };
    element.dispatchEvent(new PointerEvent('pointerdown', tap));
    element.dispatchEvent(new PointerEvent('pointerup', tap));
  });
  await expect.poll(async () => await sample() !== coarse, { timeout: 1500 }).toBe(true);
  await expect.poll(async () => await sample() === coarse).toBe(true);
});

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? 'without a 2D context' : 'without JavaScript', () => {
    test.use({ javaScriptEnabled });
    test('shows the static harbor and keeps the guide accessible', async ({ page, baseURL }) => {
      if (javaScriptEnabled) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
      await page.goto(baseURL);
      await expectFallback(page);
      await page.getByRole('link', { name: '快速开始' }).click();
      await expect(page).toHaveURL(new URL('guide/', baseURL).href);
      await expect(page.getByRole('heading', { level: 1, name: 'Fizker 使用指南' })).toBeVisible();
    });
  });
}
