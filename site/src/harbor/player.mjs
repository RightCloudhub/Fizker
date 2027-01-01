import { createHarbor, imagePoint, WIDTH, HEIGHT } from './pixels.mjs';

const FRAME_MS = 1000 / 24;

class PixelHarbor extends HTMLElement {
  #canvas;
  #image;
  #button;
  #observer;
  #events;
  #reduced = matchMedia('(prefers-reduced-motion: reduce)');
  #visible = false;
  #paused = false;
  #draw;
  #point;
  #pendingPoint;
  #frameId;
  #elapsed = 0;
  #previous;

  connectedCallback() {
    this.#canvas = this.querySelector('canvas');
    this.#image = this.querySelector('img');
    this.#button = this.querySelector('button');
    this.#events = new AbortController();
    const options = { signal: this.#events.signal };
    this.#observer = new IntersectionObserver(([entry]) => {
      this.#visible = entry.isIntersecting;
      this.#sync();
    });
    this.#observer.observe(this);
    this.#image.addEventListener('load', this.#sync, options);
    this.#reduced.addEventListener('change', this.#sync, options);
    document.addEventListener('visibilitychange', this.#sync, options);
    window.addEventListener('pagehide', this.#stop, options);
    window.addEventListener('pageshow', this.#sync, options);
    this.#button.addEventListener('click', this.#toggle, options);
    this.addEventListener('pointermove', this.#move, options);
    this.addEventListener('pointerdown', this.#move, options);
    this.addEventListener('pointerup', event => {
      if (event.pointerType !== 'mouse') this.#point = undefined;
    }, options);
    for (const type of ['pointerleave', 'pointercancel']) {
      this.addEventListener(type, () => { this.#point = undefined; }, options);
    }
  }

  disconnectedCallback() {
    this.#events.abort();
    this.#observer.disconnect();
    this.#visible = false;
    this.#stop();
  }

  #move = event => {
    if (this.#frameId === undefined) return;
    if (event.target.closest('button')) {
      this.#point = undefined;
      return;
    }
    this.#point = { x: event.clientX, y: event.clientY };
    // A tap may start and finish before the next capped animation frame.
    this.#pendingPoint = this.#point;
  };

  #toggle = () => {
    this.#paused = !this.#paused;
    this.#button.setAttribute('aria-pressed', String(this.#paused));
    this.#sync();
  };

  #stop = () => {
    if (this.#frameId !== undefined) cancelAnimationFrame(this.#frameId);
    this.#frameId = this.#previous = this.#point = this.#pendingPoint = undefined;
  };

  #sync = () => {
    if (this.#reduced.matches) {
      this.#stop();
      this.#canvas.hidden = this.#button.hidden = true;
      return;
    }
    if (!this.#visible || document.hidden || !this.#image.naturalWidth) return this.#stop();
    if (!this.#draw) this.#draw = this.#prepare();
    if (!this.#draw) return;
    this.#button.hidden = false;
    if (this.#paused) return this.#stop();
    if (this.#frameId === undefined) this.#frameId = requestAnimationFrame(this.#tick);
  };

  #prepare() {
    const ctx = this.#canvas.getContext('2d');
    if (!ctx) return;
    try {
      ctx.drawImage(this.#image, 0, 0, WIDTH, HEIGHT);
      const source = ctx.getImageData(0, 0, WIDTH, HEIGHT);
      const harbor = createHarbor(new Uint32Array(source.data.buffer));
      const frame = new ImageData(new Uint8ClampedArray(harbor.frame(0).buffer), WIDTH, HEIGHT);
      return () => {
        // The illustration can scroll or resize under a stationary pointer.
        const pointer = this.#point ?? this.#pendingPoint;
        const point = pointer && imagePoint(this.#image.getBoundingClientRect(), pointer.x, pointer.y);
        harbor.frame(this.#elapsed / 1000, point);
        this.#pendingPoint = undefined;
        ctx.putImageData(frame, 0, 0);
      };
    } catch (error) {
      // An image served via a cross-origin redirect may not be readable from Canvas.
      if (error.name !== 'SecurityError') throw error;
      this.#observer.disconnect();
    }
  }

  #tick = now => {
    const delta = this.#previous === undefined ? 0 : now - this.#previous;
    if (this.#previous === undefined || delta >= FRAME_MS) {
      this.#previous = now;
      this.#elapsed += Math.min(delta, 100);
      this.#draw();
      this.#canvas.hidden = false;
    }
    this.#frameId = requestAnimationFrame(this.#tick);
  };
}

customElements.define('pixel-harbor', PixelHarbor);
