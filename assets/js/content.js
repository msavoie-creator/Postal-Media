// The arrows beside a row of cards, and the vote. Without this file the
// arrows stay hidden, the rows still scroll, and the covers are pictures.
for (const s of document.querySelectorAll('.swipe')) {
  const track = s.querySelector('.track'), box = s.querySelector('.arrows'), [back, on] = box.children, li = track.children;
  const step = () => Math.max(1, Math.floor(track.clientWidth / 460)) * (li[1].offsetLeft - li[0].offsetLeft);
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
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
