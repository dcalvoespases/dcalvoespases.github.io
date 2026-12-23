const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const fade = (set, i) => set.forEach((f, j) => f.classList.toggle('on', j === i));
const press = (list, i) => list.forEach((b, j) => b.setAttribute('aria-pressed', j === i));

// menu on small screens
const menu = $('#menu');
$('.menu-btn').onclick = () => menu.showModal();
menu.onclick = (e) => { if (e.target.closest('a, button')) menu.close(); };

// hero: one app at a time, and the page takes its color
const hero = $('.hero'), stage = $('.stage'), phones = $$('.phone', stage), picks = $$('.pick button');
const pause = $('.pause'), fields = $$('.hero .fields i');
let on = 0, playing = !still.matches, seen = true, timer;
function show(i) {
  if (stage.classList.contains('first')) { stage.classList.remove('first'); stage.getBoundingClientRect(); } // settle the entrance first, or the first phone would vanish instead of sliding out
  phones.forEach((p, j) => p.classList.toggle('on', j === i));
  fade(fields, on = i);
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
const tints = $$('.fields i', cologne);
const season = (i) => { seasons.forEach((b, j) => b.style.setProperty('--z', 4 - Math.abs(i - j))); fade(tints, i); press(seasons, i); press(names4, i); };
[seasons, names4].forEach((set) => set.forEach((b, i) => b.onclick = () => season(i)));

// EcoMap: scan the item, then drop it in its bin
const bins = $$('.bin[data-b]'), items = $$('.item'), things = $$('.things button'), cams = $$('.cam img'), answer = $('.answer');
const where = ['Yellow bin: cans, cartons and plastic', 'Green bin: glass', 'Blue bin: paper and cardboard', 'Brown bin: food waste'];
let t1, t2;
function sort(i) {
  clearTimeout(t1); clearTimeout(t2);
  press(things, i); fade(cams, i); // the camera sees the same item
  bins.forEach((b) => b.classList.remove('open'));
  items.forEach((it) => { it.className.baseVal = 'item back'; });
  items[i].getBoundingClientRect(); // start from the middle, not from the last bin
  items[i].className.baseVal = 'item scan';
  answer.textContent = 'Scanning…';
  t1 = setTimeout(() => { bins[i].classList.add('open'); answer.textContent = where[i]; }, still.matches ? 0 : 600);
  t2 = setTimeout(() => { items[i].classList.add('drop'); t2 = setTimeout(() => { bins[i].classList.remove('open'); items[i].className.baseVal = 'item back'; t2 = setTimeout(() => { items[i].className.baseVal = 'item scan'; }, 650); }, 900); }, still.matches ? 0 : 1000);
}
things.forEach((b, i) => b.onclick = () => sort(i));
items[0].classList.add('scan');
const eco = new IntersectionObserver(([e]) => { if (e.isIntersecting) { eco.disconnect(); if (answer.textContent.startsWith('Pick')) sort(0); } }, { threshold: .6 });
eco.observe($('.sorter .bins'));

// timeline bars draw themselves
const rows = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); rows.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.row').forEach((r) => rows.observe(r));

// scroll: header, letters that part, lines that slide into place, layers at different speeds.
// Positions are measured once; while scrolling only transforms change, and they ease towards their target.
const bar = $('.bar'), wide = matchMedia('(min-width: 62rem)');
const movers = [];
const add = (el, target) => movers.push({ el, target, x: 0, y: 0 });
let H = innerHeight, W = innerWidth, heroH = 0;
const clamp = (n) => Math.max(0, Math.min(1, n));
$$('.hero h1 span').forEach((el) => add(el, (y) => [wide.matches && y < heroH ? el.dataset.x * y * .12 : null, 0]));
add(stage, (y) => [0, wide.matches && y < heroH ? y * -.1 : null]);
$$('[data-slide]').forEach((el) => add(el, function (y) { const top = this.top - y; if (top < -H * .5 || top > H * 1.5) return null; const p = clamp((top - H * .45) / (H * .55)); return [el.dataset.slide * p * p * W * .5, 0]; }));
$$('[data-y]').forEach((el) => add(el, function (y) { const top = this.top - y; if (top < -H || top > H * 1.2) return null; return [0, el.dataset.y * Math.max(0, top - H * .22) * 1.6]; }));
function measure() {
  H = innerHeight; W = innerWidth; heroH = hero.offsetHeight;
  const base = $('#projects').getBoundingClientRect().top + scrollY;
  let sum = base; const start = new Map();
  $$('.project').forEach((p) => { start.set(p, sum); sum += p.offsetHeight; }); // sticky sections: where they would be
  for (const m of movers) {
    const box = m.el.closest('.project');
    if (box) m.top = start.get(box) + m.el.parentElement.getBoundingClientRect().top - box.getBoundingClientRect().top;
    else { let t = 0; for (let e = m.el; e; e = e.offsetParent) t += e.offsetTop; m.top = t; }
  }
}
let running = false, last = 0;
function frame(now) {
  const y = scrollY, k = 1 - Math.exp(-Math.min(50, now - last) / 80); last = now;
  let busy = false;
  for (const m of movers) {
    const to = m.target(y); if (!to) continue;
    const dx = (to[0] ?? m.x) - m.x, dy = (to[1] ?? m.y) - m.y;
    if (Math.abs(dx) < .1 && Math.abs(dy) < .1) continue;
    m.x += dx * k; m.y += dy * k; busy = true;
    m.el.style.transform = `translate3d(${m.x.toFixed(2)}px, ${m.y.toFixed(2)}px, 0)`;
  }
  running = busy; if (busy) requestAnimationFrame(frame);
}
function wake() {
  bar.classList.toggle('float', scrollY > (wide.matches ? heroH - 90 : 40));
  if (!running && !still.matches) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}
addEventListener('scroll', wake, { passive: true });
addEventListener('resize', () => { measure(); wake(); });
measure(); wake();
addEventListener('load', () => {
  measure(); wake();
  // decode the pictures and fetch the CV while the page is quiet, so neither has to wait later
  const quiet = window.requestIdleCallback || ((f) => setTimeout(f, 600));
  quiet(() => {
    $$('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; i.decode().catch(() => {}); });
    if (!navigator.connection?.saveData) fetch('David_Calvo_CV.pdf', { priority: 'low' }).catch(() => {});
  });
});

// contact form: sent by FormSubmit to my inbox
const form = $('.write'), note = $('.send p'), send = $('.send .btn');
// the message grows as it is written, also where field-sizing is not there yet
const grow = () => { const t = form.message; if (CSS.supports('field-sizing', 'content')) return; t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; };
form.message.oninput = grow; form.addEventListener('reset', () => setTimeout(grow));
form.onsubmit = async (e) => {
  e.preventDefault();
  send.disabled = true; send.textContent = 'Sending…'; note.textContent = '';
  const stop = new AbortController(), wait = setTimeout(() => stop.abort(), 12000); // never leave the button waiting for ever
  try {
    const r = await fetch(form.action.replace('.co/', '.co/ajax/'), { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form), signal: stop.signal });
    const out = await r.json();
    if (!r.ok || String(out.success) !== 'true') throw new Error(out.message);
    form.reset(); note.textContent = 'Message sent. I will reply to your email.';
  } catch {
    const mail = document.createElement('a');
    mail.className = 'link'; mail.textContent = 'Send it from your email';
    mail.href = `mailto:dcalvoespases@gmail.com?subject=Website%20Message&body=${encodeURIComponent(form.message.value)}`;
    note.replaceChildren('The message could not be sent from here. ', mail);
  }
  clearTimeout(wait);
  send.disabled = false; send.textContent = 'Contact';
};
