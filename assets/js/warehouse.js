import { $, $$, segment } from './util.js';

/* Example data only. One item, one delivery of 40 units, four moments. */
const MOMENTS = [
  { floor: 120, sap: 120, sheet: 120, dept: 120, book: 120,
    truth: '120 units. Nothing has arrived yet.',
    why: 'Every record was checked last week, so for now they agree.' },
  { floor: 160, sap: 120, sheet: 120, dept: 120, book: 160,
    truth: '160 units. 40 of them came off the truck today.',
    why: 'The goods are inside, but the vendor contract is not complete, so SAP can’t take the entry. Only the manual book has the delivery.' },
  { floor: 160, sap: 120, sheet: 160, dept: 120, book: 160,
    truth: '160 units, the same as yesterday.',
    why: 'Someone copied the book into the spreadsheet. SAP is still waiting for the contract.' },
  { floor: 160, sap: 160, sheet: 160, dept: 160, book: 160,
    truth: '160 units.',
    why: 'The contract is done and SAP can accept the goods. The records agree again, until the next truck.' },
];
const COUNTS = ['sap', 'sheet', 'dept', 'book'];

export default function init(root) {
  const recs = $$('.rec', root), crates = $('[data-crates]', root), verdict = $('[data-verdict]', root), one = $('[data-one]', root);
  const opened = new Set();
  let t = 1, mode = 'today';

  for (let i = 0; i < 16; i++) crates.append(document.createElement('i'));
  /* fill the pile from the floor up */
  const boxes = [...crates.children].reverse();

  function render() {
    const m = MOMENTS[t];
    boxes.forEach((b, i) => {
      b.classList.toggle('off', i * 10 >= m.floor);
      b.classList.toggle('new', i >= 12 && t < 3);
    });
    $('[data-truth]', root).textContent = m.truth;
    $('[data-why]', root).textContent = m.why;
    $('[data-ask]', root).textContent = mode === 'today'
      ? 'A department asks how many units are in stock. Open a record to check.'
      : 'The same question, answered from one place.';

    for (const r of recs) {
      const key = r.dataset.r, open = opened.has(key), out = $('.rec__out', r);
      r.setAttribute('aria-expanded', open);
      if (!open) { out.textContent = ''; continue; }
      if (key === 'form') { out.textContent = 'Asks for 20 units. It says what someone wants, not what is there.'; continue; }
      const gap = m.floor - m[key];
      out.innerHTML = `<strong>${m[key]}</strong>${gap ? `${gap} short of the floor` : 'Matches the floor'}`;
    }

    one.hidden = mode === 'today';
    if (mode === 'proposed') {
      const waiting = m.floor - m.sap;
      one.innerHTML = `<strong>${m.floor}</strong><ul><li>${m.sap} entered in SAP</li>${
        waiting ? `<li class="wait">${waiting} in the building, waiting for the vendor contract</li>` : ''}</ul>
        <p>Fed by SAP, both sets of spreadsheets, AU-58 forms and the manual book.</p>`;
    }
    verdict.textContent = mode === 'proposed' ? oneVerdict(m) : manyVerdict(m);
  }

  function manyVerdict(m) {
    const n = opened.size;
    if (!n) return '';
    const answers = [...new Set(COUNTS.filter(k => opened.has(k)).map(k => m[k]))].sort((a, b) => b - a);
    const checked = `${n} of 5 checked.`;
    if (n < 5) {
      if (answers.length > 1) return `${checked} Two answers so far: ${answers.join(' and ')}. Which one do you tell them?`;
      return `${checked} ${n === 1 ? 'Would you trust it, or check another?' : 'They agree so far. Keep going?'}`;
    }
    return answers.length > 1
      ? `Five lookups, two answers: ${answers.join(' and ')}. The only way to be sure is to walk to the warehouse. Now switch to one view.`
      : 'Five lookups to confirm one number. Try the moment the goods are unloaded.';
  }
  function oneVerdict(m) {
    return m.floor > m.sap
      ? 'One lookup. It gives the count and explains why SAP shows less, so nobody has to go and look.'
      : 'One lookup, one number.';
  }

  $('[data-records]', root).addEventListener('click', e => {
    const r = e.target.closest('.rec');
    if (!r) return;
    const key = r.dataset.r;
    opened.has(key) ? opened.delete(key) : opened.add(key);
    render();
  });
  $('[data-steps]', root).addEventListener('change', e => { t = +e.target.value; render(); });
  segment($('.seg', root), 'data-mode', v => { mode = v; root.dataset.mode = v; render(); });
  render();

  /* maturity ladder sits below the stage */
  const ladder = $('[data-ladder]');
  segment($('.ladder__steps', ladder), 'data-say', v => { $('[data-ladder-say]', ladder).textContent = v; });
}
