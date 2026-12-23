const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const press = (list, i) => list.forEach((b, j) => b.setAttribute('aria-pressed', j === i));

// menu on small screens
const menu = $('#menu');
$('.menu-btn').onclick = () => menu.showModal();
menu.onclick = (e) => { if (e.target.closest('a, button')) menu.close(); };

// hero: one app at a time, and the page takes its color
const hero = $('.hero'), stage = $('.stage'), phones = $$('.phone', stage), picks = $$('.pick button');
const pause = $('.pause');
let on = 0, playing = !still.matches, seen = true, timer;
function show(i) {
  stage.classList.remove('first');
  phones.forEach((p, j) => p.classList.toggle('on', j === i));
  hero.dataset.on = on = i;
  press(picks, i);
}
function tick() {
  clearInterval(timer);
  if (playing && seen) timer = setInterval(() => show((on + 1) % phones.length), 4500);
  pause.lastElementChild.textContent = playing ? 'Pause' : 'Play';
  $('path', pause).setAttribute('d', playing ? 'M1 0h3v10H1zM6 0h3v10H6z' : 'M1 0l9 5-9 5z');
}
picks.forEach((b, i) => b.onclick = () => { playing = false; show(i); tick(); });
pause.hidden = false;
pause.onclick = () => { playing = !playing; tick(); };
new IntersectionObserver(([e]) => { seen = e.isIntersecting; tick(); }).observe(hero);

// Cologne: the season colors the section
const cologne = $('.cologne'), seasons = $$('.seasons button'), names4 = $$('.names button');
const season = (i) => { cologne.dataset.s = i; press(seasons, i); press(names4, i); };
[seasons, names4].forEach((set) => set.forEach((b, i) => b.onclick = () => season(i)));

// EcoMap: scan the item, then drop it in its bin
const bins = $$('.bin[data-b]'), items = $$('.item'), things = $$('.eco .things button'), answer = $('.answer');
const where = ['Yellow bin: cans, cartons and plastic', 'Green bin: glass', 'Blue bin: paper and cardboard', 'Brown bin: food waste'];
let t1, t2;
function sort(i) {
  clearTimeout(t1); clearTimeout(t2);
  press(things, i);
  bins.forEach((b) => b.classList.remove('open'));
  items.forEach((it, j) => { it.classList.remove('drop'); it.classList.toggle('scan', j === i); });
  answer.textContent = 'Scanning…';
  t1 = setTimeout(() => { bins[i].classList.add('open'); answer.textContent = where[i]; }, still.matches ? 0 : 600);
  t2 = setTimeout(() => { items[i].classList.add('drop'); t2 = setTimeout(() => { bins[i].classList.remove('open'); items[i].classList.remove('drop'); }, 900); }, still.matches ? 0 : 1000);
}
things.forEach((b, i) => b.onclick = () => sort(i));
items[0].classList.add('scan');
const eco = new IntersectionObserver(([e]) => { if (e.isIntersecting) { eco.disconnect(); if (answer.textContent.startsWith('Pick')) sort(0); } }, { threshold: .6 });
eco.observe($('.eco .shot'));

// timeline bars draw themselves
const rows = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); rows.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.row').forEach((r) => rows.observe(r));

// scroll: header, letters that part, lines that slide into place, layers at different speeds
const bar = $('.bar'), names = $$('.hero h1 span'), lines = $$('[data-slide]'), layers = $$('[data-y]');
const wide = matchMedia('(min-width: 62rem)');
let queued;
function frame() {
  queued = false;
  const y = scrollY, h = innerHeight;
  bar.classList.toggle('float', y > (wide.matches ? hero.offsetHeight - 90 : 40));
  if (still.matches) return;
  if (y < h * 1.2) {
    names.forEach((n) => n.style.transform = wide.matches ? `translateX(${n.dataset.x * y * .12}px)` : '');
    stage.style.transform = wide.matches ? `translateY(${y * -.1}px)` : '';
  }
  const all = lines.map((l) => l.offsetParent.getBoundingClientRect().top + l.offsetTop);
  lines.forEach((l, i) => { const p = Math.max(0, Math.min(1, (all[i] - h * .45) / (h * .55))); l.style.transform = `translateX(${l.dataset.slide * p * p * innerWidth * .5}px)`; });
  const boxes = layers.map((l) => l.parentElement.getBoundingClientRect());
  layers.forEach((l, i) => { const b = boxes[i]; if (b.top < h && b.bottom > 0) { const p = Math.max(0, b.top - h * .22) / h; l.style.transform = `translateY(${l.dataset.y * p * h * 1.6}px)`; } });
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();
