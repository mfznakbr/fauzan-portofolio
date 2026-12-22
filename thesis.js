import { $, reduced, fit, whileVisible, segment, rng, clamp, css } from './util.js';

const SLOTS = 160, START = { dwell: 6, vol: 24 }, GOAL = 60, DAYS = 30, DAY_MS = 900;
/* one hue, light to dark: how long a container has been here */
const AGES = ['#a9cdf0', '#73abe2', '#3f86cc', '#1f62a8'];

export default function init(root) {
  sim(root);
  squares();
  checks($('[data-checks]'));
}

function sim(root) {
  const dwellIn = $('[data-dwell]', root), volIn = $('[data-vol]', root), say = $('[data-say]', root), play = $('[data-play]', root);
  const rand = rng(11);
  let dwell = START.dwell, vol = START.vol, queue = 0, owed = 0, sample = 0;
  let slots, hist, frame = 0, last = 0, visible = false, paused = reduced.matches;

  const box = age => ({ age, rate: 0.8 + rand() * 0.4, days: 0, a: 1 });
  function steady() {
    /* boxes in the yard = arrivals per day x days each one stays */
    const want = Math.min(SLOTS, Math.round(vol * dwell));
    const order = [...Array(SLOTS).keys()].sort(() => rand() - 0.5);
    slots = Array(SLOTS).fill(null);
    order.slice(0, want).forEach(i => { const p = rand(); slots[i] = box(p); slots[i].days = p * dwell; });
    queue = 0;
  }
  const occ = () => slots.reduce((n, s) => n + (s && !s.leaving ? 1 : 0), 0) / SLOTS * 100;

  steady();
  hist = Array(DAYS * 4).fill(occ());

  function step(days) {
    slots.forEach((s, i) => {
      if (!s) return;
      s.a = clamp(s.a + (s.leaving ? -days * 5 : days * 5), 0, 1);
      if (s.leaving && !s.a) { slots[i] = null; return; }
      s.age += days / dwell * s.rate; s.days += days;
      if (s.age >= 1) s.leaving = true;
    });
    owed += vol * days;
    while (owed >= 1) { owed--; queue++; }
    const free = slots.flatMap((s, i) => (s ? [] : [i]));
    while (queue > 0 && free.length) {
      const i = free.splice(Math.floor(rand() * free.length), 1)[0];
      slots[i] = { ...box(0), a: 0 };
      queue--;
    }
    queue = Math.min(queue, 400);
    sample += days;
    if (sample >= 0.25) { sample = 0; hist.push(occ()); hist.shift(); }
  }

  const paintYard = fit($('[data-canvas]', root), (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cols = w > h ? 20 : 10, rows = SLOTS / cols, block = 5, tier = 4;
    const pad = 18, lane = w > 560 ? 26 : 16, foot = w > 440 ? 60 : 100;
    const cw = (w - pad * 2 - lane * (cols / block - 1)) / cols;
    const ch = (h - pad - foot - lane * (rows / tier - 1)) / rows;
    slots.forEach((s, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const x = pad + c * cw + Math.floor(c / block) * lane, y = pad + r * ch + Math.floor(r / tier) * lane;
      g.strokeStyle = 'rgb(255 255 255/.24)'; g.lineWidth = 1;
      g.strokeRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
      if (!s) return;
      g.globalAlpha = s.a;
      g.fillStyle = AGES[clamp(Math.floor(s.days / 2), 0, 3)];
      const k = 0.6 + s.a * 0.4;
      g.fillRect(x + cw / 2 - (cw - 3) / 2 * k, y + ch / 2 - (ch - 3) / 2 * k, (cw - 3) * k, (ch - 3) * k);
      g.globalAlpha = 1;
    });
    /* legend */
    g.font = '600 14px Archivo, sans-serif'; g.textBaseline = 'middle';
    let x = pad; const y = h - foot + 26;
    g.fillStyle = '#fff'; g.fillText('Days here', x, y); x += g.measureText('Days here').width + 12;
    ['0–2', '2–4', '4–6', '6+'].forEach((t, i) => {
      g.fillStyle = AGES[i]; g.fillRect(x, y - 7, 18, 14); x += 23;
      g.fillStyle = '#fff'; g.fillText(t, x, y); x += g.measureText(t).width + 12;
    });
  });

  const paintHist = fit($('[data-hist]', root), (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const ink = css('--ink'), L = 40, R = 4, T = 8, B = 22, X = i => L + i / (hist.length - 1) * (w - L - R), Y = v => T + (1 - v / 100) * (h - T - B);
    g.font = '500 13px Archivo, sans-serif'; g.textBaseline = 'middle'; g.fillStyle = css('--ink-2');
    [0, 100].forEach(v => {
      g.fillText(v + '%', 0, Y(v)); g.globalAlpha = .3; g.fillRect(L, Y(v), w - L - R, 1); g.globalAlpha = 1;
    });
    g.fillText('60%', 0, Y(GOAL));
    g.strokeStyle = ink; g.lineWidth = 1.5; g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(L, Y(GOAL)); g.lineTo(w - R, Y(GOAL)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = css('--blue'); g.lineWidth = 2.5; g.lineJoin = 'round'; g.beginPath();
    hist.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.stroke();
    g.textBaseline = 'alphabetic';
    g.fillText('Last 30 days', L, h - 3); const n = 'Now'; g.fillText(n, w - R - g.measureText(n).width, h - 3);
  });

  function render() {
    paintYard(); paintHist();
    $('[data-occ]', root).textContent = Math.round(occ()) + '%';
  }

  function message() {
    const expect = Math.min(100, vol * dwell / SLOTS * 100);
    if (vol * dwell > SLOTS * 1.02) return 'More is arriving than the yard can hold. New containers are waiting outside the gate.';
    if (expect < GOAL && vol >= START.vol) return 'Done. The same volume moves through a much emptier yard. This is why I’d watch dwelling time first.';
    if (expect < GOAL) return 'That works, but only by turning cargo away. Put arrivals back to 24 and try it with dwelling time.';
    if (dwell === START.dwell && vol === START.vol) return 'Shippers decide how much arrives, so leave that alone. Can you get the yard under 60% using only dwelling time?';
    if (vol !== START.vol && dwell === START.dwell) return 'Arrivals do change it. In a real port you rarely get to choose them, though. Try the other slider.';
    return `Heading for about ${Math.round(expect)}% full. You need under 60%.`;
  }
  const shown = v => `${v} day${v === 1 ? '' : 's'}`;
  function change() {
    dwell = +dwellIn.value; vol = +volIn.value;
    $('[data-dwell-out]', root).textContent = shown(dwell); dwellIn.setAttribute('aria-valuetext', shown(dwell));
    $('[data-vol-out]', root).textContent = vol; volIn.setAttribute('aria-valuetext', `${vol} containers per day`);
    say.textContent = message();
    if (paused) { steady(); hist.push(occ()); hist.shift(); render(); }   // no animation: jump to the settled state
  }
  dwellIn.addEventListener('input', change);
  volIn.addEventListener('input', change);

  function loop(now) {
    const dt = Math.min(now - last, 60); last = now;
    step(dt / DAY_MS);
    render();
    frame = requestAnimationFrame(loop);
  }
  function run() {
    cancelAnimationFrame(frame); frame = 0;
    play.textContent = paused ? 'Play' : 'Pause';
    if (visible && !paused) { last = performance.now(); frame = requestAnimationFrame(loop); }
  }
  play.removeAttribute('aria-pressed');
  play.addEventListener('click', () => { paused = !paused; run(); });
  whileVisible(root, () => { visible = true; run(); }, () => { visible = false; run(); });
  render();
}

function squares() {
  const g = $('[data-r2]');
  for (let i = 0; i < 100; i++) { const s = document.createElement('i'); if (i >= 80) s.className = 'no'; g.append(s); }
}

/* Four small sketches. Each has a healthy and a troubled arrangement of the same marks. */
function checks(root) {
  const W = 200, H = 130, r = rng(5);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const dots = (n, ok, bad) => ({ kind: 'dots', ok: Array.from({ length: n }, (_, i) => ok(i, n)), bad: Array.from({ length: n }, (_, i) => bad(i, n)) });
  const X = (i, n) => 16 + i / (n - 1) * (W - 32), noise = Array.from({ length: 40 }, () => clamp(gauss(), -2.1, 2.1));
  const bell = [5, 14, 32, 58, 82, 92, 80, 56, 30, 13, 5], skew = [92, 74, 50, 33, 22, 15, 10, 7, 5, 4, 3];
  const list = [
    { name: 'Normality', ok: 'The model’s misses pile up around zero in a bell shape.', bad: 'The misses lean to one side, so the significance tests can’t be trusted.',
      plot: { kind: 'bars', ok: bell, bad: skew } },
    { name: 'Heteroskedasticity', ok: 'Misses are about the same size everywhere.', bad: 'Misses fan out, so the model is far less sure at one end.',
      plot: dots(40, (i, n) => [X(i, n), 65 + noise[i] * 17], (i, n) => [X(i, n), 65 + noise[i] * (3 + i / n * 27)]) },
    { name: 'Autocorrelation', ok: 'One month’s miss says nothing about the next.', bad: 'Misses come in waves, so each month repeats the last one’s error.',
      plot: dots(30, (i, n) => [X(i, n), 65 + noise[(i * 17 + 9) % 40] * 17], (i, n) => [X(i, n), 65 + Math.sin(i / n * Math.PI * 4) * 38 + noise[i] * 3]) },
    { name: 'Multicollinearity', ok: 'The two factors vary separately, so each effect can be told apart.', bad: 'The two factors move together, so there is no telling which one matters.',
      plot: dots(36, i => [100 + noise[i] * 38, 65 + noise[(i * 11 + 5) % 40] * 23], i => [100 + noise[i] * 38, 65 - noise[i] * 23 + noise[(i * 11 + 5) % 40] * 3]) },
  ];
  const set = $('[data-check-set]', root);
  set.innerHTML = list.map(c => {
    const marks = c.plot.kind === 'bars'
      ? c.plot.ok.map((_, i) => `<rect x="${14 + i * 16}" y="0" width="13" height="1"/>`).join('')
      : c.plot.ok.map(() => '<circle r="3.2"/>').join('');
    const base = c.plot.kind === 'bars' ? 116 : 65;
    const axis = c.name === 'Multicollinearity' ? '' : `<path d="M10 ${base}H190" stroke="currentColor" stroke-opacity=".35"/>`;
    return `<div><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${axis}<g fill="var(--blue)">${marks}</g></svg><h4>${c.name}</h4><p></p></div>`;
  }).join('');
  const show = v => list.forEach((c, k) => {
    const cell = set.children[k];
    $('p', cell).textContent = c[v];
    [...cell.querySelectorAll('rect,circle')].forEach((m, i) => {
      const p = c.plot[v][i];
      m.style.transform = c.plot.kind === 'bars' ? `translateY(${116 - p}px) scaleY(${p})` : `translate(${p[0]}px,${p[1]}px)`;
    });
  });
  show('ok');
  segment($('.seg', root), 'data-v', show);
}
