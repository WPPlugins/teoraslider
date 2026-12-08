/*
 * Showcase Slider — a cover-flow style slider.
 *
 * One wide slide sits in the centre; its neighbours peek in on both sides.
 * The whole state is one number, `pos` (the index in the centre, fractional
 * while moving). Each slide gets its signed distance d from `pos` (wrapped
 * with Loop) and from it: an offset that keeps an even Gap between the
 * centre slide and the smaller side slides, a scale (Size), a dim layer
 * (Dim) and, with Cover flow, a 3D turn toward the centre (Turn). All of
 * them saturate after one step, so slides further out just line up.
 *
 * A tween (clicks, arrows, bullets, keys, autoplay) and a drag both move
 * `pos`; one requestAnimationFrame loop runs only while something moves and
 * also drives the autoplay clock, which pauses off screen, in a hidden tab,
 * while dragging, on hover (if set) and with keyboard focus inside. Only the
 * centre slide shows its text, which glides in once the slide has arrived.
 *
 * Registered in Teora as "showcase-slider".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-showcase-slider-styles';
  const RISE = 'cubic-bezier(.2,.7,.2,1)';
  const STYLES = `
.tsw {
  --tsw-bg: #0e0f13; --tsw-fg: #fff; --tsw-accent: #fff; --tsw-btn: #fff; --tsw-btn-fg: #111; --tsw-nav: #fff;
  --tsw-ov: #000; --tsw-grad: .75; --tsw-radius: 14px; --tsw-title: 30px; --tsw-text: 16px; --tsw-weight: 400;
  --tsw-sw: 600px; --tsw-sh: 400px; --tsw-vpad: 32px; --tsw-gap: 36px; --tsw-shadow: .4;
  --tsw-font: "Inter", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif;
  position: relative; width: 100%; height: 100%; overflow: hidden; isolation: isolate; background: var(--tsw-bg); color: var(--tsw-fg);
  font-family: inherit; touch-action: pan-y; outline: none;
}
.tsw *, .tsw *::before, .tsw *::after { box-sizing: border-box; }
.tsw [hidden] { display: none !important; }
.tsw[data-font="serif"] { --tsw-font: "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif; }
.tsw[data-font="inherit"] { --tsw-font: inherit; }
.tsw-drag { cursor: grab; }
.tsw-dragging, .tsw-dragging * { cursor: grabbing !important; user-select: none; }

.tsw-stage { position: absolute; inset: 0; perspective: 1400px; perspective-origin: 50% 50%; }
.tsw-slide {
  position: absolute; left: 50%; top: var(--tsw-vpad); width: var(--tsw-sw); height: var(--tsw-sh); margin-left: calc(var(--tsw-sw) / -2);
  border-radius: var(--tsw-radius); overflow: hidden; background: #222; will-change: transform; backface-visibility: hidden;
  /* Sized to the free space under the slides (--tsw-gap) so it fades out before the clipped edge. */
  box-shadow: 0 calc(var(--tsw-gap) * .3) calc(var(--tsw-gap) * .7) calc(var(--tsw-gap) * -.3) rgba(0,0,0,calc(var(--tsw-shadow) * 1.3)),
    0 calc(var(--tsw-gap) * .1) calc(var(--tsw-gap) * .3) calc(var(--tsw-gap) * -.1) rgba(0,0,0,calc(var(--tsw-shadow) * .6));
  transform-style: preserve-3d;
}
.tsw-side { cursor: pointer; }
.tsw .tsw-img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; margin: 0; padding: 0; border: 0;
  object-fit: cover; user-select: none; -webkit-user-drag: none; pointer-events: none;
}
.tsw-dim { position: absolute; inset: 0; z-index: 3; background: var(--tsw-bg); opacity: 0; pointer-events: none; }
.tsw a.tsw-cover { position: absolute; inset: 0; z-index: 2; }

.tsw-content {
  position: absolute; left: 0; right: 0; bottom: 0; z-index: 2; display: flex; flex-direction: column; align-items: flex-start;
  padding: calc(var(--tsw-text) * 4) calc(var(--tsw-text) * 2) calc(var(--tsw-text) * 1.75); pointer-events: none;
}
.tsw-content::before {
  content: ""; position: absolute; inset: 0; z-index: -1; opacity: var(--tsw-grad);
  background: linear-gradient(to top, var(--tsw-ov) 0%, color-mix(in srgb, var(--tsw-ov) 55%, transparent) 45%, transparent 100%);
}
.tsw[data-place="center"] .tsw-content { top: 0; justify-content: center; padding-top: calc(var(--tsw-text) * 2); }
.tsw[data-place="center"] .tsw-content::before { background: var(--tsw-ov); opacity: calc(var(--tsw-grad) * .55); }
.tsw[data-align="center"] .tsw-content { align-items: center; text-align: center; }
.tsw-inner { display: flex; flex-direction: column; align-items: inherit; gap: calc(var(--tsw-text) * .6); max-width: 46em; pointer-events: auto; }
.tsw .tsw-title {
  margin: 0; font-family: var(--tsw-font); font-size: var(--tsw-title); font-weight: var(--tsw-weight); line-height: 1.18;
  letter-spacing: -.01em; color: inherit; text-wrap: balance;
}
.tsw .tsw-title strong { font-weight: 700; color: var(--tsw-accent); }
.tsw .tsw-text { margin: 0; max-width: 40em; font-size: var(--tsw-text); line-height: 1.55; color: color-mix(in srgb, var(--tsw-fg) 86%, transparent); text-wrap: pretty; }
.tsw .tsw-btn {
  display: inline-flex; align-items: center; justify-content: center; min-height: 42px; margin-top: calc(var(--tsw-text) * .3); padding: 0 22px;
  border-radius: 999px; background: var(--tsw-btn); color: var(--tsw-btn-fg); font-size: max(12px, calc(var(--tsw-text) * .85)); font-weight: 600;
  line-height: 1; text-decoration: none; cursor: pointer; transition: transform .3s ${RISE}, opacity .3s ease;
}
.tsw .tsw-btn:hover { transform: translateY(-2px); }
.tsw .tsw-btn:focus-visible, .tsw a.tsw-cover:focus-visible { outline: 2px solid var(--tsw-fg); outline-offset: -4px; }
.tsw span.tsw-btn { cursor: default; }

/* Text entrance: only the centre slide shows its text. */
.tsw-inner > * { opacity: 0; transition: opacity .3s ease, transform .3s ease; }
.tsw[data-intro="glide"] .tsw-inner > * { transform: translateX(36px); }
.tsw[data-intro="rise"] .tsw-inner > * { transform: translateY(20px); }
.tsw[data-intro="none"] .tsw-inner > * { transition: none; }
.tsw .tsw-shown .tsw-inner > * { opacity: 1; transform: none; transition: opacity .8s ease var(--d, 0s), transform 1s ${RISE} var(--d, 0s); }
.tsw[data-intro="none"] .tsw-shown .tsw-inner > * { transition: none; }

/* Arrows */
.tsw button.tsw-arrow {
  all: unset; box-sizing: border-box; position: absolute; top: calc(var(--tsw-vpad) + var(--tsw-sh) / 2); z-index: 200; display: flex; align-items: center; justify-content: center;
  width: 48px; height: 48px; margin-top: -24px; border-radius: 50%; color: var(--tsw-nav); cursor: pointer;
  background: color-mix(in srgb, var(--tsw-bg) 45%, transparent); border: 1px solid color-mix(in srgb, var(--tsw-nav) 35%, transparent);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); transition: background-color .25s ease, border-color .25s ease, opacity .25s ease, transform .3s ${RISE};
}
.tsw button.tsw-prev { left: calc(50% - var(--tsw-sw) / 2 - 24px); }
.tsw button.tsw-next { right: calc(50% - var(--tsw-sw) / 2 - 24px); }
.tsw[data-arrows="edges"] button.tsw-prev { left: 16px; }
.tsw[data-arrows="edges"] button.tsw-next { right: 16px; }
.tsw button.tsw-arrow:hover { background: color-mix(in srgb, var(--tsw-nav) 18%, var(--tsw-bg)); border-color: var(--tsw-nav); }
/* No background: light glass arrows that read on photos and on the page. */
.tsw[data-bg="none"] button.tsw-arrow { background: rgba(255,255,255,.88); border-color: transparent; box-shadow: 0 6px 20px -8px rgba(0,0,0,.35); }
.tsw[data-bg="none"] button.tsw-arrow:hover { background: #fff; border-color: transparent; }
.tsw button.tsw-prev:hover { transform: translateX(-2px); }
.tsw button.tsw-next:hover { transform: translateX(2px); }
.tsw button.tsw-arrow:focus-visible { outline: 2px solid var(--tsw-nav); outline-offset: 3px; }
.tsw button.tsw-arrow:disabled { opacity: .3; cursor: default; transform: none; }
.tsw-arrow svg { width: 20px; height: 20px; }
.tsw[data-compact] button.tsw-arrow { width: 38px; height: 38px; margin-top: -19px; }
.tsw[data-compact] button.tsw-prev { left: max(6px, calc(50% - var(--tsw-sw) / 2 - 19px)); }
.tsw[data-compact] button.tsw-next { right: max(6px, calc(50% - var(--tsw-sw) / 2 - 19px)); }
.tsw[data-compact] .tsw-arrow svg { width: 16px; height: 16px; }

/* Bullets: centred in the bottom padding */
.tsw-bullets {
  position: absolute; left: 50%; bottom: max(4px, calc(var(--tsw-vpad) / 2 - 12px)); z-index: 200; display: flex; align-items: center; gap: 4px;
  transform: translateX(-50%); color: var(--tsw-nav);
}
.tsw button.tsw-bullet {
  all: unset; box-sizing: border-box; position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer; height: 24px; color: inherit;
}
.tsw button.tsw-bullet:focus-visible { outline: 2px solid var(--tsw-nav); outline-offset: 2px; border-radius: 4px; }
.tsw-bullet i { position: relative; display: block; overflow: hidden; background: color-mix(in srgb, var(--tsw-nav) 32%, transparent); transition: background-color .3s ease, width .4s ${RISE}, transform .4s ${RISE}; }
.tsw-bullet i::after { content: ""; position: absolute; inset: 0; background: var(--tsw-nav); transform-origin: left center; transform: scaleX(var(--p, 0)); }
.tsw[data-bullet="lines"] .tsw-bullets { gap: 8px; }
.tsw[data-bullet="lines"] .tsw-bullet i { width: 28px; height: 2px; border-radius: 2px; }
.tsw[data-bullet="lines"] .tsw-bullet[aria-current="true"] i { width: 48px; }
.tsw[data-bullet="dots"] .tsw-bullet { padding: 0 4px; }
.tsw-bullet i { flex: none; }
.tsw[data-bullet="dots"] .tsw-bullet i { width: 7px; height: 7px; border-radius: 50%; }
.tsw[data-bullet="dots"] .tsw-bullet i::after { display: none; }
.tsw[data-bullet="dots"] .tsw-bullet[aria-current="true"] i { width: 22px; border-radius: 4px; background: var(--tsw-nav); }
.tsw[data-bullet="numbers"] .tsw-bullets { gap: 16px; }
.tsw[data-bullet="numbers"] .tsw-bullet { flex-direction: column; gap: 5px; height: auto; padding: 2px 0; font-size: 12px; font-weight: 600; letter-spacing: .08em; font-variant-numeric: tabular-nums; opacity: .5; transition: opacity .3s ease; }
.tsw[data-bullet="numbers"] .tsw-bullet[aria-current="true"], .tsw[data-bullet="numbers"] .tsw-bullet:hover { opacity: 1; }
.tsw[data-bullet="numbers"] .tsw-bullet i { width: 100%; height: 1.5px; }
.tsw:not([data-bullet="numbers"]) .tsw-bullet b { display: none; }
.tsw[data-bullet="numbers"] .tsw-bullet b { font-weight: inherit; }
.tsw-bullet:hover i { background: color-mix(in srgb, var(--tsw-nav) 60%, transparent); }

.tsw-note {
  position: absolute; inset: 16px; z-index: 300; display: flex; align-items: center; justify-content: center; padding: 20px;
  border: 1px dashed currentColor; border-radius: 12px; font-size: 13px; text-align: center; opacity: .7;
}
.tsw-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .tsw .tsw-inner > * { transform: none !important; }
}
`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON_PREV = svg('M15 5l-7 7 7 7');
  const ICON_NEXT = svg('M9 5l7 7-7 7');
  const FOCUS = { center: [50, 50], top: [50, 0], bottom: [50, 100], left: [0, 50], right: [100, 50] };
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const mod = (a, n) => ((a % n) + n) % n;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  global.Teora.register('showcase-slider', {
    mount(el, config, env) {
      const doc = el.ownerDocument;
      const win = doc.defaultView || global;
      injectStyles(doc);

      const reduceMotion = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
      // In the editors a click selects the widget: links do not navigate there.
      const editing = !!(env && (env.editor || env.preview))
        || !!(win.elementorFrontend && win.elementorFrontend.isEditMode && win.elementorFrontend.isEditMode());

      const make = (tag, className, text) => {
        const node = doc.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
      };

      el.textContent = '';
      el.style.width = '100%';

      const root = make('section', 'tsw');
      root.setAttribute('aria-roledescription', 'carousel');
      root.tabIndex = -1;
      const stage = make('div', 'tsw-stage');
      const prevBtn = make('button', 'tsw-arrow tsw-prev');
      prevBtn.type = 'button';
      prevBtn.setAttribute('aria-label', __('Previous slide', 'teoraslider'));
      prevBtn.innerHTML = ICON_PREV;
      const nextBtn = make('button', 'tsw-arrow tsw-next');
      nextBtn.type = 'button';
      nextBtn.setAttribute('aria-label', __('Next slide', 'teoraslider'));
      nextBtn.innerHTML = ICON_NEXT;
      const bullets = make('div', 'tsw-bullets');
      bullets.setAttribute('role', 'group');
      bullets.setAttribute('aria-label', __('Choose a slide', 'teoraslider'));
      const live = make('span', 'tsw-sr');
      live.setAttribute('aria-live', 'polite');
      root.append(stage, prevBtn, nextBtn, bullets, live);
      el.appendChild(root);

      let cfg = config;
      let o = {};
      let bp = null;
      let slides = [];
      let views = []; // [{ el, img, dim, bullet, bar }]
      let dataKey = '';
      let n = 0;
      let pos = 0;
      let active = 0;
      let tween = null;
      let elapsed = 0;
      let raf = 0;
      let lastT = 0;
      let drag = null;
      let dragged = false;
      let hovering = false;
      let focused = false;
      let inView = true;
      let shownTimer = 0;
      let started = false;
      let destroyed = false;
      let geo = { W: 1, sw: 1, sh: 1, gap: 0, s: 0.82, step1: 1, stepN: 1 };

      const loop = () => !!o.loop && n > 1;
      const speed = () => (reduceMotion.matches ? 0.01 : clamp(+o.speed || 0.8, 0.1, 5));
      const interval = () => Math.max(1, +o.interval || 5);

      // ---------- build ----------

      function buildSlides() {
        stage.textContent = '';
        bullets.textContent = '';
        views = slides.map((slide, i) => {
          const view = make('div', 'tsw-slide');
          view.setAttribute('role', 'group');
          view.setAttribute('aria-roledescription', 'slide');
          view.setAttribute('aria-label', /* translators: 1: slide number, 2: number of slides. */ sprintf(__('%1$d of %2$d', 'teoraslider'), i + 1, slides.length));
          const img = make('img', 'tsw-img');
          img.alt = slide.title || '';
          img.decoding = 'async';
          img.draggable = false;
          if (i > 2 && i < slides.length - 2) img.loading = 'lazy';
          const [fx, fy] = FOCUS[slide.focus] || FOCUS.center;
          img.style.objectPosition = `${fx}% ${fy}%`;
          global.Teora.setImage(img, slide, el);
          view.appendChild(img);

          // No button text but a link: the whole centre slide is the link.
          if (slide.link && !slide.button) {
            const cover = make('a', 'tsw-cover');
            cover.href = slide.link;
            cover.draggable = false;
            cover.setAttribute('aria-label', [slide.label, slide.title].filter(Boolean).join(' ') || /* translators: %d: slide number. */ sprintf(__('Slide %d', 'teoraslider'), i + 1));
            cover.addEventListener('click', (e) => {
              if (editing || dragged || i !== active) e.preventDefault();
            });
            view.appendChild(cover);
          }

          const parts = [];
          if (slide.label || slide.title) {
            const h = make('h3', 'tsw-title');
            if (slide.label) h.appendChild(make('strong', null, slide.label));
            if (slide.label && slide.title) h.appendChild(doc.createTextNode(' '));
            if (slide.title) h.appendChild(doc.createTextNode(slide.title));
            parts.push(h);
          }
          if (slide.text) parts.push(make('p', 'tsw-text', slide.text));
          if (slide.button) {
            const btn = make(slide.link ? 'a' : 'span', 'tsw-btn', slide.button);
            btn.draggable = false;
            if (slide.link) {
              btn.href = slide.link;
              btn.addEventListener('click', (e) => {
                if (editing || dragged) e.preventDefault();
              });
            }
            const wrap = make('div', 'tsw-cta'); // the wrapper animates in; the button keeps its own hover transition
            wrap.appendChild(btn);
            parts.push(wrap);
          }
          if (parts.length) {
            const content = make('div', 'tsw-content');
            const inner = make('div', 'tsw-inner');
            parts.forEach((p, k) => p.style.setProperty('--d', `${(k * 0.1).toFixed(2)}s`));
            inner.append(...parts);
            content.appendChild(inner);
            view.appendChild(content);
          }
          const dim = make('div', 'tsw-dim');
          view.appendChild(dim);
          view.addEventListener('click', (e) => {
            if (dragged || i === active || !o.clickSides) return;
            e.preventDefault();
            goTo(i);
          });
          stage.appendChild(view);

          const bullet = make('button', 'tsw-bullet');
          bullet.type = 'button';
          bullet.setAttribute('aria-label', /* translators: %d: slide number. */ sprintf(__('Go to slide %d', 'teoraslider'), i + 1) + (slide.title ? `: ${slide.title}` : ''));
          bullet.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><i></i>`;
          bullet.addEventListener('click', () => goTo(i));
          bullets.appendChild(bullet);
          return { el: view, img, dim, bullet, bar: bullet.querySelector('i') };
        });
        const note = root.querySelector('.tsw-note');
        if (note) note.remove();
        if (!slides.length) root.appendChild(make('div', 'tsw-note', 'Add slides to the slider.'));
      }

      // ---------- geometry ----------

      function measure() {
        const W = root.clientWidth || el.clientWidth || 1;
        const H = root.clientHeight || el.clientHeight || 1;
        const vpad = Math.max(0, +o.vpad || 0);
        const bottom = o.showBullets && n > 1 ? Math.max(vpad, 36) : vpad;
        const sw = Math.max(80, (W * clamp(+o.slideWidth || 62, 20, 100)) / 100);
        const sh = Math.max(60, H - vpad - bottom);
        const s = clamp(+o.sideScale || 82, 30, 100) / 100;
        const gap = Math.max(0, +o.gap || 0);
        geo = { W, sw, sh, gap, s, step1: sw / 2 + (sw * s) / 2 + gap, stepN: sw * s + gap };
        root.style.setProperty('--tsw-sw', `${sw.toFixed(1)}px`);
        root.style.setProperty('--tsw-sh', `${sh.toFixed(1)}px`);
        root.style.setProperty('--tsw-vpad', `${vpad}px`);
        // Space under the slides, shared with the bullets; the shadow stays inside it.
        root.style.setProperty('--tsw-gap', `${Math.round(Math.min(64, Math.max(bottom, 12)))}px`);
      }

      // ---------- drawing ----------

      function draw() {
        const { W, sw, s, step1, stepN } = geo;
        const flow = o.effect !== 'flat';
        const tilt = flow ? clamp(+o.tilt || 0, 0, 80) : 0;
        const dimMax = clamp(+o.sideDim || 0, 0, 100) / 100;
        const noBg = !HEX.test(o.background || '');
        views.forEach((v, i) => {
          let d = i - pos;
          if (loop()) d = mod(d + n / 2, n) - n / 2;
          const a = Math.min(Math.abs(d), 1);
          const sign = d < 0 ? -1 : 1;
          const x = sign * (a * step1 + Math.max(Math.abs(d) - 1, 0) * stepN);
          const sc = 1 - (1 - s) * a;
          const visible = Math.abs(x) - (sw * sc) / 2 < W / 2 + 40;
          v.el.style.visibility = visible ? '' : 'hidden';
          if (!visible) return;
          // Turning a slide moves its outer edge toward the viewer; pull it back a
          // little so the turned slides do not overlap the centre one.
          const rot = -sign * a * tilt;
          const z = -a * Math.sin((tilt * Math.PI) / 180) * sw * 0.35;
          v.el.style.transform = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${rot.toFixed(3)}deg) scale(${sc.toFixed(4)})`;
          v.el.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
          const dimA = Math.min(0.95, Math.min(Math.abs(d), 1.6) * dimMax); // a bit darker further out
          if (noBg) {
            // No background colour to fade into: fade the slide itself into the page.
            v.el.style.opacity = (1 - dimA).toFixed(3);
            v.dim.style.opacity = '0';
          } else {
            v.el.style.opacity = '';
            v.dim.style.opacity = dimA.toFixed(3);
          }
          v.el.classList.toggle('tsw-side', Math.abs(d) > 0.5 && !!o.clickSides);
        });
        drawProgress();
      }

      function drawProgress() {
        const p = o.autoplay && n > 1 ? clamp(elapsed / interval(), 0, 1) : 1;
        views.forEach((v, i) => v.bar.style.setProperty('--p', i === active ? p.toFixed(4) : '0'));
      }

      function drawNav() {
        views.forEach((v, i) => {
          const on = i === active;
          v.bullet.setAttribute('aria-current', on ? 'true' : 'false');
          v.el.setAttribute('aria-hidden', on ? 'false' : 'true');
          v.el.querySelectorAll('a').forEach((a) => (a.tabIndex = on ? 0 : -1));
        });
        prevBtn.disabled = !loop() && active <= 0;
        nextBtn.disabled = !loop() && active >= n - 1;
      }

      function showText(delay) {
        win.clearTimeout(shownTimer);
        views.forEach((v, i) => i !== active && v.el.classList.remove('tsw-shown'));
        const v = views[active];
        if (!v || !started) return;
        if (delay <= 0) v.el.classList.add('tsw-shown');
        else shownTimer = win.setTimeout(() => v.el.classList.add('tsw-shown'), delay);
      }

      // ---------- moving ----------

      // `dur`: length of the move (ms); the text waits until the slide has (almost) arrived.
      function setActive(i, dur) {
        if (i === active && views[i] && views[i].el.classList.contains('tsw-shown')) return;
        active = i;
        elapsed = 0;
        drawNav();
        showText((dur || speed() * 1000) * 0.55);
        live.textContent = /* translators: 1: slide number, 2: number of slides. */ sprintf(__('Slide %1$d of %2$d', 'teoraslider'), i + 1, n) + (slides[i].title ? `: ${slides[i].title}` : '');
        [mod(i + 2, n), mod(i - 2, n)].forEach((k) => {
          const img = views[k] && views[k].img;
          if (img && img.loading === 'lazy') img.loading = 'eager';
        });
      }

      function moveTo(target, opts = {}) {
        if (n < 2) return;
        if (!loop()) target = clamp(target, 0, n - 1);
        const dist = Math.abs(target - pos);
        if (dist < 0.0005) {
          pos = target;
          draw();
          return;
        }
        const dur = speed() * 1000 * (opts.fromDrag ? clamp(dist, 0.35, 1) : Math.min(1.6, 0.75 + dist * 0.25));
        tween = { from: pos, to: target, start: 0, dur, ease: opts.fromDrag ? easeOut : easeInOut };
        setActive(mod(Math.round(target), n), dur);
        wake();
      }

      // Where the slider is heading: a click during a move continues from there.
      const anchor = () => (tween ? tween.to : Math.round(pos));
      const step = (by) => moveTo(anchor() + by);

      function goTo(i) {
        if (i === active) return;
        let delta = i - active;
        // With Loop, take the short way round (a click on a side slide is always ±1).
        if (loop() && Math.abs(delta) > n / 2) delta -= Math.sign(delta) * n;
        moveTo(anchor() + delta);
      }

      function autoAdvance() {
        if (!loop() && active >= n - 1) moveTo(0);
        else step(1);
      }

      prevBtn.addEventListener('click', () => step(-1));
      nextBtn.addEventListener('click', () => step(1));

      // ---------- clock ----------

      function clockRuns() {
        return !!o.autoplay && n > 1 && started && inView && !doc.hidden && !drag && !focused && !(o.pauseOnHover && hovering);
      }

      function frame(t) {
        raf = 0;
        if (destroyed) return;
        const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0;
        lastT = t;
        if (tween) {
          if (!tween.start) tween.start = t;
          const q = clamp((t - tween.start) / Math.max(1, tween.dur), 0, 1);
          pos = tween.from + (tween.to - tween.from) * tween.ease(q);
          if (q >= 1) {
            pos = loop() ? mod(Math.round(tween.to), n) : Math.round(tween.to);
            tween = null;
          }
          draw();
        } else if (clockRuns()) {
          elapsed += dt;
          if (elapsed >= interval()) autoAdvance();
          drawProgress();
        }
        if (tween || clockRuns()) raf = win.requestAnimationFrame(frame);
        else lastT = 0;
      }

      function wake() {
        if (destroyed || raf) return;
        if (!tween && !clockRuns()) return;
        lastT = 0;
        raf = win.requestAnimationFrame(frame);
      }

      // ---------- drag / swipe ----------

      root.addEventListener('pointerdown', (e) => {
        if (!o.drag || n < 2 || e.button !== 0) return;
        if (e.target.closest && e.target.closest('button')) return;
        drag = { x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId, base: pos, v: 0, lx: e.clientX, lt: e.timeStamp };
        dragged = false;
      });
      root.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        if (!drag.on) {
          if (Math.abs(dx) < 6 && Math.abs(e.clientY - drag.y) < 6) return;
          if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) {
            drag = null; // vertical: let the page scroll
            return;
          }
          drag.on = true;
          dragged = true;
          root.classList.add('tsw-dragging');
          try { root.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          if (tween) {
            tween = null;
            drag.base = pos;
          }
          win.cancelAnimationFrame(raf);
          raf = 0;
        }
        drag.dx = dx;
        const dt = e.timeStamp - drag.lt;
        if (dt > 0) drag.v = (e.clientX - drag.lx) / dt;
        drag.lx = e.clientX;
        drag.lt = e.timeStamp;
        let next = drag.base - dx / geo.step1;
        if (!loop() && (next < 0 || next > n - 1)) {
          const edge = next < 0 ? 0 : n - 1;
          next = edge + (next - edge) * 0.3; // resist past the ends
        }
        pos = next;
        draw();
      });
      const endDrag = (e) => {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        const { on, v } = drag;
        drag = null;
        root.classList.remove('tsw-dragging');
        if (!on) {
          wake();
          return;
        }
        // Settle on the nearest slide; a flick goes at least one further.
        let target = Math.round(pos);
        if (Math.abs(v) > 0.45) {
          const dir = v < 0 ? 1 : -1;
          if ((dir > 0 && target <= pos) || (dir < 0 && target >= pos)) target += dir;
        }
        moveTo(target, { fromDrag: true });
        wake();
        win.setTimeout(() => { dragged = false; }, 0);
      };
      root.addEventListener('pointerup', endDrag);
      root.addEventListener('pointercancel', endDrag);
      root.addEventListener('lostpointercapture', endDrag);

      // ---------- pausing ----------

      root.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        hovering = true;
      });
      root.addEventListener('pointerleave', () => {
        hovering = false;
        wake();
      });
      // Keyboard focus inside pauses autoplay (a mouse click on an arrow does not).
      root.addEventListener('focusin', (e) => {
        if (e.target === root) return;
        let kb = false;
        try { kb = e.target.matches(':focus-visible'); } catch (err) { kb = false; }
        focused = kb;
      });
      root.addEventListener('focusout', (e) => {
        if (e.relatedTarget && root.contains(e.relatedTarget)) return;
        focused = false;
        wake();
      });
      root.addEventListener('keydown', (e) => {
        if (e.target.closest && e.target.closest('input, textarea')) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          step(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          step(-1);
        }
      });
      const onVisibility = () => wake();
      doc.addEventListener('visibilitychange', onVisibility);

      // ---------- config ----------

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        o = global.Teora.resolve(cfg, bp);

        slides = (Array.isArray(o.slides) ? o.slides : []).filter((s) => s && s.url);
        const key = JSON.stringify(slides.map((s) => [s.url, s.label, s.title, s.text, s.button, s.link, s.focus]));
        if (key !== dataKey) {
          dataKey = key;
          buildSlides();
          n = slides.length;
          active = clamp(active, 0, Math.max(0, n - 1));
          pos = active;
          tween = null;
        }

        el.style.height = `${Math.max(200, +o.height || 600)}px`;
        const many = n > 1;
        const ds = root.dataset;
        ds.align = o.textAlign === 'left' ? 'left' : 'center';
        ds.place = o.textPlace === 'bottom' ? 'bottom' : 'center';
        ds.font = ['serif', 'inherit'].includes(o.font) ? o.font : 'sans';
        ds.bullet = ['lines', 'numbers'].includes(o.bulletStyle) ? o.bulletStyle : 'dots';
        ds.arrows = o.arrowPlace === 'edges' ? 'edges' : 'slide';
        ds.intro = ['rise', 'fade', 'none'].includes(o.textIntro) ? o.textIntro : 'glide';
        if (reduceMotion.matches && ds.intro !== 'none') ds.intro = 'fade';
        if (bp === 'phone') ds.compact = '';
        else delete ds.compact;
        prevBtn.hidden = nextBtn.hidden = !o.showArrows || !many;
        bullets.hidden = !o.showBullets || !many;
        root.classList.toggle('tsw-drag', !!o.drag && many);

        const color = (v, d) => (HEX.test(v || '') ? v : d);
        const vars = {
          '--tsw-title': `${+o.titleSize || 30}px`,
          '--tsw-text': `${+o.textSize || 16}px`,
          '--tsw-weight': String(o.weight || 400),
          '--tsw-radius': `${+o.radius || 0}px`,
          '--tsw-shadow': String(clamp(+o.shadow || 0, 0, 100) / 100),
          '--tsw-bg': color(o.background, 'transparent'),
          '--tsw-fg': color(o.textColor, '#fff'),
          '--tsw-accent': color(o.accent, '#fff'),
          '--tsw-btn': color(o.buttonBg, '#fff'),
          '--tsw-btn-fg': color(o.buttonFg, '#111'),
          '--tsw-nav': color(o.navColor, '#111'),
          '--tsw-ov': color(o.overlayColor, '#000'),
          '--tsw-grad': String(clamp(+o.gradient || 0, 0, 100) / 100),
        };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
        root.dataset.bg = HEX.test(o.background || '') ? 'color' : 'none';

        measure();
        drawNav();
        draw();
        if (started) showText(0);
        wake();
      }

      function start() {
        if (started) return;
        started = true;
        showText(150);
        wake();
      }

      apply();

      let io = null;
      if (win.IntersectionObserver) {
        io = new win.IntersectionObserver((entries) => {
          inView = entries[entries.length - 1].isIntersecting;
          if (inView) start();
          wake();
        }, { threshold: 0.2 });
        io.observe(el);
      } else {
        start();
      }

      // Every size change re-lays the slides out (their width is a share of it).
      const ro = new win.ResizeObserver(() => {
        if (!el.isConnected) {
          destroy();
          return;
        }
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
        else {
          measure();
          draw();
        }
      });
      ro.observe(el);
      const onWinResize = () => {
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
      };
      win.addEventListener('resize', onWinResize);

      function destroy() {
        if (destroyed) return;
        destroyed = true;
        win.cancelAnimationFrame(raf);
        win.clearTimeout(shownTimer);
        ro.disconnect();
        if (io) io.disconnect();
        win.removeEventListener('resize', onWinResize);
        doc.removeEventListener('visibilitychange', onVisibility);
      }

      return {
        update(nextCfg) {
          cfg = nextCfg;
          apply();
        },
        destroy,
      };
    },
  });
})(window);
