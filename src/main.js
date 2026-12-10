import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { webglOK, startLoader, startHero, startGradient } from './scene.js';
import { mountScenes } from './scenes.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const gl = webglOK();
document.documentElement.classList.add('js');
const PAGE = document.body.dataset.page || 'index';
// Set by the WordPress theme; absent on the static build.
const WP = window.CX_WP || null;
const samePath = (u) => u.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '');
$$('.yr').forEach((e) => { e.textContent = new Date().getFullYear(); });
const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };

/* ---------------- split headings into words (keeps <em>) ---------------- */
function splitWords(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.textContent = part; w.appendChild(i); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  walk(el);
}
$$('.split').forEach(splitWords);

/* ---------------- loader (home page, first visit per session) ---------------- */
const loaderEl = $('#loader');
const useLoader = !!loaderEl && !store.get('cx-seen');
if (loaderEl && !useLoader) loaderEl.remove();
if (useLoader) {
  document.body.classList.add('loading');
  store.set('cx-seen', '1');
  let stopLoader = null;
  if (gl) { try { stopLoader = startLoader($('#loader-canvas')); } catch (e) { console.warn(e); } }
  const fill = $('#loader-fill'), num = $('#loader-num');
  let shown = 0, target = 60, finished = false;
  const minTime = reduced ? 300 : 2200, t0 = performance.now();
  const finishLoader = () => {
    if (finished) return; finished = true;
    gsap.to('#loader-canvas', { scale: 1.6, opacity: 0, duration: .9, ease: 'power3.in' });
    setTimeout(() => {
      loaderEl.classList.add('done');
      document.body.classList.remove('loading');
      document.documentElement.classList.add('arrived');
      setTimeout(() => { stopLoader && stopLoader(); loaderEl.remove(); }, 1000);
      boot();
    }, reduced ? 0 : 450);
  };
  const tickLoader = () => {
    const timeShare = Math.min((performance.now() - t0) / minTime, 1) * 100;
    const goal = Math.min(target, timeShare, 100);
    shown += (goal - shown) * .12;
    if (goal >= 99.5 && shown > 99) shown = 100;
    fill.style.width = shown + '%'; num.textContent = Math.round(shown);
    if (shown >= 100) return finishLoader();
    requestAnimationFrame(tickLoader);
  };
  setTimeout(() => { target = 100; }, 4000);
  Promise.all([
    new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))),
    document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve(),
  ]).then(() => { target = 100; });
  requestAnimationFrame(tickLoader);
} else {
  // other pages and repeat visits: lift the red curtain, then start
  const go = () => { document.documentElement.classList.add('arrived'); boot(); };
  queueMicrotask(go); // after this module has finished evaluating
}

/* ---------------- page transitions: a red curtain between pages ---------------- */
function initTransitions() {
  addEventListener('pageshow', (e) => { if (e.persisted) document.documentElement.classList.remove('leaving'); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (WP) {
      // internal WordPress page: same origin, not admin, not a file download
      let u; try { u = new URL(a.href); } catch (err) { return; }
      if (u.origin !== location.origin || /\/wp-(admin|login)|\.\w{2,5}$/.test(u.pathname) || a.hasAttribute('download')) return;
      if (samePath(u) && u.hash) return;
    } else {
      if (!/^[\w-]+\.html(#.*)?$/.test(href)) return;
      const [file, hash] = href.split('#');
      const here = location.pathname.split('/').pop() || 'index.html';
      if (file === here && hash) return; // same-page anchor: smooth scroll handles it
    }
    e.preventDefault();
    closeMenu();
    if (reduced) { location.href = href; return; }
    document.documentElement.classList.add('leaving');
    setTimeout(() => { location.href = href; }, 520);
  });
}

/* ---------------- smooth scroll ---------------- */
let lenis = null;
function initScroll() {
  if (!reduced) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 1, touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const here = location.pathname.split('/').pop() || 'index.html';
  $$('a[href*="#"]').forEach((a) => a.addEventListener('click', (e) => {
    let id = a.getAttribute('href');
    if (!id.startsWith('#')) {
      if (WP) { let u; try { u = new URL(a.href); } catch (err) { return; } if (!samePath(u) || !u.hash) return; id = u.hash; }
      else { const [f, h] = id.split('#'); if (f !== here || !h) return; id = '#' + h; }
    }
    if (id.length < 2 && id !== '#') return;
    const el = id === '#top' || id === '#' ? 0 : $(id);
    if (el === null) return;
    e.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(el, { offset: el === 0 ? 0 : -70, duration: 1.4 });
    else (el === 0 ? scrollTo({ top: 0 }) : el.scrollIntoView());
    try { history.replaceState(null, '', id === '#top' ? location.pathname : id); } catch (err) {}
  }));
}

/* ---------------- nav: hide on scroll down, active section ---------------- */
function initNav() {
  const nav = $('#nav'); let lastY = 0;
  const prog = $('#progress-fill');
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('hide', y > lastY && y > 400 && !$('#menu').classList.contains('open'));
    lastY = y;
    const h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const PARENT = document.body.dataset.parent || '';
  $$('[data-p]').forEach((a) => { const on = a.dataset.p === PAGE || (!!PARENT && a.dataset.p === PARENT && !a.closest('.dd-panel,.menu-sub')); a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); });
  const burger = $('#burger'), menu = $('#menu');
  burger.addEventListener('click', () => {
    const open = !menu.classList.contains('open');
    menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open);
    if (lenis) open ? lenis.stop() : lenis.start();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
}
function closeMenu() {
  const menu = $('#menu'); if (!menu.classList.contains('open')) return;
  menu.classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true');
  lenis && lenis.start();
}

/* ---------------- hero ---------------- */
let hero = null;
function initHero() {
  if (!$('#hero')) return;
  if (gl) { try { hero = startHero($('#hero-canvas')); } catch (e) { console.warn(e); } }
  if (reduced) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.hero-title .line>span', { yPercent: 115, duration: 1.4, stagger: .1 })
    .fromTo('.hero .reveal-up', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: .1 }, '-=1.1')
    .from('.hero-practices li', { y: 20, opacity: 0, duration: .9, stagger: .06 }, '-=.9')
    .from('#nav', { y: -30, opacity: 0, duration: 1 }, '-=1.2');
  ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true,
    onUpdate: (s) => { hero && hero.setScroll(s.progress); } });
  gsap.to('.hero-inner', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
}

/* ---------------- generic reveals ---------------- */
function initReveals() {
  if (reduced) return;
  $$('.split').forEach((el) => {
    gsap.from($$('.w>span', el), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .035,
      scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  $$('main .reveal-up').forEach((el) => {
    if (el.closest('.hero')) return;
    gsap.to(el, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
  });
  $$('.phero').forEach((ph) => {
    gsap.to($('.phero-scene', ph), { yPercent: 18, scale: 1.08, ease: 'none', scrollTrigger: { trigger: ph, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to($('.phero-in', ph), { yPercent: -20, opacity: .15, ease: 'none', scrollTrigger: { trigger: ph, start: 'top top', end: 'bottom top', scrub: true } });
  });
  $$('.reel').forEach((r) => {
    gsap.fromTo(r, { clipPath: 'inset(10% 7% 10% 7% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none', scrollTrigger: { trigger: r, start: 'top 95%', end: 'top 45%', scrub: true } });
    gsap.fromTo($('.scene', r), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: r, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('.prows li').forEach((li) => gsap.from(li, { x: -40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: li, start: 'top 94%' } }));
  const groups = [['.redband-grid', '.rb'], ['.vmp', '.vmp-card'], ['.prod-grid', '.pcard-l'], ['.office-cards', '.oc'], ['.values', '.value'], ['.group-grid', '.gcard'], ['.work-grid', '.case'], ['.ind-grid', '.ind'], ['.partner-grid', '.partner'], ['.stats', '.stat'], ['.k3-stats', 'div']];
  groups.forEach(([wrap, item]) => $$(wrap).forEach((w) => {
    gsap.from($$(item, w), { y: 50, opacity: 0, duration: 1, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: w, start: 'top 85%' } });
  }));
}
if (reduced) $$('.reveal-up').forEach((el) => { el.style.opacity = 1; el.style.transform = 'none'; });

/* ---------------- practices: pinned horizontal scroll ---------------- */
function initPractices() {
  const track = $('#practices-track'), now = $('#pc-now');
  if (!track) return;
  const cards = $$('.pcard', track);
  const mm = gsap.matchMedia();
  mm.add('(min-width: 721px) and (prefers-reduced-motion: no-preference)', () => {
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const tween = gsap.to(track, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '#practices', start: 'top top', end: () => '+=' + dist(), pin: '.practices-pin', scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (s) => { now.textContent = String(Math.min(5, Math.floor(s.progress * 4.999) + 1)).padStart(2, '0'); } } });
    cards.forEach((c) => {
      gsap.from(c, { rotateY: -18, z: -120, opacity: .35, ease: 'none', transformPerspective: 1200,
        scrollTrigger: { trigger: c, containerAnimation: tween, start: 'left 100%', end: 'left 55%', scrub: true } });
    });
    return () => {};
  });
  mm.add('(max-width: 720px), (prefers-reduced-motion: reduce)', () => {
    const pin = $('.practices-pin');
    pin.style.overflowX = 'auto'; pin.style.scrollSnapType = 'x mandatory';
    track.style.paddingBottom = '8px';
    cards.forEach((c) => { c.style.scrollSnapAlign = 'center'; });
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) now.textContent = String(cards.indexOf(e.target) + 1).padStart(2, '0'); }), { root: pin, threshold: .6 });
    cards.forEach((c) => io.observe(c));
    return () => { io.disconnect(); pin.style.overflowX = ''; pin.style.scrollSnapType = ''; };
  });
}

/* ---------------- framework: layers separate on scroll ---------------- */
function initFramework() {
  const stack = $('#stack'); if (!stack) return; const layers = $$('.layer', stack);
  const set = (p) => {
    stack.style.setProperty('--spread', (14 + p * 34) + 'px');
    stack.style.transform = `rotateX(${62 - p * 8}deg) rotateZ(${-44 + p * 14}deg)`;
    const lit = Math.floor((1 - p) * layers.length);
    layers.forEach((l, i) => l.classList.toggle('lit', i > 0 && i >= lit && p > .05));
  };
  set(reduced ? .6 : 0);
  if (reduced) return;
  ScrollTrigger.create({ trigger: '#framework', start: 'top 80%', end: 'bottom 40%', scrub: true, onUpdate: (s) => set(s.progress) });
  if (fine) {
    const scene = $('.stack-scene');
    scene.addEventListener('pointermove', (e) => {
      const r = scene.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      gsap.to(scene, { rotateY: x * 10, rotateX: -y * 8, duration: .8, ease: 'power3.out' });
    });
    scene.addEventListener('pointerleave', () => gsap.to(scene, { rotateY: 0, rotateX: 0, duration: 1 }));
  }
}

/* ---------------- lifecycle progress ---------------- */
function initLifecycle() {
  const steps = $('#steps'); if (!steps) return; const items = $$('li', steps);
  const set = (p) => {
    steps.style.setProperty('--prog', (p * 100) + '%');
    const n = Math.round(p * items.length);
    items.forEach((li, i) => li.classList.toggle('on', i < n));
  };
  if (reduced) return set(1);
  ScrollTrigger.create({ trigger: steps, start: 'top 75%', end: 'bottom 60%', scrub: true, onUpdate: (s) => set(s.progress) });
}

/* ---------------- counters ---------------- */
function initCounters() {
  const fmt = (n) => n.toLocaleString('en-US');
  $$('.count').forEach((el) => {
    const to = +el.dataset.to, suf = el.dataset.suffix || '';
    if (reduced) { el.textContent = fmt(to) + suf; return; }
    const o = { v: 0 };
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(Math.round(o.v)) + suf; }, onComplete: () => { el.textContent = fmt(to) + suf; } }) });
  });
}

/* ---------------- work filters ---------------- */
function initFilters() {
  const btns = $$('.filters button'), cases = $$('.case');
  if (!btns.length) return;
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    const f = b.dataset.f;
    cases.forEach((c) => c.classList.toggle('hide', f !== 'all' && !c.dataset.cat.split(' ').includes(f)));
    if (!reduced) gsap.fromTo(cases.filter((c) => !c.classList.contains('hide')), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'expo.out', stagger: .05 });
    ScrollTrigger.refresh();
  }));
}

/* ---------------- 3D tilt, magnetic buttons, cursor ---------------- */
function initPointer() {
  if (!fine || reduced) return;
  $$('.tilt').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
      gsap.to(el, { rotateY: (x - .5) * 10, rotateX: -(y - .5) * 10, transformPerspective: 900, duration: .6, ease: 'power3.out' });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { rotateY: 0, rotateX: 0, duration: .9, ease: 'elastic.out(1,.6)' }));
  });
  $$('.magnetic').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .5, ease: 'power3.out' });
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1,.5)' }));
  });
  const cur = $('.cursor');
  const xs = gsap.quickTo(cur, 'x', { duration: .25, ease: 'power3' }), ys = gsap.quickTo(cur, 'y', { duration: .25, ease: 'power3' });
  addEventListener('pointermove', (e) => { cur.classList.add('on'); xs(e.clientX); ys(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => { cur.classList.toggle('big', !!e.target.closest('a,button,.tilt,label')); });
}

/* ---------------- contact form ---------------- */
function initForm() {
  const form = $('#contact-form'), note = $('#form-note');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    ['#f-name', '#f-email', '#f-msg'].forEach((id) => {
      const el = $(id), f = el.closest('.field');
      const bad = !el.value.trim() || (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));
      f.classList.toggle('err', bad); if (bad) ok = false;
    });
    if (!ok) { note.className = 'form-note bad'; note.textContent = 'Please add your name, a valid work email and a short note about your project.'; return; }
    const d = new FormData(form);
    if (WP && WP.ajax) {
      // WordPress: the theme emails the enquiry and keeps a copy under Enquiries.
      d.set('needs', d.getAll('need').join(', ')); d.append('action', 'cx_contact'); d.append('_cx', WP.nonce);
      const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
      note.className = 'form-note'; note.textContent = 'Sending…';
      fetch(WP.ajax, { method: 'POST', body: d, credentials: 'same-origin' })
        .then((r) => r.json())
        .then((r) => {
          note.className = 'form-note ' + (r.success ? 'ok' : 'bad');
          note.textContent = (r.data && r.data.message) || (r.success ? 'Thank you. We will be in touch shortly.' : 'Sorry, something went wrong. Please email info@covxess.com.');
          if (r.success) form.reset();
        })
        .catch(() => { note.className = 'form-note bad'; note.textContent = 'Sorry, we could not send that. Please email info@covxess.com directly.'; })
        .finally(() => { btn.disabled = false; });
      return;
    }
    const needs = d.getAll('need').join(', ') || 'Not specified';
    const body = `Name: ${d.get('name')}\nOrganisation: ${d.get('org') || '-'}\nEmail: ${d.get('email')}\nInterested in: ${needs}\n\n${d.get('message')}`;
    const href = `mailto:info@covxess.com?subject=${encodeURIComponent('Project enquiry from ' + d.get('name'))}&body=${encodeURIComponent(body)}`;
    note.className = 'form-note ok';
    note.textContent = `Thank you, ${String(d.get('name')).split(' ')[0]}. Your email app should open with this enquiry addressed to info@covxess.com. If it doesn't, write to us there directly.`;
    const a = document.createElement('a'); a.href = href; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  });
}

/* ---------------- PWA: service worker + install ---------------- */
function initPWA() {
  try {
    if ('serviceWorker' in navigator && window.isSecureContext && window.top === window.self && !location.hostname.endsWith('claude.ai') && !location.hostname.includes('claudeusercontent')) {
      navigator.serviceWorker.register(WP ? WP.sw : 'sw.js', WP ? { scope: WP.home } : undefined).catch(() => {});
    }
  } catch (e) { /* sandboxed preview */ }
  let deferred = null; const btn = $('#install-btn'); if (!btn) return;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; btn.hidden = false; });
  btn.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; btn.hidden = true; });
}

/* ---------------- boot after the loader ---------------- */
let booted = false;
function boot() {
  if (booted) return; booted = true;
  mountScenes();
  initTransitions(); initScroll(); initNav(); initPractices(); initHero(); initReveals(); initFramework();
  initLifecycle(); initCounters(); initFilters(); initPointer(); initForm(); initPWA();
  if (gl && $('#cta-canvas')) { try { startGradient($('#cta-canvas')); } catch (e) { console.warn(e); } }
  requestAnimationFrame(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
}
