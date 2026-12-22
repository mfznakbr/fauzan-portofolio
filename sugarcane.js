import { $, reduced, rng, fit, clamp, css } from './util.js';

/* A small random forest regressor: bootstrap samples, randomised split points, averaged leaves. */
const rand = rng(2026), MAX = 100, GRID = 101;
const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
const truth = x => 38 + 46 * Math.exp(-(((x - 0.62) / 0.27) ** 2)) + 7 * Math.sin(x * 9);   // hidden pattern behind the simulated points

function grow(pts, depth = 0) {
  const mean = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  if (depth >= 5 || pts.length < 5) return mean;
  const xs = pts.map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs);
  let best = null;
  for (let k = 0; k < 5; k++) {
    const cut = lo + rand() * (hi - lo), a = pts.filter(p => p[0] < cut), b = pts.filter(p => p[0] >= cut);
    if (a.length < 2 || b.length < 2) continue;
    const sse = [a, b].reduce((s, g) => { const m = g.reduce((t, p) => t + p[1], 0) / g.length; return s + g.reduce((t, p) => t + (p[1] - m) ** 2, 0); }, 0);
    if (!best || sse < best.sse) best = { sse, cut, a, b };
  }
  return best ? { cut: best.cut, l: grow(best.a, depth + 1), r: grow(best.b, depth + 1) } : mean;
}
const ask = (node, x) => { while (typeof node === 'object') node = x < node.cut ? node.l : node.r; return node; };

export default function init(root) {
  const pts = Array.from({ length: 80 }, () => { const x = rand(); return [x, clamp(truth(x) + gauss() * 9, 5, 105)]; });
  const trees = Array.from({ length: MAX }, () => {
    const t = grow(Array.from(pts, () => pts[Math.floor(rand() * pts.length)]));
    return Array.from({ length: GRID }, (_, i) => ask(t, i / (GRID - 1)));
  });
  /* running averages, so the slider is instant */
  const avg = [Array(GRID).fill(0)];
  trees.forEach((t, n) => avg.push(avg[n].map((v, i) => (v * n + t[i]) / (n + 1))));
  const miss = line => Math.sqrt(line.reduce((s, v, i) => s + (v - truth(i / (GRID - 1))) ** 2, 0) / GRID);

  const slider = $('[data-n]', root), button = $('[data-grow]', root), chart = $('[data-chart]', root), say = $('[data-say]', root);
  let n = 5, at = 62, timer = 0;
  const TOP = 110;

  const paintChart = fit(chart, (g, w, h) => {
    const L = 34, R = 10, T = 22, B = 30, X = x => L + x * (w - L - R), Y = v => T + (1 - v / TOP) * (h - T - B);
    const ink2 = css('--ink-2'), green = css('--green');
    g.clearRect(0, 0, w, h);
    g.font = '500 14px Archivo, sans-serif'; g.fillStyle = ink2; g.textAlign = 'right'; g.textBaseline = 'middle';
    [0, 50, 100].forEach(v => { g.fillText(v, L - 7, Y(v)); g.globalAlpha = .25; g.fillRect(L, Y(v), w - L - R, 1); g.globalAlpha = 1; });
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText('Yield (made-up units)', L, 15);
    g.fillText('Poor', L, h - 8); g.textAlign = 'right'; g.fillText('Plentiful', w - R, h - 8);
    g.textAlign = 'center'; g.fillText('One growing condition', (L + w - R) / 2, h - 8);
    const line = (vals, style, width, alpha) => {
      g.strokeStyle = style; g.lineWidth = width; g.globalAlpha = alpha; g.lineJoin = 'round'; g.beginPath();
      vals.forEach((v, i) => { if (i) g.lineTo(X(i / 100), Y(vals[i - 1])); else g.moveTo(X(0), Y(v)); g.lineTo(X(i / 100), Y(v)); }); g.stroke(); g.globalAlpha = 1;
    };
    pts.forEach(([x, y]) => { g.fillStyle = '#7b8a92'; g.beginPath(); g.arc(X(x), Y(y), 4, 0, 7); g.fill(); });
    for (let i = 0; i < n; i++) line(trees[i], green, 1, clamp(1.6 / Math.sqrt(n), .16, .7));
    line(avg[n], css('--sheet'), 7, 1); line(avg[n], green, 4, 1);
    g.fillStyle = css('--ink'); g.fillRect(X(at / 100) - 1, T, 2, h - T - B);
    g.beginPath(); g.arc(X(at / 100), Y(avg[n][at]), 7, 0, 7); g.fill();
  });

  const paintField = fit($('[data-field]', root), (g, w, h) => {
    const L = 34, R = 10, B = 12, T = 14, Y = v => T + (1 - v / TOP) * (h - T - B);
    g.clearRect(0, 0, w, h);
    const gap = (w - L - R) / Math.max(n, 12), sw = clamp(gap * .42, 2, 13), x0 = L + (w - L - R - gap * n) / 2;
    for (let i = 0; i < n; i++) {
      const x = x0 + gap * (i + .5), top = Y(trees[i][at]), foot = h - B;
      g.fillStyle = css('--green'); g.fillRect(x - sw / 2, top, sw, foot - top);
      g.fillStyle = css('--sheet'); for (let y = foot - 18; y > top + 6; y -= 18) g.fillRect(x - sw / 2, y, sw, 2);   // cane joints
      g.strokeStyle = '#5c9a5f'; g.lineWidth = clamp(sw / 3, 1, 3); g.lineCap = 'round';
      const s = clamp(gap * .75, 5, 24);
      [-1, 1].forEach(d => { g.beginPath(); g.moveTo(x, top + 2); g.quadraticCurveTo(x + d * s * .5, top - s * .45, x + d * s, top + s * .35); g.stroke(); });
    }
    g.fillStyle = css('--ink'); g.fillRect(L, h - B, w - L - R, 3);
    const y = Y(avg[n][at]);
    g.fillStyle = css('--ink'); g.fillRect(L, y - 1.5, w - L - R, 3);
    g.font = '700 14px Archivo, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(Math.round(avg[n][at]), L - 6, y);
  });

  function render() {
    paintChart(); paintField();
    $('[data-n-out]', root).textContent = n;
    const votes = trees.slice(0, n).map(t => t[at]), lo = Math.round(Math.min(...votes)), hi = Math.round(Math.max(...votes)), mean = Math.round(avg[n][at]);
    const off = miss(avg[n]).toFixed(1), solo = trees.reduce((s, t) => s + miss(t), 0) / MAX;
    say.textContent = n === 1
      ? `One tree says ${mean}. It has memorised its own sample, so the line jumps around.`
      : `${n} trees say anything from ${lo} to ${hi} here. Their average is ${mean}. Across the whole chart the forest misses the true pattern by ${off}, where a typical single tree misses by ${solo.toFixed(1)}.`;
    chart.setAttribute('aria-valuenow', at);
    chart.setAttribute('aria-valuetext', `Condition ${at} of 100, forest predicts ${mean}`);
  }
  const set = v => { n = v; slider.value = v; render(); };

  slider.addEventListener('input', () => { clearInterval(timer); set(+slider.value); });
  button.addEventListener('click', () => {
    clearInterval(timer);
    if (reduced.matches) return set(MAX);
    set(1);
    timer = setInterval(() => { set(n + (n < 20 ? 1 : 2) > MAX ? MAX : n + (n < 20 ? 1 : 2)); if (n >= MAX) clearInterval(timer); }, 60);
  });
  const point = e => { const b = chart.getBoundingClientRect(); at = clamp(Math.round((e.clientX - b.left - 34) / (b.width - 44) * 100), 0, 100); render(); };
  chart.addEventListener('pointermove', point);
  chart.addEventListener('pointerdown', point);
  chart.addEventListener('keydown', e => {
    const d = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2, PageUp: 10, PageDown: -10, Home: -100, End: 100 }[e.key];
    if (!d) return;
    e.preventDefault(); at = clamp(at + d, 0, 100); render();
  });
  render();
}
