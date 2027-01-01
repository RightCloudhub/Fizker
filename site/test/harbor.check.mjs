import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bayer, createHarbor, imagePoint } from '../src/harbor/pixels.mjs';

const width = 544;
const height = 224;
const center = 120 * width + 272;

function artwork() {
  // Each pixel carries its source position, so displacement and loss of detail are observable.
  return Uint32Array.from({ length: width * height }, (_, i) => i + 1);
}

test('the 8×8 threshold tile is uniform, periodic, and gives a checkerboard at half coverage', () => {
  const ranks = new Set();
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const threshold = bayer(x, y);
      ranks.add(threshold);
      assert.ok(threshold > 0 && threshold < 1);
      assert.equal(threshold, bayer(x + 8, y + 16));
      assert.equal(threshold < 0.5, (x + y) % 2 === 0);
    }
  }
  assert.equal(ranks.size, 64);
});

test('pointer coordinates use the actual image rectangle including the cropped mobile edges', () => {
  const bounds = { left: -100, top: 500, width: 600, height: 280 };
  assert.deepEqual(imagePoint(bounds, 200, 640), { x: 272, y: 112 });
  assert.deepEqual(imagePoint(bounds, 50, 570), { x: 136, y: 56 });
});

test('the landscape preserves its source and animates without a pointer', () => {
  const input = artwork();
  const harbor = createHarbor(input);
  const start = harbor.frame(0).slice();
  const later = harbor.frame(1);
  assert.deepEqual(input, artwork());
  assert.equal(later.length, input.length);
  assert.notDeepEqual(start, later);
  assert.equal(later[center], later[center + 1]);
  assert.equal(later[center], later[center + width]);
  assert.throws(() => createHarbor(new Uint32Array(8)), /544/);
});

test('the breeze moves the sky boundary without introducing new colors', () => {
  const paper = 0xffeff7fa;
  const blue = 0xffcc7c37;
  const sky = Uint32Array.from({ length: width * height }, (_, i) => i % 2 ? blue : paper);
  const harbor = createHarbor(sky);
  const skyEnd = width * 32; // Above the gulls and lighthouse beam.
  const first = harbor.frame(0).slice(0, skyEnd);
  const next = harbor.frame(2).slice(0, skyEnd);
  assert.notDeepEqual(first, next);
  assert.ok(next.every(color => color === paper || color === blue));
});

test('the lighthouse pulses and sunset shimmers on the sea, away from the pier', () => {
  const coast = createHarbor(new Uint32Array(width * height).fill(0xff8d5060));
  const first = coast.frame(0).slice();
  const next = coast.frame(2);
  const lamp = 56 * width + 386;
  assert.notEqual(first[lamp], next[lamp]);
  const water = 150 * width + 144;
  assert.notDeepEqual(first.slice(water, water + 72), next.slice(water, water + 72));
  for (let y = 146; y < height; y++) {
    const pier = y * width + 248;
    assert.deepEqual(first.slice(pier, pier + 48), next.slice(pier, pier + 48));
  }
});

test('gulls pass behind the lighthouse instead of painting over its stripes', () => {
  const harbor = createHarbor(artwork());
  const tower = 66 * width + 386;
  const before = harbor.frame(0)[tower];
  assert.equal(harbor.frame(24)[tower], before);
});

test('the pointer reveals local detail, trails briefly, and returns to the coarse grid', () => {
  const input = artwork();
  const harbor = createHarbor(input);
  const control = createHarbor(input);
  const revealed = harbor.frame(0, { x: 272, y: 120 });
  assert.deepEqual(revealed.slice(center, center + 2), input.slice(center, center + 2));
  assert.equal(revealed[center + 160], control.frame(0)[center + 160]);
  assert.notDeepEqual(harbor.frame(0.1), control.frame(0.1));
  assert.deepEqual(harbor.frame(3), control.frame(3));
});
