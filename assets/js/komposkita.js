import { $, $$ } from './util.js';

/* Drawings on a plain ground. Colours are chosen so pairs get confused at low resolution. */
const bg = c => `<rect width="100" height="100" fill="${c}"/>`;
const ITEMS = [
  { name: 'A banana peel', yes: true, fact: 'Soft and wet, so it breaks down quickly.',
    art: bg('#cfdde2') + '<g stroke="#8a6a12" stroke-width="1.5" stroke-linejoin="round"><path d="M50 20C40 28 40 42 34 54 28 68 18 74 8 76c10 8 26 4 34-10 4-8 6-14 8-20z" fill="#f0c02e"/><path d="M50 20c10 8 10 22 16 34 6 14 16 20 26 22-10 8-26 4-34-10-4-8-6-14-8-20z" fill="#e3ad1c"/><path d="M46 26c-4 18-6 40 2 62 10-20 10-44 6-62z" fill="#fbe38c"/><path d="M45 12h9l1 14H44z" fill="#6b4d12"/></g>' },
  { name: 'A yellow tin can', yes: false, fact: 'Metal never becomes compost. Rinse it and recycle it.',
    art: bg('#cfdde2') + '<path d="M27 22v58c0 6 46 6 46 0V22z" fill="#aab4b8"/><path d="M27 32v38c0 6 46 6 46 0V32c0 6-46 6-46 0z" fill="#efb92a"/><ellipse cx="50" cy="22" rx="23" ry="6" fill="#dfe6e8" stroke="#7f8c91" stroke-width="1.5"/><path d="M27 46c0 6 46 6 46 0v10c0 6-46 6-46 0z" fill="#b5432b"/><circle cx="50" cy="22" r="3" fill="#7f8c91"/>' },
  { name: 'A dry leaf', yes: true, fact: 'Dry leaves balance out wet kitchen scraps.',
    art: bg('#e6e2d6') + '<path d="M50 8c26 14 32 42 0 76C18 50 24 22 50 8z" fill="#8a5a2b"/><path d="M50 16v78M50 34l14-10M50 34L36 24M50 48l18-12M50 48L32 36M50 62l14-10M50 62L36 52" stroke="#5a3715" stroke-width="2.4" fill="none" stroke-linecap="round"/>' },
  { name: 'A brown glass bottle', yes: false, fact: 'Glass doesn’t break down. It can be recycled over and over, though.',
    art: bg('#e6e2d6') + '<path d="M43 8h14v20c0 8 12 10 12 24v36c0 4-2 6-6 6H37c-4 0-6-2-6-6V52c0-14 12-16 12-24z" fill="#7a4a20"/><path d="M41 6h18v8H41z" fill="#c9ced0"/><path d="M31 58h38v22H31z" fill="#e8dcc0"/><path d="M37 50v40" stroke="#a87440" stroke-width="3" stroke-linecap="round"/>' },
  { name: 'Eggshell', yes: true, fact: 'It is slow, but it breaks down. Crush it first to help.',
    art: bg('#93a9a2') + '<path d="M18 52l10-8 8 8 8-10 10 10 8-9 10 9 10-6c2 22-12 40-32 40S16 74 18 52z" fill="#f2e6d5"/><path d="M18 52l10-8 8 8 8-10 10 10 8-9 10 9 10-6c-8 14-56 16-64 6z" fill="#d6c3a8"/><path d="M58 28l8-10 12 4 6 14-10 2-6-4-8 4z" fill="#f2e6d5"/>' },
  { name: 'A white plastic bag', yes: false, fact: 'Ordinary plastic only breaks into smaller pieces of plastic.',
    art: bg('#93a9a2') + '<path d="M24 34h52l8 56c-20 6-48 6-68 0z" fill="#f1f1ec"/><path d="M30 36V16c0-6 10-6 10 0v18M60 34V16c0-6 10-6 10 0v20" fill="none" stroke="#f1f1ec" stroke-width="7"/><path d="M34 46l-4 38M50 44v44M66 46l4 38" stroke="#c9ccc4" stroke-width="2.5" fill="none"/>' },
];
const ORDER = [1, 2, 5, 0, 3, 4], SIZES = [5, 8, 12, 18, 30];

export default function init(root) {
  const canvas = $('[data-px]', root), g = canvas.getContext('2d'), q = $('[data-q]', root), count = $('[data-count]', root);
  const btn = Object.fromEntries($$('[data-btns] button', root).map(b => [b.dataset.a, b])), score = $$('[data-score] li', root);
  const small = document.createElement('canvas'), sg = small.getContext('2d', { willReadFrequently: true });
  const imgs = ITEMS.map(it => Object.assign(new Image(), { src: 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 100 100">${it.art}</svg>`) }));
  let round = 0, level = 0, right = 0, used = 0, over = false;
  const S = canvas.width;

  async function draw(sharp) {
    const at = round, img = imgs[ORDER[round]];
    await img.decode().catch(() => {});
    if (at !== round) return;
    if (sharp) { g.drawImage(img, 0, 0, S, S); return; }
    const n = SIZES[level], c = S / n;
    small.width = small.height = S; sg.drawImage(img, 0, 0, S, S);
    const d = sg.getImageData(0, 0, S, S).data;
    g.fillStyle = '#f8fbfb'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {   // average each square, like shrinking a photo
      let r = 0, gr = 0, b = 0, k = 0;
      for (let j = Math.floor(y * c); j < (y + 1) * c; j += 3) for (let i = Math.floor(x * c); i < (x + 1) * c; i += 3) {
        const o = (j * S + i) * 4; r += d[o]; gr += d[o + 1]; b += d[o + 2]; k++;
      }
      g.fillStyle = `rgb(${r / k} ${gr / k} ${b / k})`;
      const p = n > 14 ? .5 : 1.5;
      g.fillRect(x * c + p, y * c + p, c - p * 2, c - p * 2);
    }
  }
  const buttons = (...on) => Object.entries(btn).forEach(([k, b]) => { b.hidden = !on.includes(k); });

  function start() {
    level = 0; over = false;
    count.textContent = `Item ${round + 1} of 6, ${SIZES[0] ** 2} squares`;
    q.textContent = 'Is this compostable?';
    canvas.setAttribute('aria-label', 'A blurred picture made of coloured squares');
    btn.sharp.disabled = false;
    buttons('yes', 'no', 'sharp'); draw();
  }
  function answer(yes) {
    const it = ITEMS[ORDER[round]], ok = yes === it.yes;
    if (ok) right++;
    used += SIZES[level] ** 2;
    score[round].classList.toggle('ok', ok); score[round].textContent = ok ? '✓' : '×';
    q.textContent = `${ok ? 'Right.' : 'Not quite.'} ${it.name}, seen in ${SIZES[level] ** 2} squares. ${it.fact}`;
    canvas.setAttribute('aria-label', it.name);
    draw(true);
    btn.next.textContent = round === 5 ? 'See my result' : 'Next item';
    buttons('next'); btn.next.focus({ preventScroll: true });
  }
  function finish() {
    over = true;
    count.textContent = 'Finished';
    q.textContent = `You sorted ${right} of 6, using about ${Math.round(used / 6)} squares each. The can and the banana share a colour, and so do the leaf and the bottle. That is the kind of mix-up a model needs thousands of examples to get past.`;
    btn.next.textContent = 'Play again';
  }
  btn.yes.addEventListener('click', () => answer(true));
  btn.no.addEventListener('click', () => answer(false));
  btn.sharp.addEventListener('click', () => {
    level++;
    count.textContent = `Item ${round + 1} of 6, ${SIZES[level] ** 2} squares`;
    if (level === SIZES.length - 1) { btn.sharp.disabled = true; btn.yes.focus({ preventScroll: true }); }
    draw();
  });
  btn.next.addEventListener('click', () => {
    if (over) { round = right = used = 0; score.forEach(s => { s.className = ''; s.textContent = ''; }); start(); btn.yes.focus({ preventScroll: true }); return; }
    if (round === 5) return finish();
    round++; start(); btn.yes.focus({ preventScroll: true });
  });

  const teams = $('[data-teams]');
  for (let i = 0; i < 398; i++) { const t = document.createElement('i'); if (i < 20) t.className = 'us'; teams.append(t); }
  start();
}
