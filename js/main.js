/* ═══════════════════════════════════════════════════════════════
   DEV.ZAK — JavaScript principal (V2)
   Chargé sur toutes les pages : chaque module vérifie la présence
   de ses éléments avant de s'initialiser.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var I18N_ON = !document.body.hasAttribute('data-i18n-off') && !!window.DZ_I18N;
  var WA = window.DZ_WA || '22892101969';

  /* ── Langue ─────────────────────────────────────────────────── */
  var lang = 'fr';
  try { var saved = localStorage.getItem('devzak_lang'); if (saved === 'fr' || saved === 'en') lang = saved; } catch (e) { /* stockage indisponible */ }

  function t(key) {
    var d = window.DZ_I18N;
    if (!d) return key;
    if (d[lang] && d[lang][key] !== undefined) return d[lang][key];
    return (d.fr && d.fr[key] !== undefined) ? d.fr[key] : key;
  }

  function applyTranslations() {
    if (!I18N_ON) return;
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-ph]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
    $$('[data-i18n-label]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-label'))); });
    $$('.lang-btn').forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.documentElement.lang = lang;
    startTyped();
    renderEstimate();
  }

  function setLang(l) {
    lang = l;
    try { localStorage.setItem('devzak_lang', l); } catch (e) { /* ignore */ }
    applyTranslations();
  }

  /* ── Loader ─────────────────────────────────────────────────── */
  function initLoader() {
    var loader = $('#dz-loader');
    if (!loader) return;
    var done = false;
    var hide = function () { if (done) return; done = true; loader.classList.add('hidden'); };
    var start = Date.now();
    window.addEventListener('load', function () { setTimeout(hide, Math.max(0, 700 - (Date.now() - start))); });
    setTimeout(hide, 2500);
  }

  /* ── Curseur personnalisé (souris uniquement) ───────────────── */
  function initCursor() {
    var cursor = $('#dz-cursor');
    if (!cursor || !finePointer || reduceMotion) return;
    var dot = $('.dz-cursor-dot', cursor), ring = $('.dz-cursor-ring', cursor);
    var mx = -100, my = -100, rx = -100, ry = -100;
    document.body.classList.add('has-cursor');
    document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; dot.style.left = mx + 'px'; dot.style.top = my + 'px'; }, { passive: true });
    (function loop() { rx += (mx - rx) * 0.14; ry += (my - ry) * 0.14; ring.style.left = rx + 'px'; ring.style.top = ry + 'px'; requestAnimationFrame(loop); })();
    var sel = 'a, button, summary, label, input, select, textarea, .hero-card, .service-card, .chip';
    document.addEventListener('mouseover', function (e) { if (e.target.closest && e.target.closest(sel)) document.body.classList.add('cursor-hover'); });
    document.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest(sel)) document.body.classList.remove('cursor-hover'); });
  }

  /* ── Particules du hero (pausées hors écran / onglet masqué) ── */
  function initParticles() {
    var canvas = $('#particles-canvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), parts = [], mouse = { x: null, y: null };
    var running = false, visible = true;
    var MAX_DIST = 130;

    function resize() {
      w = canvas.offsetWidth; h = canvas.offsetHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = w < 700 ? 34 : 70;
      while (parts.length < count) parts.push(spawn());
      parts.length = count;
    }
    function spawn() {
      return { x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
               r: Math.random() * 2.2 + 0.8, a: Math.random() * 0.6 + 0.2, c: Math.random() > 0.5 ? '59,130,246' : '6,182,212' };
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      var i, j, p, q, dx, dy, d;
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        if (mouse.x !== null) { dx = p.x - mouse.x; dy = p.y - mouse.y; d = Math.sqrt(dx * dx + dy * dy); if (d < 90) { p.x += dx * 0.03; p.y += dy * 0.03; } }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fillStyle = 'rgba(' + p.c + ',' + p.a + ')'; ctx.fill();
      }
      for (i = 0; i < parts.length; i++) {
        for (j = i + 1; j < parts.length; j++) {
          p = parts[i]; q = parts[j]; dx = p.x - q.x; dy = p.y - q.y; d = Math.sqrt(dx * dx + dy * dy);
          if (d < MAX_DIST) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.strokeStyle = 'rgba(59,130,246,' + ((1 - d / MAX_DIST) * 0.25) + ')'; ctx.lineWidth = 0.8; ctx.stroke(); }
        }
      }
      if (running) requestAnimationFrame(frame);
    }
    function sync() {
      var should = visible && !document.hidden && !reduceMotion;
      if (should && !running) { running = true; requestAnimationFrame(frame); }
      else if (!should) { running = false; }
    }
    resize();
    if (reduceMotion) { frame(); } else { sync(); }
    window.addEventListener('resize', function () { resize(); if (reduceMotion) frame(); }, { passive: true });
    document.addEventListener('visibilitychange', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; sync(); }).observe(canvas);
    }
    canvas.parentElement.addEventListener('mousemove', function (e) { var r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; }, { passive: true });
    canvas.parentElement.addEventListener('mouseleave', function () { mouse.x = null; mouse.y = null; });
  }

  /* ── Texte dactylographié ───────────────────────────────────── */
  var typedToken = 0;
  function startTyped() {
    var el = $('#typed-text');
    if (!el || !window.DZ_I18N) return;
    var strings = t('typed');
    if (!Array.isArray(strings)) return;
    var token = ++typedToken;
    if (reduceMotion) { el.textContent = strings[0]; return; }
    var si = 0, ci = 0, del = false;
    (function tick() {
      if (token !== typedToken) return;
      var cur = strings[si], delay = del ? 38 : 80;
      if (!del) { ci++; el.textContent = cur.slice(0, ci); if (ci === cur.length) { del = true; delay = 1700; } }
      else { ci--; el.textContent = cur.slice(0, ci); if (ci === 0) { del = false; si = (si + 1) % strings.length; delay = 350; } }
      setTimeout(tick, delay);
    })();
  }

  /* ── Apparition au défilement ───────────────────────────────── */
  function initReveal() {
    var els = $$('.reveal, .reveal-left, .reveal-right');
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('visible'); }); return; }
    var idx = 0;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, i = idx++ % 4;
        el.style.transitionDelay = (i * 70) + 'ms';
        el.classList.add('visible');
        setTimeout(function () { el.style.transitionDelay = ''; }, 1000);
        obs.unobserve(el);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (e) { obs.observe(e); });
  }

  /* ── Barre de navigation, progression, retour en haut ───────── */
  function initScroll() {
    var nav = $('.navbar'), prog = $('.scroll-progress span'), top = $('#to-top');
    var ticking = false;
    function update() {
      var y = window.scrollY || document.documentElement.scrollTop;
      if (nav) nav.classList.toggle('scrolled', y > 30);
      if (top) top.classList.toggle('show', y > 700);
      if (prog) {
        var total = document.documentElement.scrollHeight - window.innerHeight;
        prog.style.transform = 'scaleX(' + (total > 0 ? Math.min(y / total, 1) : 0) + ')';
      }
      ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
    if (top) top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });
  }

  /* ── Lien actif selon la section visible (accueil) ──────────── */
  function initScrollSpy() {
    if (!document.body.classList.contains('home') || !('IntersectionObserver' in window)) return;
    var map = {};
    $$('.nav-links a[href^="#"]').forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        $$('.nav-links a.active').forEach(function (a) { a.classList.remove('active'); });
        var id = en.target.id;
        var link = map[id] || (id === 'services' || id === 'why' ? map.services : null) || (id === 'estimate' ? map.contact : null);
        if (link) link.classList.add('active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { obs.observe(s); });
  }

  /* ── Menu mobile + méga-menu ────────────────────────────────── */
  function initNavMenus() {
    var btn = $('#nav-hamburger'), nav = $('#mobile-nav'), close = $('#mobile-nav-close');
    function setOpen(open) {
      if (!btn || !nav) return;
      btn.classList.toggle('open', open); nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
      if (open && close) close.focus(); else if (!open) btn.focus({ preventScroll: true });
    }
    if (btn && nav) {
      btn.addEventListener('click', function () { setOpen(!nav.classList.contains('open')); });
      if (close) close.addEventListener('click', function () { setOpen(false); });
      $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { btn.classList.remove('open'); nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }); });
    }
    var dd = $('.nav-dropdown'), ddBtn = dd && $('.nav-dropdown-btn', dd);
    if (dd && ddBtn) {
      ddBtn.addEventListener('click', function (e) { e.stopPropagation(); var o = dd.classList.toggle('open'); ddBtn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
      document.addEventListener('click', function (e) { if (!dd.contains(e.target)) { dd.classList.remove('open'); ddBtn.setAttribute('aria-expanded', 'false'); } });
      $$('a', dd).forEach(function (a) { a.addEventListener('click', function () { dd.classList.remove('open'); }); });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (nav && nav.classList.contains('open')) setOpen(false);
      if (dd && dd.classList.contains('open')) { dd.classList.remove('open'); if (ddBtn) { ddBtn.setAttribute('aria-expanded', 'false'); ddBtn.focus(); } }
    });
  }

  /* ── Compteurs animés ───────────────────────────────────────── */
  function initCounters() {
    var els = $$('.stat-num[data-target]');
    if (!els.length) return;
    function run(el) {
      var target = parseInt(el.getAttribute('data-target'), 10), suffix = el.getAttribute('data-suffix') || '';
      if (reduceMotion) { el.textContent = target + suffix; return; }
      var dur = 1400, t0 = null;
      (function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min((ts - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    }
    if (!('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { run(en.target); obs.unobserve(en.target); } });
    }, { threshold: 0.5 });
    els.forEach(function (el) { obs.observe(el); });
  }

  /* ── Filtre des services ────────────────────────────────────── */
  function initFilter() {
    var bar = $('.filter-bar'), grid = $('#services-grid');
    if (!bar || !grid) return;
    var cards = $$('.service-card', grid);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('.filter-btn');
      if (!b) return;
      $$('.filter-btn', bar).forEach(function (x) { x.classList.toggle('active', x === b); });
      var f = b.getAttribute('data-filter');
      cards.forEach(function (c) {
        var show = f === 'all' || c.getAttribute('data-cat') === f;
        c.hidden = !show;
        if (show) { c.classList.add('visible'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
      });
    });
  }

  /* ── Effets d'inclinaison et boutons magnétiques ────────────── */
  function initTilt() {
    if (!finePointer || reduceMotion) return;
    $$('.service-card, .why-card, .portfolio-card').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-y * 5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateY(-5px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ── Configurateur de projet → WhatsApp ─────────────────────── */
  var estForm = null;
  function estimateMessage() {
    if (!estForm) return { lines: [], text: '' };
    var services = $$('input[name="est-service"]:checked', estForm).map(function (i) { return t('opt_' + i.value); });
    var timeInput = $('input[name="est-time"]:checked', estForm);
    var time = timeInput ? t('est_t' + timeInput.value) : '';
    var org = ($('#est-org') || {}).value || '';
    org = org.trim();
    var fr = lang === 'fr';
    var text = (fr ? 'Bonjour Dev.zak, je souhaite un devis.\n\n*Projet :* ' : 'Hello Dev.zak, I would like a quote.\n\n*Project:* ') + services.join(', ') +
      '\n*' + (fr ? 'Échéance' : 'Timeline') + ' :* ' + time + (org ? '\n*' + (fr ? 'Structure' : 'Business') + ' :* ' + org : '');
    var lines = services.slice();
    if (services.length) { if (time) lines.push(time); if (org) lines.push(org); }
    return { lines: lines, count: services.length, text: text };
  }
  function renderEstimate() {
    var list = $('#est-list'), empty = $('#est-empty'), send = $('#est-send');
    if (!estForm || !list) return;
    var m = estimateMessage();
    list.innerHTML = '';
    m.lines.forEach(function (l) { var li = document.createElement('li'); li.textContent = l; list.appendChild(li); });
    var has = m.count > 0;
    if (empty) empty.style.display = has ? 'none' : 'block';
    if (send) {
      send.setAttribute('aria-disabled', has ? 'false' : 'true');
      send.href = has ? 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m.text) : 'https://wa.me/' + WA;
    }
  }
  function initEstimate() {
    estForm = $('#est-form');
    if (!estForm) return;
    estForm.addEventListener('change', renderEstimate);
    estForm.addEventListener('input', renderEstimate);
    var send = $('#est-send');
    if (send) send.addEventListener('click', function (e) {
      if (send.getAttribute('aria-disabled') === 'true') {
        e.preventDefault();
        var em = $('#est-empty'); if (em) { em.style.color = '#FCA5A5'; setTimeout(function () { em.style.color = ''; }, 1800); }
      }
    });
    renderEstimate();
  }

  /* ── Formulaire de contact → WhatsApp ───────────────────────── */
  function initContactForm() {
    var form = $('#contact-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('button[type=submit]', form);
      var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
      var name = v('name'), email = v('email'), phone = v('phone'), service = v('service'), message = v('message');
      var fr = lang === 'fr';
      var flash = function (txt, color) {
        btn.textContent = txt; btn.style.background = color;
        setTimeout(function () { btn.textContent = t('form_submit'); btn.style.background = ''; }, 2600);
      };
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!name || !emailOk || !message) { flash(t('form_required'), '#EA580C'); (!name ? form.elements.name : !emailOk ? form.elements.email : form.elements.message).focus(); return; }
      var label = service ? t('opt_' + service) : (fr ? 'Non précisé' : 'Not specified');
      var text = fr
        ? '*Nouveau message depuis Dev.zak*\n\n*Nom :* ' + name + '\n*E-mail :* ' + email + '\n*Téléphone :* ' + (phone || 'Non renseigné') + '\n*Service :* ' + label + '\n\n*Message :*\n' + message
        : '*New message from Dev.zak*\n\n*Name:* ' + name + '\n*Email:* ' + email + '\n*Phone:* ' + (phone || 'Not provided') + '\n*Service:* ' + label + '\n\n*Message:*\n' + message;
      var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
      var win = window.open(url, '_blank', 'noopener,noreferrer');
      if (!win) window.location.href = url;
      flash(t('form_redirect'), '#16A34A');
      setTimeout(function () { form.reset(); }, 3000);
    });
  }

  /* ── Initialisation ─────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    initLoader();
    initCursor();
    initScroll();
    initScrollSpy();
    initNavMenus();
    initReveal();
    initCounters();
    initFilter();
    initTilt();
    initEstimate();
    initContactForm();
    initParticles();
    if (I18N_ON) {
      $$('.lang-btn').forEach(function (b) { b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); }); });
      applyTranslations();
    } else {
      startTyped();
    }
  });
})();
