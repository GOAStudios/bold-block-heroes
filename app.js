(function () {
  var S = window.SITE, P = window.PRODUCTS;
  function $(id) { return document.getElementById(id); }
  function all(sel, fn) { document.querySelectorAll(sel).forEach(fn); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  // Browser storage can be blocked, so reads and writes are guarded.
  function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
  function slug(p) { return p.image.split('/').pop().replace(/\.\w+$/, ''); }

  all('[data-name]', function (e) { e.textContent = S.name; });
  all('[data-location]', function (e) { e.textContent = S.location; });
  all('[data-etsy]', function (e) { e.href = S.etsy; });
  all('[data-rating]', function (e) { e.textContent = S.rating; });
  all('[data-reviews]', function (e) { e.textContent = S.reviews + ' Etsy reviews, ' + S.asOf; });
  var c = $('contact');
  c.href = S.email ? 'mailto:' + S.email + '?subject=Custom%20request' : S.etsy;
  c.textContent = S.email ? 'Email your request' : 'Message us on Etsy';

  var banner = $('banner');
  if (S.banner && load('banner', '') !== S.banner) {
    banner.querySelector('span').textContent = S.banner;
    banner.hidden = false;
  }
  banner.querySelector('button').onclick = function () { banner.hidden = true; save('banner', S.banner); };

  // Missing photos fall back to a "coming soon" tile.
  function setPhoto(img, src) {
    img.parentNode.classList.remove('empty');
    img.onerror = function () { img.parentNode.classList.add('empty'); };
    img.src = src;
  }
  all('.hero-photo img', function (img) { setPhoto(img, img.getAttribute('src')); });

  var favs = load('favorites', []), category = 'All';
  var dialog = $('detail'), zoom = dialog.querySelector('.zoom'), big = zoom.querySelector('img');
  var thumbs = dialog.querySelector('.thumbs'), current;

  function card(p) {
    var box = el('article', 'card'), open = el('button', 'photo'), img = el('img');
    open.type = 'button'; open.setAttribute('aria-label', 'View ' + p.name);
    img.alt = p.name; img.loading = 'lazy';
    open.append(img, el('span', '', 'Photo coming soon'));
    setPhoto(img, p.image);
    open.onclick = function () { detail(p); };
    var heart = el('button', 'heart');
    heart.type = 'button'; heart.dataset.slug = slug(p);
    heart.setAttribute('aria-label', 'Favorite ' + p.name);
    heart.onclick = function () {
      var i = favs.indexOf(slug(p));
      if (i < 0) favs.push(slug(p)); else favs.splice(i, 1);
      save('favorites', favs);
      if (category === 'Favorites') show(); else hearts();
    };
    var more = el('button', 'btn alt', 'Details');
    more.type = 'button'; more.onclick = function () { detail(p); };
    var body = el('div', 'body'), actions = el('div', 'actions');
    var buy = el('a', 'btn', 'Buy on Etsy');
    buy.href = p.link || S.etsy; buy.target = '_blank'; buy.rel = 'noopener';
    actions.append(buy, more);
    body.append(el('h3', '', p.name), el('p', '', p.detail), el('p', 'price', '$' + p.price), actions);
    box.append(open, heart, body);
    return box;
  }

  function hearts() {
    all('.heart', function (h) {
      var on = favs.indexOf(h.dataset.slug) >= 0;
      h.textContent = on ? '♥' : '♡';
      h.setAttribute('aria-pressed', on);
    });
  }

  function show() {
    var q = $('search').value.trim().toLowerCase(), sort = $('sort').value;
    var list = P.filter(function (p) {
      var inCat = category === 'All' || (category === 'Favorites' ? favs.indexOf(slug(p)) >= 0 : p.category === category);
      return inCat && (p.name + ' ' + p.detail + ' ' + p.category).toLowerCase().indexOf(q) >= 0;
    });
    if (sort) list.sort(function (a, b) {
      return sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : a.name.localeCompare(b.name);
    });
    $('grid').replaceChildren.apply($('grid'), list.map(card));
    $('none').hidden = list.length > 0;
    $('none').textContent = category === 'Favorites' && !q ? 'No favorites yet. Tap a heart to save one.' : 'Nothing matches that search.';
    all('#filters button', function (b) { b.setAttribute('aria-pressed', b.textContent === category); });
    hearts();
  }

  function detail(p) {
    current = p;
    $('d-name').textContent = p.name;
    $('d-detail').textContent = p.detail;
    $('d-price').textContent = '$' + p.price;
    $('d-buy').href = p.link || S.etsy;
    $('d-status').textContent = '';
    zoom.classList.remove('zoomed');
    big.alt = p.name; setPhoto(big, p.image);
    thumbs.replaceChildren();
    // Thumbnails appear only for photo files that exist.
    [p.image, p.image.replace(/(\.\w+)$/, '-2$1'), p.image.replace(/(\.\w+)$/, '-3$1')].forEach(function (src, i) {
      var b = el('button'), img = el('img');
      b.type = 'button'; b.hidden = true; b.style.order = i;
      b.setAttribute('aria-label', 'Photo ' + (i + 1));
      img.alt = ''; img.onload = function () { b.hidden = false; }; img.src = src;
      b.onclick = function () { zoom.classList.remove('zoomed'); setPhoto(big, src); };
      b.append(img); thumbs.append(b);
    });
    if (!dialog.open) dialog.showModal();
  }

  zoom.onclick = function (e) {
    var r = zoom.getBoundingClientRect();
    big.style.transformOrigin = e.detail ? (e.clientX - r.left) / r.width * 100 + '% ' + (e.clientY - r.top) / r.height * 100 + '%' : 'center';
    zoom.classList.toggle('zoomed');
  };
  dialog.querySelector('.close').onclick = function () { dialog.close(); };
  dialog.onclick = function (e) { if (e.target === dialog) dialog.close(); };

  $('d-share').onclick = function () {
    var url = location.href.split('#')[0] + '#item-' + slug(current);
    if (navigator.share) { navigator.share({ title: current.name + ' | ' + S.name, url: url }).catch(function () {}); return; }
    var fail = function () { $('d-status').textContent = 'Copy this link: ' + url; };
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(url).then(function () { $('d-status').textContent = 'Link copied.'; }, fail);
  };

  ['All'].concat(Array.from(new Set(P.map(function (p) { return p.category; }))), 'Favorites').forEach(function (cat) {
    var b = el('button', '', cat);
    b.type = 'button';
    b.onclick = function () { category = cat; show(); };
    $('filters').append(b);
  });
  $('search').oninput = show;
  $('sort').onchange = show;

  var featured = P.filter(function (p) { return p.featured; });
  $('featured').hidden = !featured.length;
  featured.forEach(function (p) { $('featured-grid').append(card(p)); });

  (S.customerPhotos || []).forEach(function (g) {
    var f = el('figure'), img = el('img');
    img.src = g.src; img.alt = g.caption || 'Customer photo'; img.loading = 'lazy';
    f.append(img, el('figcaption', '', g.caption));
    $('gallery-grid').append(f);
    $('gallery-empty').hidden = true;
  });

  show();

  // A shared link opens that item.
  function fromLink() {
    P.forEach(function (p) { if (location.hash === '#item-' + slug(p)) detail(p); });
  }
  window.addEventListener('hashchange', fromLink);
  fromLink();
})();
