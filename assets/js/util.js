export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Small seeded random generator, so every visitor sees the same simulated data. */
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Button group where one button is pressed at a time. */
export function segment(group, attr, onChange) {
  group.addEventListener('click', e => {
    const b = e.target.closest(`button[${attr}]`);
    if (!b) return;
    press(group, b);
    onChange(b.getAttribute(attr), b);
  });
}
export function press(group, button) {
  $$('button', group).forEach(x => x.setAttribute('aria-pressed', x === button));
}

/** Keep a canvas sharp and redraw it when its box changes size. */
export function fit(canvas, draw) {
  const ctx = canvas.getContext('2d');
  const size = { w: 0, h: 0 };
  const paint = () => { if (size.w && size.h) draw(ctx, size.w, size.h); };
  new ResizeObserver(([e]) => {
    const { width, height } = e.contentRect;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    size.w = width; size.h = height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint();
  }).observe(canvas);
  document.fonts?.ready.then(paint);
  return paint;
}

export function whileVisible(el, on, off) {
  new IntersectionObserver(([e]) => (e.isIntersecting ? on() : off())).observe(el);
}
