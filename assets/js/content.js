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
// Every list there is, out to the horizon, into the one in Content. The page
// holds still and the scroll runs it, forwards and back; nothing waits, every
// bit of scroll moves something. With motion turned down the page shows only
// how it ends, which is also what it is without this file.
for (const box of still ? [] : document.querySelectorAll('.funnel')) {
  const pin = box.querySelector('.pin'), field = box.querySelector('.field'), phone = box.querySelector('.dev'), mark = phone.querySelector('img'), rows = [...phone.querySelectorAll('li')];
  const tally = box.querySelector('.num'), beats = [...box.querySelectorAll('.beat')], menu = document.querySelector('header'), cue = box.querySelector('.cue');
  const clamp = v => Math.max(0, Math.min(1, v)), lerp = (a, b, t) => a + (b - a) * t, out = t => 1 - (1 - t) ** 3;
  // The same scatter every time.
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Three covers on each, from the page's own; none is asked for until the page is nearly there.
  const used = { w: 0, m: 0, p: 0, b: 0, g: 0 }, later = [];
  const covers = (card, kind, from) => { const th = document.createElement('div'), all = field.dataset[kind].split(' '); th.className = 'th';
    for (let k = 0; k < 3; k++) { const img = new Image(); img.alt = ''; img.decoding = 'async'; later.push([img, all[(from + k) % all.length]]); th.append(img); }
    if (kind === 'm' || kind === 'p') card.classList.add('sq'); card.append(th); };
  const named = field.children.length, cards = [...field.children].map(card => { const kind = card.dataset.k;
    if (kind !== 'n') { covers(card, kind, used[kind]); used[kind] += kind === 'w' ? 3 : 1; }
    return { card, jx: rnd() - .5, jy: rnd() - .5, k: .86 + rnd() * .5 }; });
  // Past the last one with a name there are more, too far off to read.
  for (let n = 0; n < 24; n++) { const card = document.createElement('li'); card.className = 'far'; card.append(document.createElement('b'), document.createElement('span'));
    covers(card, 'wbgwmwpwbgw'[n % 11], n * 2); field.append(card); cards.push({ card, jx: rnd() - .5, jy: rnd() - .5, k: .86 + rnd() * .5 }); }
  const bring = () => { for (const [img, name] of later.splice(0)) img.src = `/assets/img/content/covers/${name}.webp`; for (const img of phone.querySelectorAll('img')) img.loading = 'eager'; };
  if ('IntersectionObserver' in window) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); bring(); } }, { rootMargin: '200% 0px' }).observe(box); else bring();

  // Standing on a floor that runs to the horizon: nine rows, each further off.
  const HORIZON = .33, DEPTH = [90, 420, 840, 1380, 2050, 2850, 3800, 5000, 6600];
  let W = 0, H = 0, under = -1, live = [], to = {}, drawn = '';
  const lay = () => {
    const narrow = W < 620, counts = narrow ? [3, 4, 5, 5, 6, 6, 7, 8, 9] : [4, 5, 6, 7, 7, 8, 8, 11, 12], horizon = H * HORIZON, floor = H * .6;
    // On a phone the rows fall away more slowly, so the second and third can still be read.
    const LENS = narrow ? 1700 : 1100, near = LENS / (LENS + DEPTH[0]), last = LENS / (LENS + DEPTH[8]);
    live = []; let n = 0;
    counts.forEach((count, row) => {
      // The unnamed ones start after every name, however many of those fit.
      if (row === 7) for (; n < named; n++) cards[n].card.style.display = 'none';
      const s = LENS / (LENS + DEPTH[row]);
      for (let j = 0; j < count; j++, n++) { const c = cards[n], along = (j + .5) / count - .5;
        c.x = W / 2 + (along + c.jx * .6 / count + (row % 2 ? .22 : -.12) / count) * W * 1.2; c.y = horizon + (floor + c.jy * H * .1) * s;
        // No two the same size. The far ones are paler.
        c.s = s / near * c.k; c.row = row; c.far = .7 - .7 * Math.sqrt((s - last) / (near - last));
        // The nearest go first, and in each row the middle before the edges.
        c.at = (row + Math.abs(along) * 1.6) / 8.8 * .66; c.card.style.display = ''; live.push(c); }
    });
    for (; n < cards.length; n++) cards[n].card.style.display = 'none';
  };
  // `pre` runs while the section is still coming up the screen, `p` while it holds still.
  const draw = (p, pre) => {
    if (drawn === (drawn = p + '/' + pre)) return;
    if (cue) cue.style.opacity = (1 - clamp(p / .03)).toFixed(3);
    // Walking in among them the whole way, at the pace of the scroll.
    const dolly = .72 + .13 * pre + .8 * (1 - (1 - p) ** 1.5), horizon = H * HORIZON, f = clamp((p - .05) / .9);
    phone.style.transform = `translateY(${((1 - out(clamp(p / .15))) * H * .7 + (.5 - p) * H * .08).toFixed(1)}px) scale(${(.95 + .15 * p).toFixed(4)})`; phone.style.opacity = clamp(p / .04);
    // They go into Content itself: its mark at the top of the phone, wherever the phone is by now.
    const a = mark.getBoundingClientRect(), b = pin.getBoundingClientRect(); to = { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, s: a.width / (cards[0].card.offsetWidth || 164) };
    let home = 0;
    for (const c of live) { const t = clamp((f - c.at) / .34), e = t * t * (3 - 2 * t), u = 1 - e;
      const x0 = W / 2 + (c.x - W / 2) * dolly, y0 = horizon + (c.y - horizon) * dolly;
      // Up and over, then down into the list.
      const mx = to.x + (x0 - to.x) * .5, my = Math.min(y0, to.y) - H * .24, x = u * u * x0 + 2 * u * e * mx + e * e * to.x, y = u * u * y0 + 2 * u * e * my + e * e * to.y;
      c.card.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${lerp(c.s * dolly, to.s, e ** .7).toFixed(4)}) rotate(${(c.jx * 14 * Math.sin(e * Math.PI)).toFixed(2)}deg)`;
      // Pale, not see-through: they overlap. They clear as they come nearer.
      c.card.style.setProperty('--mist', (c.far * (1 - clamp(t * 3)) * (1 - .5 * p) * .78).toFixed(3));
      c.card.style.opacity = (1 - clamp((t - .86) / .14)).toFixed(3); c.card.style.zIndex = t > 0 ? 20 : 10 - c.row; if (t >= .9) home++; }
    if (home !== +mark.dataset.home) { mark.dataset.home = home; mark.style.transform = `scale(${home && home < live.length ? 1.18 : 1})`; }
    const left = live.length - home, says = left > 0 ? tally.dataset.many.replace('{}', left + (home ? 1 : 0)) : tally.dataset.one; if (tally.textContent !== says) tally.textContent = says;
    rows.forEach((li, k) => li.classList.toggle('in', home >= (k + 1) * live.length / (rows.length + .6)));
    const show = [1 - clamp((p - .04) / .08), clamp((p - .11) / .05) * (1 - clamp((p - .9) / .04)), clamp((p - .93) / .05)];
    beats.forEach((beat, k) => { beat.style.opacity = show[k].toFixed(3); beat.style.visibility = show[k] < .03 ? 'hidden' : 'visible'; beat.style.transform = `translateY(${(k ? (1 - show[k]) * 14 : -p * H * .5).toFixed(1)}px)`; });
  };
  const where = () => { const r = box.getBoundingClientRect(), run = r.height - pin.offsetHeight; return [run > 0 ? clamp((under - r.top) / run) : 1, clamp(1 - (r.top - under) / (innerHeight - under))]; };
  // The menu stays at the top of the screen, so the page holds still under it.
  const fit = () => { const t = menu ? menu.offsetHeight : 0; if (t !== under) box.style.setProperty('--top', (under = t) + 'px');
    if (pin.clientWidth !== W || pin.clientHeight !== H) { W = pin.clientWidth; H = pin.clientHeight; lay(); drawn = ''; } draw(...where()); };
  let asked = false;
  addEventListener('scroll', () => { if (!asked) { asked = true; requestAnimationFrame(() => { asked = false; draw(...where()); }); } }, { passive: true });
  addEventListener('resize', fit); addEventListener('load', fit); addEventListener('pageshow', fit);
  box.classList.add('live'); fit();
}
// On a phone the menu scrolls sideways: start with the page you're on in view.
{const nav=document.querySelector('header nav'),a=nav&&nav.querySelector('[aria-current]');if(a)nav.scrollLeft=a.offsetLeft-nav.offsetLeft-nav.clientWidth/2+a.offsetWidth/2}
// A row of covers wider than the screen starts in its middle, so it runs off
// both sides alike, and drifts, so it's plain there's more. A hand on it stops
// it; it carries on a few seconds after. The scroll takes whole pixels, so the
// part of one left over goes on the covers themselves, or the drift would step.
for (const row of document.querySelectorAll('.row')) {
  const room = () => row.scrollWidth - row.clientWidth;
  let x = room() / 2, way = 1, held = 0, seen = false, last = 0, hover = false, going = false;
  const put = () => { const whole = Math.floor(x); row.scrollLeft = whole; row.style.setProperty('--dx', (whole - x).toFixed(2) + 'px'); };
  row.scrollLeft = x;
  if (still) continue;
  const hold = ms => { held = Math.max(held, performance.now() + ms); row.style.removeProperty('--dx'); };
  for (const e of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin']) row.addEventListener(e, () => hold(4000), { passive: true });
  row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  row.addEventListener('pointerleave', () => { hover = false; hold(600); });
  // The switches above a row take covers out of it.
  row.parentElement.addEventListener('change', () => hold(1200));
  const step = now => {
    if (!seen) { last = 0; going = false; return; }
    requestAnimationFrame(step);
    const dt = last ? Math.min(now - last, 50) : 0; last = now;
    if (hover || now < held) { x = row.scrollLeft; return; }
    const max = room(); if (max < 2) return;
    x += way * dt * .022; if (x >= max) { x = max; way = -1; } else if (x <= 0) { x = 0; way = 1; }
    put();
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !going) { going = true; requestAnimationFrame(step); } }).observe(row);
}
