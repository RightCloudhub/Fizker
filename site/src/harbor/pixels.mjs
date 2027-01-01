// Work in the illustration's own coordinates. Each coarse dot covers 2×2 source pixels.
export const WIDTH = 544;
export const HEIGHT = 224;
const COLS = WIDTH / 2;
const ROWS = HEIGHT / 2;
const BRUSH_RADIUS = 55;
const TRAIL_SECONDS = 0.85;
const SKY_ROWS = 22;

// Build an 8×8 Bayer tile once. The threshold stays anchored to the picture, not the cursor.
const tile = Float32Array.from({ length: 64 }, (_, i) => {
  const x = i % 8;
  const y = i >> 3;
  let rank = 0;
  for (let bit = 0; bit < 3; bit++) {
    rank = rank * 4 + (((x ^ y) >> bit) & 1) * 2 + ((y >> bit) & 1);
  }
  return (rank + 0.5) / 64;
});

export function bayer(x, y) {
  return tile[(y & 7) * 8 + (x & 7)];
}

export function imagePoint(bounds, clientX, clientY) {
  return {
    x: (clientX - bounds.left) * WIDTH / bounds.width,
    y: (clientY - bounds.top) * HEIGHT / bounds.height,
  };
}

function luminance(pixel) {
  // All source pixels are opaque; weight green most strongly.
  return (pixel & 255) * 3 + ((pixel >>> 8) & 255) * 6 + ((pixel >>> 16) & 255);
}

function prepare(source) {
  const coarse = new Uint32Array(COLS * ROWS);
  const sky = [];
  const paper = source[0];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const p = y * 2 * WIDTH + x * 2;
      const samples = [source[p], source[p + 1], source[p + WIDTH], source[p + WIDTH + 1]];
      samples.sort((a, b) => luminance(a) - luminance(b));
      const threshold = bayer(x, y);
      coarse[i] = samples[Math.floor(threshold * 4)];
      if (y < SKY_ROWS && samples.includes(paper) && samples[0] !== paper) {
        const ink = samples.filter(color => color !== paper);
        sky.push({ i, x, y, threshold, ink: ink[0], coverage: ink.length / 4 });
      }
    }
  }
  return { coarse, sky, paper };
}

function drawSky(dots, sky, paper, time) {
  for (const { i, x, y, threshold, ink, coverage } of sky) {
    const breeze = Math.sin(x * 0.065 - time * 0.65) + Math.sin(x * 0.12 + y * 0.3 - time);
    dots[i] = threshold < coverage + breeze * 0.09 ? ink : paper;
  }
}

// Positions in the half-resolution grid, aligned to the sun and lighthouse in the PNG.
const HORIZON = 58;
const SUN_X = 90;
const LENS_X = 193;
const LENS_Y = 28;
const GOLD = 0xff8adbff;
const LIGHT = 0xffbdf5ff;

function drawSunset(dots, time) {
  for (let y = HORIZON; y < 91; y++) {
    const depth = y - HORIZON;
    const halfWidth = 8 + depth * 0.26;
    const center = SUN_X + Math.sin(depth * 2.7 - time * 1.3) * 2;
    for (let x = Math.floor(center - halfWidth); x <= center + halfWidth; x++) {
      // Skip the dark mooring ropes and the piles beside the jetty.
      const index = y * COLS + x;
      if (luminance(dots[index]) < 650) continue;
      const wave = Math.sin(y * 2.2 + x * 0.32 + time * 2) + Math.cos(x * 0.46 - time);
      const strength = (wave + 0.6) * 0.38 * (1 - Math.abs(x - center) / halfWidth);
      if (bayer(x, y) < strength) dots[index] = depth < 17 ? LIGHT : GOLD;
    }
  }
}

function drawBeacon(dots, time) {
  const pulse = (0.5 + Math.cos(time * Math.PI / 2) * 0.5) ** 3;
  for (let y = -1; y <= 0; y++) {
    for (let x = -2; x <= 1; x++) {
      dots[(LENS_Y + y) * COLS + LENS_X + x] = pulse > 0.25 ? LIGHT : GOLD;
    }
  }
  // A fan of light that recedes as the lantern turns away from the water.
  for (let offset = 5; offset < 62; offset++) {
    const x = LENS_X - offset;
    const center = LENS_Y + offset * (0.08 + Math.sin(time * Math.PI / 2) * 0.09);
    const radius = 1 + offset * 0.12;
    for (let y = Math.floor(center - radius); y <= center + radius; y++) {
      const glow = pulse * (1 - offset / 62) * (1 - Math.abs(y - center) / radius);
      if (bayer(x, y) < glow * 0.64) dots[y * COLS + x] = GOLD;
    }
  }
}

function drawGulls(dots, time) {
  for (let bird = 0; bird < 3; bird++) {
    const x = Math.floor((time * 6 + 56 + bird * 7) % (COLS + 12)) - 6;
    const y = Math.round(36 + Math.sin(time * 0.47 + bird) * 3 - bird * 2);
    if (x < 2 || x >= COLS - 2) continue;
    const wing = Math.round(Math.sin(time * 5 + bird * 1.6));
    for (let dx = -2; dx <= 2; dx++) {
      const column = x + dx;
      const row = Math.abs(dx) === 2 ? y + wing : y;
      // The lantern gallery projects beyond the striped tower below it.
      const towerRadius = row <= 32 ? 6 : 4;
      if (Math.abs(column - LENS_X) <= towerRadius) continue;
      dots[row * COLS + column] = 0xff62422e;
    }
  }
}

function mixResolution(out, source, dots, trail, point, decay) {
  const cx = point?.x ?? -2 * BRUSH_RADIUS;
  const cy = point?.y ?? -2 * BRUSH_RADIUS;
  for (let y = 0; y < ROWS; y++) {
    const dy = y * 2 - cy;
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const p = y * 2 * WIDTH + x * 2;
      const dx = x * 2 - cx;
      const strength = 1.3 - (dx * dx + dy * dy) / (BRUSH_RADIUS * BRUSH_RADIUS);
      trail[i] = Math.max(0, trail[i] - decay, Math.min(1, strength));
      if (trail[i] > bayer(x, y)) {
        out[p] = source[p];
        out[p + 1] = source[p + 1];
        out[p + WIDTH] = source[p + WIDTH];
        out[p + WIDTH + 1] = source[p + WIDTH + 1];
      } else {
        out[p] = out[p + 1] = out[p + WIDTH] = out[p + WIDTH + 1] = dots[i];
      }
    }
  }
}

export function createHarbor(source) {
  if (!(source instanceof Uint32Array) || source.length !== WIDTH * HEIGHT) {
    throw new RangeError(`Expected a ${WIDTH}×${HEIGHT} RGBA illustration`);
  }
  const { coarse, sky, paper } = prepare(source);
  const dots = new Uint32Array(coarse.length);
  const trail = new Float32Array(coarse.length);
  const output = new Uint32Array(source.length);
  let lastTime = 0;
  return {
    // Borrowed display buffer: copy only when a caller needs to retain an older frame.
    frame(time, point) {
      dots.set(coarse);
      drawSky(dots, sky, paper, time);
      drawSunset(dots, time);
      drawBeacon(dots, time);
      drawGulls(dots, time);
      mixResolution(output, source, dots, trail, point, (time - lastTime) / TRAIL_SECONDS);
      lastTime = time;
      return output;
    },
  };
}
