import { $, $$, reduced, rng } from './util.js';

/* Sample data: 100 invented IDs over 5 days, a few scans missing. Only 42 IDs belong in the recap. */
const EVERYONE = 100, PEOPLE = 42, DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], STEPS = PEOPLE * 2 + 1;
const FIRST = 'Step 0 of 85. At about 50 minutes per update, each person takes a little over a minute.';

export default function init(root) {
  const raw = $('[data-raw]', root), grid = $('[data-grid]', root), steps = $$('[data-steps] li', root);
  const manual = $('[data-manual]', root), paste = $('[data-paste]', root), reset = $('[data-reset]', root);
  const clock = $('[data-clock]', root), total = $('[data-total]', root), title = $('[data-raw-title]', root);
  const rand = rng(42), time = (h, spread) => { const m = Math.floor(rand() * spread); return `${h}:${String(m).padStart(2, '0')}`; };

  /* the employee list: which of the 100 IDs to recap */
  const list = [...Array(EVERYONE).keys()].map(n => [rand(), n + 101]).sort((a, b) => a[0] - b[0]).slice(0, PEOPLE).map(x => x[1]).sort((a, b) => a - b);
  const id = p => list[p];

  const rows = [];
  for (const day of DAYS) for (let n = 101; n < 101 + EVERYONE; n++) {
    if (rand() < 0.045) continue;
    rows.push({ n, p: list.indexOf(n), day, in: '0' + time(7, 28), out: time(16, 40), gone: false });
  }
  let step = 0, auto = false, timer = 0;

  for (let p = 0; p < PEOPLE; p++) grid.append(document.createElement('i'));
  const cells = [...grid.children];
  const days = p => rows.reduce((n, r) => n + (r.p === p && !r.gone ? 1 : 0), 0);   // the whole "formula"

  function table(filter = null) {
    title.textContent = filter === null ? `Fingerprint export, ${rows.length} rows` : `Export filtered to ID ${id(filter)}`;
    raw.innerHTML = rows.map((r, i) => (filter !== null && r.p !== filter) ? '' :
      `<tr class="${r.gone ? 'gone' : ''}"><td>${auto
        ? `<button type="button" data-row="${i}" aria-pressed="${r.gone}" aria-label="ID ${r.n}, ${r.day}: ${r.gone ? 'restore' : 'remove'} scan">${r.n}</button>` : r.n
      }</td><td>${r.day}</td><td>${r.in}</td><td>${r.out}</td></tr>`).join('');
  }
  function fill(p) {
    const n = days(p), c = cells[p];
    c.textContent = n; c.classList.add('done'); c.classList.toggle('short', n < 5);
  }
  function summary(done) {
    const full = cells.filter((c, p) => c.textContent && days(p) === 5).length;
    total.textContent = done < PEOPLE ? `${done} of ${PEOPLE} employees done` : `All ${PEOPLE} done. ${full} present every day, ${PEOPLE - full} with a day missing (dark).`;
  }
  const mins = s => s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min ${s % 60} s`;

  function render() {
    const p = Math.floor(step / 2), last = step === STEPS - 1, part = last ? 2 : step % 2;
    steps.forEach((li, i) => li.classList.toggle('now', !auto && step < STEPS && i === part));
    cells.forEach((c, i) => c.classList.toggle('now', !auto && i === p));
    if (step < STEPS) manual.textContent = last ? 'Fix the formula ranges' : part ? `Copy ${days(p)} rows` : `Filter ID ${id(p)}`;
    manual.hidden = auto; reset.hidden = !auto && !step;
    paste.textContent = step && !auto ? 'Give up, paste it all' : 'Paste the whole export';
    paste.hidden = auto;
  }

  manual.addEventListener('click', () => {
    if (step >= STEPS) return;
    const p = Math.floor(step / 2);
    if (p < PEOPLE) { if (step % 2) { fill(p); table(); } else table(p); }
    step++;
    summary(Math.min(PEOPLE, Math.floor(step / 2)));
    const spent = Math.round(step * 3000 / STEPS), left = PEOPLE - Math.floor(step / 2);
    clock.textContent = step === STEPS
      ? 'You did all 85 steps. In real life that was about 50 minutes, every update.'
      : `Step ${step} of ${STEPS}. In real time that is about ${mins(spent)}, with ${left} ${left === 1 ? 'person' : 'people'} left.`;
    if (step === STEPS) manual.hidden = true;
    render();
    if (step === STEPS) manual.disabled = true;
  });

  paste.addEventListener('click', () => {
    auto = true; clearTimeout(timer);
    table();
    cells.forEach((c, p) => setTimeout(() => auto && fill(p), reduced.matches ? 0 : p * 14));
    timer = setTimeout(() => summary(PEOPLE), reduced.matches ? 0 : 640);
    clock.textContent = 'One paste. The sheet found the 42 it needs among 100 people and counted them. In real life, about 1 minute. Now pick any ID in the export to remove that scan, and watch the recap correct itself.';
    render();
    reset.focus({ preventScroll: true });
  });

  raw.addEventListener('click', e => {
    const b = e.target.closest('[data-row]');
    if (!b) return;
    const r = rows[b.dataset.row]; r.gone = !r.gone;
    b.setAttribute('aria-pressed', r.gone);
    b.setAttribute('aria-label', `ID ${r.n}, ${r.day}: ${r.gone ? 'restore' : 'remove'} scan`);
    b.closest('tr').classList.toggle('gone', r.gone);
    if (r.p < 0) { clock.textContent = `ID ${r.n} isn’t on the employee list, so the recap doesn’t change. Try one of these: ${id(0)}, ${id(1)} or ${id(2)}.`; return; }
    fill(r.p); summary(PEOPLE);
    const c = cells[r.p]; c.classList.add('hit'); setTimeout(() => c.classList.remove('hit'), 260);
    clock.textContent = `ID ${r.n}, ${r.day} ${r.gone ? 'removed' : 'restored'}. The recap now counts ${days(r.p)} of 5 days.`;
  });

  reset.addEventListener('click', () => {
    auto = false; step = 0; clearTimeout(timer); manual.disabled = false;
    rows.forEach(r => { r.gone = false; });
    cells.forEach(c => { c.textContent = ''; c.className = ''; });
    clock.textContent = FIRST;
    table(); summary(0); render(); manual.focus({ preventScroll: true });
  });

  const fifty = $('[data-fifty]');
  for (let i = 0; i < 50; i++) fifty.append(document.createElement('i'));
  table(); summary(0); render();
}
