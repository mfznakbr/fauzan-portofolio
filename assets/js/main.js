import { $, $$, segment } from './util.js';
import { yard, rail, landings } from './yard.js';

yard($('[data-yard]'));
rail();
landings();

/* Exhibits load just before they are needed. */
const exhibits = [
  ['[data-warehouse]', './warehouse.js'],
  ['[data-yardsim]', './thesis.js'],
  ['[data-attendance]', './attendance.js'],
  ['[data-forest]', './sugarcane.js'],
  ['[data-kompos]', './komposkita.js'],
];
const soon = new IntersectionObserver(entries => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    soon.unobserve(e.target);
    import(e.target._module).then(m => m.default(e.target));
  }
}, { rootMargin: '1200px 0px' });
for (const [sel, mod] of exhibits) {
  const el = $(sel);
  el._module = mod;
  soon.observe(el);
}

/* Certificates */
const certs = $$('[data-certs] li');
segment($('[data-filter]'), 'data-v', v => certs.forEach(li => { li.hidden = v !== 'all' && li.dataset.cat !== v; }));

/* If the portrait file is missing, drop its frame rather than show a broken image. */
const img = $('[data-photo] img');
const noPhoto = () => $('.manifest').classList.add('no-photo');
if (img.complete && !img.naturalWidth) noPhoto(); else img.addEventListener('error', noPhoto);
