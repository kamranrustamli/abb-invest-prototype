const nav = document.getElementById('nav');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Feature accordions: click to open, auto-advance, highlight matching mock row.
// Auto-advance stops while the pointer or keyboard focus is inside the block, and is off when reduced motion is requested.
document.querySelectorAll('[data-feature]').forEach((feature) => {
  const items = [...feature.querySelectorAll('.acc')];
  const rows = [...feature.querySelectorAll('.mock-row')];
  let current = 0;
  let timer;

  const show = (i) => {
    current = i;
    items.forEach((el, n) => {
      el.classList.toggle('open', n === i);
      el.querySelector('.acc-title').setAttribute('aria-expanded', n === i);
    });
    rows.forEach((el, n) => { el.classList.toggle('on', n === i); el.style.setProperty('--d', Math.abs(n - i)); });
  };
  let held = false;
  const start = () => {
    clearInterval(timer);
    if (held || reducedMotion.matches) return;
    timer = setInterval(() => show((current + 1) % items.length), 5000);
  };
  const hold = (on) => { held = on; start(); };
  feature.addEventListener('pointerenter', () => hold(true));
  feature.addEventListener('pointerleave', () => hold(feature.contains(document.activeElement)));
  feature.addEventListener('focusin', () => hold(true));
  feature.addEventListener('focusout', (e) => { if (!feature.contains(e.relatedTarget)) hold(feature.matches(':hover')); });
  reducedMotion.addEventListener('change', start);

  items.forEach((el, i) => el.addEventListener('click', () => { show(i); start(); }));
  show(0);
  start();
});

// Partner selector (trust section): each logo opens a short, factual card about that partner
const quotes = [
  { q: 'ABB Invest-in yeganə səhmdarı. Azərbaycanın aparıcı bankı.', n: 'Azərbaycan Beynəlxalq Bankı', r: 'Ana şirkət', f: 'abb', c: '#e3efff' },
  { q: 'Azərbaycanın fond birjası. Səhm və istiqrazlarla ticarət burada aparılır.', n: 'Bakı Fond Birjası', r: 'Birja', f: 'bfb', c: '#eef0f4' },
  { q: 'Qiymətli kağızların mərkəzi depozitarisi: saxlama və hesablaşma.', n: 'Milli Depozit Mərkəzi', r: 'Depozitari', f: 'mdm', c: '#eaf3ef' },
  { q: 'Azərbaycanın kapital bazarı iştirakçılarını birləşdirən peşəkar assosiasiya.', n: 'Azərbaycan Kapital Bazarları Assosiasiyası', r: 'Assosiasiya', f: 'akba', c: '#eef0f4' },
  { q: 'ABŞ birjalarına çıxış üçün broker infrastrukturu təqdim edən şirkət.', n: 'DriveWealth', r: 'Beynəlxalq tərəfdaş', f: 'drivewealth', c: '#e8f6fb' },
  { q: 'Avropa Yenidənqurma və İnkişaf Bankı. Beynəlxalq maliyyə institutu.', n: 'EBRD', r: 'Beynəlxalq maliyyə institutu', f: 'ebrd', c: '#eef0f4' },
];
const sel = document.getElementById('logoSelector');
const qText = document.getElementById('qText');
sel.addEventListener('click', (e) => {
  const b = e.target.closest('.sel');
  if (!b) return;
  sel.querySelectorAll('.sel').forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
  const d = quotes[+b.dataset.i], img = b.querySelector('img');
  qText.style.opacity = 0;
  setTimeout(() => {
    qText.textContent = d.q;
    document.getElementById('qName').textContent = d.n;
    document.getElementById('qRole').textContent = d.r;
    const logo = document.getElementById('qLogo');
    logo.src = img.src; logo.width = img.width; logo.height = img.height;
    document.getElementById('qImg').style.background = d.c;
    if (window.refreshLang) window.refreshLang();
    qText.style.opacity = 1;
  }, 200);
});

// Mobile menu
const navToggle = document.getElementById('navToggle');
const setMenu = (open) => {
  nav.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', open);
};
navToggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
matchMedia('(min-width:1101px)').addEventListener('change', () => setMenu(false));

// Hero background: video clips played in sequence, muted. Playback pauses when the hero is off screen,
// and stays on its poster image when reduced motion is requested.
// The earlier dot grid is kept in archive/dot-grid.js.
const heroVideo = document.getElementById('heroVideo');
const hero = document.querySelector('.hero');
if (heroVideo && hero) {
  let heroVisible = true;
  let userPaused = false; // set by the pause button; the video then stays still until the visitor plays it again
  const syncVideo = () => {
    if (heroVisible && !userPaused && !reducedMotion.matches && !document.hidden) heroVideo.play().catch(() => {});
    else heroVideo.pause();
  };
  // Pause / play button (WCAG 2.2.2: moving content that lasts more than 5 seconds needs a way to stop it).
  const pauseBtn = document.getElementById('heroPause');
  if (pauseBtn) {
    const label = () => {
      const en = document.documentElement.lang === 'en';
      return userPaused ? (en ? 'Play video' : 'Videonu oynat') : (en ? 'Pause video' : 'Videonu dayandır');
    };
    pauseBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      pauseBtn.classList.toggle('is-paused', userPaused);
      pauseBtn.setAttribute('aria-label', label());
      syncVideo();
    });
  }
  // Fade: the video rises out of black at the start of each loop and sinks back to black before the end.
  const FADE_IN = 2;   // seconds
  const FADE_OUT = 2;  // seconds
  let fadeRaf = 0;
  const fade = () => {
    fadeRaf = 0;
    if (reducedMotion.matches) { heroVideo.style.opacity = 1; return; }
    const t = heroVideo.currentTime;
    const left = (heroVideo.duration || Infinity) - t;
    heroVideo.style.opacity = Math.max(0, Math.min(1, t / FADE_IN, left / FADE_OUT));
    if (!heroVideo.paused) fadeRaf = requestAnimationFrame(fade);
  };
  heroVideo.addEventListener('playing', () => { if (!fadeRaf) fade(); });
  // Playlist: the clips play one after another, then start over. Each one fades in from black and back out.
  const CLIPS = ['assets/hero.mp4', 'assets/hero-2.mp4', 'assets/hero-3.mp4'];
  let clip = 0;
  heroVideo.addEventListener('ended', () => {
    clip = (clip + 1) % CLIPS.length;
    heroVideo.style.opacity = 0;
    heroVideo.src = CLIPS[clip];
    syncVideo();
  });
  // Fetch the next clip ahead of time so the handover has no loading gap.
  heroVideo.addEventListener('playing', () => {
    const next = CLIPS[(clip + 1) % CLIPS.length];
    if (!document.querySelector(`link[href="${next}"]`)) {
      const l = document.createElement('link');
      l.rel = 'prefetch'; l.as = 'video'; l.href = next;
      document.head.appendChild(l);
    }
  });
  fade();
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; syncVideo(); }).observe(hero);
  reducedMotion.addEventListener('change', syncVideo);
  document.addEventListener('visibilitychange', syncVideo);
}

// Navigation colour follows the background behind it: white logo and links over coloured sections
// (any element marked data-nav="light"), black over white ones.
{
  const coloured = [...document.querySelectorAll('[data-nav="light"]')];
  let queued = false;
  const update = () => {
    queued = false;
    nav.classList.toggle('shrunk', scrollY > 40); // smaller bar once the page is scrolled
    const n = nav.getBoundingClientRect();
    const y = n.top + Math.min(n.height, 76) / 2; // middle of the nav bar (the bar is taller when the phone menu is open)
    nav.classList.toggle('on-dark', coloured.some((el) => {
      const r = el.getBoundingClientRect();
      return r.top <= y && r.bottom > y;
    }));
  };
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  update();
}

// Placeholder links (href="#") should not jump the page to the top. Remove once the links have real targets.
document.addEventListener('click', (e) => { if (e.target.closest('a[href="#"]')) e.preventDefault(); });

// Primary buttons: a light that runs along the edge and follows the cursor (see specular-button.js for all options).
document.querySelectorAll('.btn-primary').forEach((btn) => {
  mountSpecular(btn, {
    radius: 999,
    lineColor: '#ffffff',
    baseColor: '#7fb2ff',
    intensity: 1,
    idleIntensity: 0.35,
    shineSize: 10,
    shineFade: 34,
    thickness: 1.2,
    glow: 1,
    followMouse: true,
    proximity: 250,
  });
});

// Content slides up and fades in as it scrolls into view (see animated-content.js for all options).
// `each` animates the element as one piece; `stagger` animates its direct children one after another.
{
  const reveal = { distance: 60, duration: 0.8, threshold: 0.25 }; // threshold: how far up the screen the content's top must be before it reveals (0 = bottom edge, 1 = top)
  const each = (selector, extra) => document.querySelectorAll(selector).forEach((el) => mountAnimatedContent(el, { ...reveal, ...extra }));
  const stagger = (selector, extra) => each(selector, { stagger: 0.08, ...extra });

  stagger('.hero-headings', { trigger: 'mount', distance: 40 });
  each('.hero-cta', { trigger: 'mount', distance: 40, delay: 0.2 });
  each('.calc-card, .calc-note, .logos-section, .benefits > .h2, .adv > .h2, .services-head, .trusted-head, .trusted-body, .feature-head, .security-text, .stories > :not(.story-grid)');
  stagger('.how-head, .how-cards, .calc-head, .services-grid, .cards3, .adv-grid, .feature-body, .badges, .story-grid');
}

// Services cards: border glow that follows the pointer (border-glow.js).
document.querySelectorAll('.service').forEach((el) => mountBorderGlow(el, {
  borderRadius: 32, glowColor: '217 94 52', glowRadius: 36, glowIntensity: 0.4, edgeSensitivity: 30, coneSpread: 25,
  colors: ['#116af8', '#20bced', '#052699'], fillOpacity: 0.35,
}));

// Services row: arrow buttons and mouse drag-to-scroll (touch and trackpad scroll natively).
{
  const row = document.querySelector('.services-grid');
  const prev = document.getElementById('servicesPrev');
  const next = document.getElementById('servicesNext');
  const step = () => (row.firstElementChild ? row.firstElementChild.getBoundingClientRect().width + 20 : 380);
  const sync = () => {
    prev.disabled = row.scrollLeft <= 1;
    next.disabled = row.scrollLeft >= row.scrollWidth - row.clientWidth - 1;
  };
  prev.addEventListener('click', () => row.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => row.scrollBy({ left: step(), behavior: 'smooth' }));
  row.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  sync();

  let startX = 0, startLeft = 0, down = false, moved = false;
  row.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    down = true; moved = false; startX = e.clientX; startLeft = row.scrollLeft;
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) < 6) return;
    moved = true; row.classList.add('dragging');
    row.scrollLeft = startLeft - dx;
  });
  const end = () => { if (!down) return; down = false; row.classList.remove('dragging'); };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  row.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);  // a drag is not a click on a card
  row.addEventListener('dragstart', (e) => e.preventDefault());                                                          // no ghost image of the card
}


// market ticker: where the TradingView script cannot load (e.g. the shared copy of this page, whose viewer blocks
// scripts from other sites), drop the strip entirely so no empty bar or stale prices sit above the navigation.
// A deferred module that fails fires "error" after parsing ends, so this listener is already attached by then.
(() => {
  const tv = document.querySelector('script[src*="tv-ticker-tape"]');
  if (!tv) return;
  const nav = document.querySelector('.nav');
  const hide = () => {
    // jump the navigation straight up into the freed space instead of letting its top transition slide it there
    if (nav) nav.style.transition = 'none';
    document.documentElement.classList.add('no-ticker');
    if (nav) { void nav.offsetHeight; requestAnimationFrame(() => { nav.style.transition = ''; }); }
  };
  tv.addEventListener('error', hide);
  window.addEventListener('load', () => setTimeout(() => {
    if (!customElements.get('tv-ticker-tape')) hide();
  }, 2500));
})();

// Stats (inside the benefit cards): each number counts up from zero the first time the row scrolls into view.
// The text in index.html stays the source: prefix, decimals and suffix are read from it ("₼30 mln+" counts 0 → 30; the ₼ is a drawn sign beside the text).
{
  const row = document.querySelector('.cards3');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (row && !still && 'IntersectionObserver' in window) {
    const DURATION = 1600, STEP = 150; // ms per number, and delay between neighbouring numbers
    const run = (el, delay) => {
      const node = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.nodeValue)); // skips the drawn ₼ sign
      if (!node) return;
      const full = node.nodeValue;
      const m = full.match(/^(\D*)(\d+)(?:([.,])(\d+))?(.*)$/);
      if (!m) return;
      const [, before, whole, sep = '', frac = '', after] = m;
      const target = parseFloat(whole + '.' + (frac || '0'));
      const show = (v) => { node.nodeValue = before + v.toFixed(frac.length).replace('.', sep) + after; };
      el.style.minWidth = el.getBoundingClientRect().width + 'px'; // keeps the neighbours from shifting while digits change
      show(0);
      let start = null;
      const tick = (now) => {
        if (start === null) start = now + delay;
        const t = Math.min(Math.max((now - start) / DURATION, 0), 1);
        if (t < 1) { show(target * (1 - Math.pow(1 - t, 4))); requestAnimationFrame(tick); return; }
        node.nodeValue = full;
        el.style.minWidth = '';
        if (window.refreshLang) window.refreshLang(); // language switched while counting
      };
      requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      row.querySelectorAll('.stat-num').forEach((el, i) => run(el, i * STEP));
    }, { threshold: 0.6 });
    seen.observe(row);
  }
}

// Menu links (desktop): a single highlight slides to whichever link the pointer is over.
{
  const menu = document.getElementById('navMenu');
  const pill = document.createElement('span');
  pill.className = 'menu-pill';
  pill.setAttribute('aria-hidden', 'true');
  menu.prepend(pill);
  menu.classList.add('has-pill');
  const moveTo = (link) => {
    const fresh = !pill.classList.contains('on');
    pill.classList.toggle('jump', fresh); // first hover: appear in place instead of sliding in from the left
    pill.style.width = link.offsetWidth + 'px';
    pill.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    if (fresh) void pill.offsetWidth;
    pill.classList.add('on');
  };
  menu.querySelectorAll('a').forEach((link) => link.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'touch') moveTo(link);
  }));
  menu.addEventListener('pointerleave', () => pill.classList.remove('on'));
}

// Margin calculator (home page). Terms are taken from the ABB Invest FX calculators file:
// MT4 Standard account, 04.12.2026. Only instruments quoted in USD or with USD as the base currency,
// so no extra exchange rate is needed. Prices are sample values the visitor overwrites.
{
  const form = document.getElementById('calcForm');
  if (form) {
    // symbol: contract size (1 lot), point size, leverage group, sample price, commission (USD per trade)
    const I = {
      EURUSD: { c: 100000, pt: 0.00001, g: 'fx', px: 1.083 },
      GBPUSD: { c: 100000, pt: 0.00001, g: 'fx', px: 1.27 },
      USDJPY: { c: 100000, pt: 0.001, g: 'fx', px: 150 },
      USDCHF: { c: 100000, pt: 0.00001, g: 'fx', px: 0.88 },
      USDCAD: { c: 100000, pt: 0.00001, g: 'fx', px: 1.36 },
      AUDUSD: { c: 100000, pt: 0.00001, g: 'fx', px: 0.66 },
      NZDUSD: { c: 100000, pt: 0.00001, g: 'fx', px: 0.6 },
      XAUUSD: { c: 100, pt: 0.01, g: 'gold', px: 2650 },
      XAGUSD: { c: 5000, pt: 0.001, g: 'metal', px: 31 },
      XTIUSD: { c: 1000, pt: 0.01, g: 'oil', px: 70 },
      XBRUSD: { c: 1000, pt: 0.01, g: 'oil', px: 74 },
      APPLE: { c: 1, pt: 0.01, g: 'stock', px: 230, cm: 15 },
      MICROSOFT: { c: 1, pt: 0.01, g: 'stock', px: 430, cm: 15 },
      AMAZON: { c: 1, pt: 0.01, g: 'stock', px: 210, cm: 15 },
      TESLA: { c: 1, pt: 0.01, g: 'stock', px: 350, cm: 15 },
    };
    const LEV = {
      std: { fx: 50, gold: 20, metal: 10, oil: 10, stock: 10 },
      pro: { fx: 100, gold: 100, metal: 50, oil: 50, stock: 20 },
    };
    const $ = (id) => document.getElementById(id);
    const sym = $('calcSym'), lot = $('calcLot'), px = $('calcPx'), acctSeg = $('calcAcct');
    const lotR = $('calcLotR'), pxR = $('calcPxR');
    let acct = 'std';

    const en = () => document.documentElement.lang === 'en';
    // accepts 1.083 / 1,083 / 2.650,50 / 2,650.50: when both marks appear, the last one is the decimal mark
    const parse = (v) => {
      v = String(v).trim().replace(/\s/g, '');
      if (v.includes('.') && v.includes(',')) v = v.lastIndexOf(',') > v.lastIndexOf('.') ? v.replace(/\./g, '') : v.replace(/,/g, '');
      v = v.replace(',', '.');
      return v === '' || isNaN(+v) ? NaN : +v;
    };
    const digits = (i) => Math.max(0, Math.round(-Math.log10(i.pt)));
    // Azerbaijani style is written by hand (2 166,00) because not every browser ships Azerbaijani number data
    const az = (t) => t.replace(/[,.]/g, (m) => (m === ',' ? '\u202f' : ','));
    const fmt = (v, d) => { const t = v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); return en() ? t : az(t); };
    const fmtIn = (v, d) => { const t = v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }); return en() ? t : az(t); }; // input boxes: no thousands marks
    const money = (v) => {
      if (!isFinite(v)) return '—';
      const d = Math.abs(v) < 1 && v !== 0 ? 4 : 2;
      return en() ? '$' + fmt(v, d) : fmt(v, d) + ' $';
    };

    const calc = () => {
      const i = I[sym.value], L = parse(lot.value), P = parse(px.value), lev = LEV[acct][i.g];
      const usdBase = sym.value.startsWith('USD');
      lot.classList.toggle('bad', lot.value.trim() !== '' && !(L > 0));
      px.classList.toggle('bad', px.value.trim() !== '' && !(P > 0));
      const ok = L > 0 && P > 0;
      const notional = ok ? (usdBase ? i.c * L : i.c * L * P) : NaN; // in USD
      const point = ok ? (usdBase ? i.pt * i.c * L / P : i.pt * i.c * L) : NaN;
      $('calcMargin').textContent = money(notional / lev);
      $('calcNotional').textContent = money(notional);
      $('calcPoint').textContent = money(point);
      $('calcLev').textContent = '1:' + lev;
      const info = ['1 lot = ' + fmt(i.c, 0), 'point ' + fmtIn(i.pt, digits(i))];
      info.push(i.cm ? (en() ? 'commission ' : 'komissiya ') + i.cm + ' $' : (en() ? 'no commission' : 'komissiya yoxdur'));
      $('calcInfo').innerHTML = info.map((t) => '<span>' + t + '</span>').join('');
    };
    const loadPrice = () => { const i = I[sym.value]; px.value = fmtIn(i.px, digits(i)); };

    // sliders run 0..1 with no steps, so the thumb follows the pointer without jumps; the value is rounded after.
    // Lot uses a log scale (0,01 → 100, 1 lot in the middle); Price runs from half to one and a half times the sample price.
    const clamp01 = (t) => Math.min(1, Math.max(0, t));
    const lotScale = { toT: (L) => clamp01(Math.log10(L / 0.01) / 4), toV: (t) => Math.max(0.01, Math.round(0.01 * Math.pow(10, 4 * t) * 100) / 100) };
    const pxScale = {
      toT: (P) => { const b = I[sym.value].px; return clamp01((P - b * 0.5) / b); },
      toV: (t) => { const i = I[sym.value], d = digits(i); return +(i.px * (0.5 + t)).toFixed(d); },
    };
    const paint = (r, t) => r.style.setProperty('--t', t);
    const place = (r, box, scale) => { const v = parse(box.value); if (v > 0) { const t = scale.toT(v); r.value = t; paint(r, t); } };
    const slide = (r, box, scale, d) => () => {
      const t = +r.value, v = scale.toV(t);
      paint(r, t);
      box.value = fmtIn(v, d());
      r.setAttribute('aria-valuetext', box.value);
      calc();
    };
    lotR.addEventListener('input', slide(lotR, lot, lotScale, () => 2));
    pxR.addEventListener('input', slide(pxR, px, pxScale, () => digits(I[sym.value])));

    sym.addEventListener('change', () => { loadPrice(); place(pxR, px, pxScale); calc(); });
    lot.addEventListener('input', () => { place(lotR, lot, lotScale); calc(); });
    px.addEventListener('input', () => { place(pxR, px, pxScale); calc(); });
    // account type: two-option pill toggle; the title below follows it
    const btns = acctSeg.querySelectorAll('.calc-toggle button'), big = $('calcMargin');
    let tween = 0;
    const setAcct = (v) => {
      if (v === acct) return;
      const num = () => parse(big.textContent.replace(/[^\d.,]/g, ''));
      const from = num();
      acct = v;
      acctSeg.dataset.v = v;
      // the visible row names the current type for screen readers too
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
      calc();
      // the margin figure rolls from the old value to the new one
      const to = num();
      cancelAnimationFrame(tween);
      big.classList.remove('tick'); void big.offsetWidth; big.classList.add('tick');
      if (!(from > 0 && to > 0) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min((now - t0) / 500, 1), e = 1 - Math.pow(1 - k, 3);
        big.textContent = money(from + (to - from) * e);
        if (k < 1) tween = requestAnimationFrame(step); else calc();
      };
      tween = requestAnimationFrame(step);
    };
    btns.forEach((b) => b.addEventListener('click', () => setAcct(b.dataset.v)));
    // numbers follow the page language (comma decimals in Azerbaijani, dot in English)
    new MutationObserver(() => {
      const P = parse(px.value), L = parse(lot.value), i = I[sym.value];
      if (P > 0) px.value = fmtIn(P, digits(i));
      if (L > 0) lot.value = fmtIn(L, 2);
      calc();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    lot.value = fmtIn(1, 2);
    loadPrice();
    place(lotR, lot, lotScale);
    place(pxR, px, pxScale);
    calc();
  }
}

// floating QR card: minimise shrinks it to a small pill (remembered for the visit); the pill opens it again
(() => {
  const card = document.getElementById('qrFloat');
  if (!card) return;
  const minBtn = document.getElementById('qrMin'), openBtn = document.getElementById('qrOpen');
  const set = (min, focus) => {
    card.classList.toggle('is-min', min);
    openBtn.setAttribute('aria-expanded', !min);
    try { min ? sessionStorage.setItem('qrMin', '1') : sessionStorage.removeItem('qrMin'); } catch (e) {}
    if (focus) (min ? openBtn : minBtn).focus();
  };
  let saved = false;
  try { saved = !!sessionStorage.getItem('qrMin'); } catch (e) {}
  set(saved, false);
  minBtn.addEventListener('click', () => set(true, true));
  openBtn.addEventListener('click', () => set(false, true));
})();
