/* The company's pages slide the way the menu reads: home, Content, Plateau,
   Support. Going on, the next page comes in from the right; going back, from
   the left. The same page in the other language just fades. This runs in the
   head, before the page is first shown, and content.css does the moving. */
{
  const order = ['content', 'plateau', 'support'], d = document.documentElement;
  const place = u => { const p = new URL(u, location).pathname.replace(/^[/]fr(?=[/])/, ''); return 1 + order.findIndex(s => p.startsWith('/' + s + '/')); };
  const way = () => {
    let u; try { u = navigation.activation.from.url; } catch {}
    u = u || document.referrer;
    try { if (!u || new URL(u).origin !== location.origin) return; } catch { return; }
    const a = place(u), b = place(location.href);
    return a === b ? 'same' : a > b ? 'back' : 'on';
  };
  if ('onpagereveal' in window) addEventListener('pagereveal', e => {
    const w = way(), v = e.viewTransition;
    if (v) { if (w) { d.dataset.to = w; v.finished.catch(() => {}).then(() => delete d.dataset.to); } }
    else if (!e.persisted && w) d.dataset.in = w;
  });
  else { const w = way(); if (w) d.dataset.in = w; }
}
