import { $, $$, reduced, clamp } from './util.js';

const LIFT = 30;
const wait = ms => new Promise(r => setTimeout(r, reduced.matches ? 0 : ms));

/** The hero crane: travels to a container, lowers the spreader, lifts the box. */
export function yard(root) {
  const inner = $('.yard__in', root), crane = $('.crane', root);
  const hoist = $('[data-hoist]', root), drop = $('[data-drop]', root), trolley = $('[data-trolley-y]', root);
  const cans = $$('.can', root);
  const wide = matchMedia('(min-width:900px)');
  let held = null, job = 0;

  const place = (can, lift) => {
    const c = crane.getBoundingClientRect(), s = can.parentElement.getBoundingClientRect();
    const x = s.left + s.width / 2 - c.left;
    crane.style.setProperty('--w', `${s.width}px`);
    hoist.style.transform = trolley.style.transform = `translateX(${x}px)`;
    return s.top - c.top - 18 - lift;           // cable length below the beam
  };
  const cable = y => { drop.style.transform = `translateY(${y}px)`; };

  async function fetch(can) {
    if (!wide.matches || can === held) return;
    const id = ++job;
    if (held) { held.classList.remove('is-up'); held = null; }
    cable(46);
    place(can, 0); held = can;
    await wait(380); if (id !== job) return;
    cable(place(can, 0));
    await wait(330); if (id !== job) return;
    can.classList.add('is-up');
    cable(place(can, LIFT));
  }

  cans.forEach(can => {
    can.addEventListener('pointerenter', e => e.pointerType === 'mouse' && fetch(can));
    can.addEventListener('focus', () => fetch(can));
  });

  const settle = () => {
    if (!wide.matches) {
      job++; cans.forEach(c => c.classList.remove('is-up')); held = null;
      [hoist, drop, trolley].forEach(el => { el.style.transform = ''; });
      return;
    }
    const can = held || cans[0];
    can.classList.add('is-up'); held = can;
    cable(place(can, LIFT));
  };
  new ResizeObserver(settle).observe(inner);

  /* start parked, then pick up the first box once the yard is stacked */
  if (wide.matches && !reduced.matches) {
    cans[0].classList.remove('is-up'); held = null;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      job++; held = null; cans.forEach(c => c.classList.remove('is-up'));
      place(cans[2], 0); cable(46);
      const id = job;
      setTimeout(() => { if (id === job) fetch(cans[0]); }, 1500);
    }));
  }
}

/** The bar under the menu: its trolley shows how far down the page you are. */
export function rail() {
  const beam = $('.rail__beam'), box = $('[data-trolley]');
  let queued = false;
  const move = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    box.style.transform = `translateX(${clamp(scrollY / max, 0, 1) * (beam.clientWidth - box.offsetWidth)}px)`;
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(move); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  move();

  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) box.style.setProperty('--now', e.target.dataset.hue ? `var(--${e.target.dataset.hue})` : '');
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('main > *').forEach(s => seen.observe(s));
}

/** Each project’s container is set down as it comes into view. */
export function landings() {
  if (reduced.matches) return;
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.firstElementChild.classList.remove('will-land'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -18% 0px' });
  $$('.box').forEach(b => {
    const top = b.getBoundingClientRect().top;
    if (top < innerHeight) return;
    b.classList.add('will-land');
    io.observe(b.parentElement);
  });
}
