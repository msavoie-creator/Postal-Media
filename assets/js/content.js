// The arrows beside a row of cards, the stacks and the vote. Without this
// file the arrows stay hidden, the rows still scroll, the stacks are a grid
// of covers, and the covers are pictures.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
{ const nav = document.querySelector('nav'), here = nav?.querySelector('[aria-current]'); if (here) nav.scrollLeft = here.offsetLeft - nav.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2; }
for (const s of document.querySelectorAll('.swipe')) {
  const track = s.querySelector('.track'), box = s.querySelector('.arrows'), [back, on] = box.children, li = track.children;
  const step = () => Math.max(1, Math.floor(track.clientWidth / 460)) * (li[1].offsetLeft - li[0].offsetLeft);
  const smooth = still ? 'auto' : 'smooth';
  const look = () => { back.disabled = track.scrollLeft < 8; on.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8; };
  back.onclick = () => track.scrollBy({ left: -step(), behavior: smooth });
  on.onclick = () => track.scrollBy({ left: step(), behavior: smooth });
  track.addEventListener('scroll', look, { passive: true }); addEventListener('resize', look);
  box.hidden = false; look();
}
for (const v of document.querySelectorAll('.vote')) {
  const all = [...v.querySelectorAll('button')], says = v.querySelector('p');
  says.textContent = says.dataset.ask;
  for (const b of all) {
    b.disabled = false;
    b.onclick = () => {
      for (const o of all) o.setAttribute('aria-pressed', o === b);
      const count = all.map(o => +o.dataset.n + (o === b)), most = Math.max(...count), won = all.filter((o, i) => count[i] === most).map(o => o.dataset.t);
      says.textContent = (won.length > 1 ? v.dataset.tie : v.dataset.win).replace('{}', won.join(v.dataset.and));
    };
  }
}
// Every cover is one element that moves: in a grid, in a pile, or spread out
// from the pile it was in. `plan` says where each goes, `draw` puts it there.
for (const box of document.querySelectorAll('.stacks')) {
  const stage = box.querySelector('.stage'), over = box.querySelector('.names-over'), top = box.querySelector('.names-top'), bar = box.querySelector('.by'), tabs = [...bar.children], films = [...stage.children];
  const COVER = 180, many = n => box.dataset.many.replace('{}', n);
  let by = '', open = null, used = false, out = [];
  const veil = document.createElement('li'); veil.className = 'veil'; veil.ariaHidden = 'true'; stage.append(veil);

  // `by` is what they're stacked by, '' for not at all; `open` is the name of the pile that's spread out.
  const plan = (by, open) => {
    const W = box.clientWidth, wide = W > 700, at = new Map(), names = [];
    const grid = (list, cols, most, gap, top) => {
      const w = Math.min(most, (W - gap * (cols - 1)) / cols);
      list.forEach((f, i) => { const row = Math.floor(i / cols), n = Math.min(cols, list.length - row * cols);
        at.set(f, { x: (W - n * w - (n - 1) * gap) / 2 + (i % cols) * (w + gap), y: top + row * (w * 1.5 + gap), s: w / COVER, r: 0 }); });
      return top + Math.ceil(list.length / cols) * (w * 1.5 + gap) - gap;
    };
    if (!by) return { at, names, h: grid(films, wide ? 7 : 5, 134, wide ? 18 : 9, 0) };
    const groups = new Map(), loose = [];
    for (const f of films) f.dataset[by] ? groups.set(f.dataset[by], [...(groups.get(f.dataset[by]) || []), f]) : loose.push(f);
    const piles = [...groups], cols = wide ? piles.length : 2, cell = Math.min(W / cols, 260), w = wide ? 140 : Math.min(112, cell * .64), tall = w * 1.5 + (wide ? 104 : 84);
    piles.forEach(([name, list], i) => {
      const left = (W - cols * cell) / 2 + (i % cols) * cell, top = 18 + Math.floor(i / cols) * tall;
      list.forEach((f, k) => at.set(f, { x: left + (cell - w) / 2, y: top, s: w / COVER, r: [0, -7, 7][Math.min(k, 2)] }));
      names.push({ name, n: list.length, x: left, y: top, w: cell, h: w * 1.5 + 66 });
    });
    let h = 18 + Math.ceil(piles.length / cols) * tall - 20, note;
    if (loose.length) { note = h + 14; h = grid(loose, loose.length, wide ? 76 : 46, wide ? 12 : 8, note + 34); }
    if (!open) return { at, names, note, h };
    const mine = groups.get(open);
    const low = grid(mine, wide ? Math.min(mine.length, 5) : Math.min(mine.length, mine.length === 4 ? 2 : 3), wide ? 168 : 124, wide ? 24 : 14, 72);
    return { at, names, open: { name: open, n: mine.length, mine }, h: low };
  };

  const label = (name, n, extra = '') => { const b = document.createElement('button'), t = document.createElement('b'), head = by === 'friend' && box.querySelector(`.heads [data-w="${name}"]`);
    t.append(...(head ? [head.firstElementChild.cloneNode(true)] : []), name); b.append(t, extra || many(n)); b.type = 'button'; return b; };

  // The piles' names are under the covers, which pass over them on the way
  // out and back; the way to fold one up is on top of everything.
  // The first film in a pile is always on top, so no cover ever changes places
  // with another. The pile being opened goes above the veil, which hides the
  // rest all at once, and stays above it while it folds back.
  // The box is as tall as its tallest arrangement, so the page never jumps.
  const draw = (focus) => {
    const p = plan(by, open), every = [''].concat(tabs.map(t => t.dataset.by).filter(Boolean));
    const h = Math.ceil(Math.max(...every.flatMap(k => { const all = plan(k, null); return [all.h, ...all.names.map(n => plan(k, n.name).h)]; }))) + 14; stage.style.height = over.style.height = top.style.height = h + 'px';
    const mine = p.open?.mine || out; out = p.open?.mine || []; veil.style.opacity = p.open ? 1 : 0;
    films.forEach((f, i) => { const a = p.at.get(f), k = mine.indexOf(f); f.style.transform = `translate(${a.x}px,${a.y}px) scale(${a.s}) translate(90px,135px) rotate(${a.r}deg) translate(-90px,-135px)`; f.style.zIndex = 100 - i + (k < 0 ? 0 : 200); f.style.transitionDelay = still ? '' : (mine.length ? Math.max(k, 0) * 30 : i * 14) + 'ms'; f.inert = !!p.open && k < 0; });
    for (const t of tabs) t.setAttribute('aria-pressed', t.dataset.by === by);
    for (const o of [over, top]) { if (!still && o.firstChild) { const old = o.cloneNode(true); old.classList.add('gone'); old.inert = true; o.after(old); setTimeout(() => old.remove(), 200); } o.textContent = ''; }
    if (p.open) { const b = label(p.open.name, p.open.n), s = document.createElement('span'); s.textContent = box.dataset.shut; b.lastChild.remove(); b.append(s); b.className = 'shut'; b.style.top = '4px'; b.onclick = () => { const was = open; open = null; draw(was); }; top.append(b); if (focus) b.focus({ preventScroll: true }); return; }
    for (const n of p.names) { const b = label(n.name, n.n); Object.assign(b.style, { left: n.x + 'px', top: n.y + 'px', width: n.w + 'px', height: n.h + 'px' }); b.onclick = () => { used = true; open = n.name; draw(true); }; over.append(b); if (focus === n.name) b.focus({ preventScroll: true }); }
    if (p.note) { const t = document.createElement('p'); t.textContent = box.dataset.loose; t.style.top = p.note + 'px'; over.append(t); }
  };
  for (const t of tabs) t.onclick = () => { used = true; by = t.dataset.by; open = null; draw(); };
  // Read now, so none comes up blank the first time its pile is opened.
  for (const i of stage.querySelectorAll('img')) { i.loading = 'eager'; i.decoding = 'sync'; }
  bar.hidden = false; box.classList.add('live'); draw(); let W = box.clientWidth;
  addEventListener('resize', () => { if (box.clientWidth !== W) { W = box.clientWidth; draw(); } });
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('go')));
  // The first time it comes into view it stacks itself, once, to show how.
  if (!still) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); setTimeout(() => { if (!used) { by = 'friend'; draw(); } }, 900); } }, { threshold: .55 }).observe(stage);
}
// On a phone the menu scrolls sideways: start with the page you're on in view.
{const nav=document.querySelector('header nav'),a=nav&&nav.querySelector('[aria-current]');if(a)nav.scrollLeft=a.offsetLeft-nav.offsetLeft-nav.clientWidth/2+a.offsetWidth/2}
