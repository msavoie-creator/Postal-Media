/* The shelf on the Content page: posters that gather into stacks and come
   apart again. The page works without it, as a grid of posters.

   Each <li> says what it belongs to in data-series, data-genre, data-decade
   and data-who, already in the page's language. As in the app, two titles
   make a stack and one stays on the shelf. */
(function () {
  var shelf = document.querySelector('.shelf'); if (!shelf) return;
  var room = shelf.querySelector('.shelf__room'), films = [].slice.call(room.children);
  var buttons = [].slice.call(shelf.querySelectorAll('.shelf__by button')), back = shelf.querySelector('.shelf__back');
  var words = room.dataset, by = 'all', open = null, piles = [];
  var still = matchMedia('(prefers-reduced-motion: reduce)');

  shelf.classList.add('is-live');
  shelf.querySelector('.shelf__bar').hidden = false;

  function groups() {
    if (by === 'all') return films.map(function (f) { return { films: [f] }; });
    var named = {}, all = [];
    films.forEach(function (f) {
      var name = f.dataset[by]; if (!name) { all.push({ films: [f] }); return; }
      if (!named[name]) { named[name] = { name: name, films: [] }; all.push(named[name]); }
      named[name].films.push(f);
    });
    // Stacks first, and a title that's alone goes in none.
    return all.filter(function (g) { return g.films.length > 1; }).concat(all.filter(function (g) { return g.films.length < 2; }));
  }

  function lay() {
    var wide = room.clientWidth, gap = wide < 600 ? 12 : 20;
    var across = wide < 420 ? 3 : wide < 600 ? 4 : wide < 900 ? 5 : 6;
    var w = (wide - gap * (across - 1)) / across, h = w * 1.5, all = groups();
    // Fewer things, so each can be bigger: a stack of two inches is no stack.
    var stacks = by !== 'all' && !open;
    if (stacks) { across = Math.min(wide < 420 ? 2 : wide < 700 ? 3 : 5, across); w = Math.min((wide - gap * 1.6 * (across - 1)) / across, 220); }
    var step = stacks ? (across > 1 ? (wide - w) / (across - 1) : 0) : w + gap;
    if (stacks && step > w + 60) step = w + 60;
    h = w * 1.5; var row = h + (stacks ? 78 : gap);
    shelf.style.setProperty('--w', w + 'px');
    piles.forEach(function (p) { p.remove(); }); piles = [];

    if (open) {
      var inside = all.filter(function (g) { return g.name === open; })[0].films;
      films.forEach(function (f) {
        var i = inside.indexOf(f), home = i < 0 ? 0 : i;
        put(f, (home % across) * step, Math.floor(home / across) * row, 0, i < 0 ? .9 : 1, i < 0 ? 0 : 10, i >= 0);
      });
      room.style.height = Math.ceil(inside.length / across) * row - gap + 'px';
    } else {
      var y = 0, tall = 0;
      all.forEach(function (g, n) {
        // A row of nothing but single posters has no names under it.
        if (n % across === 0) { y += tall; tall = all.slice(n, n + across).some(function (o) { return o.films.length > 1; }) ? row : h + gap; }
        var x = (n % across) * step, many = g.films.length > 1;
        g.films.forEach(function (f, i) {
          var side = i % 2 ? 1 : -1, much = Math.ceil(i / 2);
          put(f, x + (many ? side * much * w * .05 : 0), y + (many ? 10 : 0), many ? (i ? side * much * 4.5 : -1.2) : 0, many ? .89 : 1, 20 - i, i < 4);
        });
        if (many) label(g, x, y, h);
      });
      room.style.height = y + tall - (tall === row && stacks ? 0 : gap) + 'px';
    }
    back.hidden = !open;
  }

  function put(f, x, y, turn, size, z, seen) {
    f.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + turn + 'deg) scale(' + size + ')';
    f.style.zIndex = z; f.style.opacity = seen ? 1 : 0;
  }

  // The name under a stack, over the whole of it so that it can be pressed.
  function label(g, x, y, h) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'shelf__pile';
    b.style.transform = 'translate(' + x + 'px,' + y + 'px)'; b.style.height = h + 58 + 'px';
    var name = document.createElement('b'), count = document.createElement('span');
    name.textContent = g.name; count.textContent = words.count.replace('#', g.films.length);
    b.append(name, count); b.addEventListener('click', function () { open = g.name; lay(); back.focus({ preventScroll: true }); });
    room.append(b); piles.push(b); requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('is-in'); }); });
  }

  function choose(what) {
    by = what; open = null;
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.by === what); });
    lay();
  }

  buttons.forEach(function (b) { b.addEventListener('click', function () { touched = true; choose(b.dataset.by); }); });
  back.addEventListener('click', function () { open = null; lay(); });
  var touched = false, link = document.querySelector('[data-shelf]');
  if (link) link.hidden = false;
  if (link) link.addEventListener('click', function () {
    touched = true; shelf.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () { choose(link.dataset.shelf); }, still.matches ? 0 : 650);
  });

  function settle() { shelf.classList.add('is-still'); lay(); room.offsetHeight; shelf.classList.remove('is-still'); }
  settle();
  var width = room.clientWidth;
  addEventListener('resize', function () { if (room.clientWidth !== width) { width = room.clientWidth; settle(); } });

  // Once, when they're first in sight, so that it's plain what the buttons do.
  if (!still.matches && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (seen, me) {
      if (!seen[0].isIntersecting) return; me.disconnect();
      setTimeout(function () { if (!touched) choose('genre'); }, 1100);
    }, { threshold: .35 }).observe(room);
  }
})();
