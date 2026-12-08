/*
 * Full Width Slider — an edge-to-edge content slider.
 *
 * Every slide is a full layer (photo, shade and its own text). With "Slide"
 * and "Vertical" one number, `pos` (the slide index, fractional while
 * moving), places every slide: slide i sits at (i - pos) widths from the
 * centre, wrapped around when looping, so a tween, a drag and a jump across
 * several slides all use the same drawing code. With "Parallax photo" the
 * photo inside each slide moves the other way at 40%, which reads as depth.
 * "Fade" draws the incoming slide over the outgoing one instead.
 *
 * One requestAnimationFrame loop (only while something moves) runs the
 * tween, the drag and the autoplay clock; the clock also fills the current
 * "line" bullet. Autoplay pauses off screen, in a hidden tab, while dragging,
 * on hover (if set) and while keyboard focus is inside the slider. The text of
 * a slide rises in line by line once it arrives.
 *
 * Registered in Teora as "full-width-slider".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-full-width-slider-styles';
  const RISE = 'cubic-bezier(.2,.7,.2,1)';
  const STYLES = `
.tfw {
  --tfw-pad: 96px; --tfw-tw: 640px; --tfw-title: 64px; --tfw-text: 18px; --tfw-weight: 400; --tfw-fg: #fff;
  --tfw-accent: #f4c27a; --tfw-btn: #fff; --tfw-btn-fg: #111; --tfw-btn-r: 30px; --tfw-nav: #fff; --tfw-radius: 0px;
  --tfw-ov: #0b0b14; --tfw-dark: .2; --tfw-grad: .5;
  --tfw-font: "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
  position: relative; width: 100%; height: 100%; overflow: hidden; isolation: isolate; border-radius: var(--tfw-radius);
  background: #111; color: var(--tfw-fg); font-family: inherit; touch-action: pan-y; outline: none;
}
.tfw *, .tfw *::before, .tfw *::after { box-sizing: border-box; }
.tfw [hidden] { display: none !important; }
.tfw[data-font="sans"] { --tfw-font: "Inter", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif; }
.tfw[data-font="inherit"] { --tfw-font: inherit; }
.tfw-drag { cursor: grab; }
.tfw-dragging, .tfw-dragging * { cursor: grabbing !important; user-select: none; }

.tfw-slide { position: absolute; inset: 0; overflow: hidden; will-change: transform, opacity; backface-visibility: hidden; }
.tfw-slide[aria-hidden="true"] { pointer-events: none; }
.tfw-media { position: absolute; inset: 0; overflow: hidden; }
.tfw .tfw-img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; margin: 0; padding: 0; border: 0;
  object-fit: cover; will-change: transform; user-select: none; -webkit-user-drag: none; pointer-events: none;
}
.tfw-shade { position: absolute; inset: 0; pointer-events: none; }
.tfw-shade::before { content: ""; position: absolute; inset: 0; background: var(--tfw-ov); opacity: var(--tfw-dark); }
.tfw-shade::after { content: ""; position: absolute; inset: 0; opacity: var(--tfw-grad); background: linear-gradient(to right, var(--tfw-ov) 0%, transparent 72%); }
.tfw[data-align="right"] .tfw-shade::after { background: linear-gradient(to left, var(--tfw-ov) 0%, transparent 72%); }
.tfw[data-align="center"] .tfw-shade::after { background: radial-gradient(ellipse 70% 75% at 50% 50%, var(--tfw-ov) 0%, transparent 100%); }

.tfw-content {
  position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: flex-start;
  padding: var(--tfw-pad) var(--tfw-side) calc(var(--tfw-pad) + var(--tfw-foot));
  --tfw-side: var(--tfw-pad); --tfw-foot: 0px;
}
.tfw[data-arrows] .tfw-content { --tfw-side: max(var(--tfw-pad), 96px); }
.tfw[data-compact] .tfw-content { --tfw-side: var(--tfw-pad); }
.tfw[data-bullets] .tfw-content, .tfw[data-compact][data-arrows] .tfw-content { --tfw-foot: 40px; }
.tfw[data-valign="top"] .tfw-content { justify-content: flex-start; }
.tfw[data-valign="bottom"] .tfw-content { justify-content: flex-end; }
.tfw[data-align="center"] .tfw-content { align-items: center; text-align: center; }
.tfw[data-align="right"] .tfw-content { align-items: flex-end; text-align: right; }
.tfw-inner { display: flex; flex-direction: column; align-items: inherit; gap: calc(var(--tfw-text) * 1.05); max-width: var(--tfw-tw); }

.tfw .tfw-eyebrow {
  display: inline-flex; align-items: center; gap: 14px; margin: 0; color: var(--tfw-accent);
  font-size: max(11px, calc(var(--tfw-text) * .72)); font-weight: 600; letter-spacing: .18em; text-transform: uppercase; line-height: 1.3;
}
.tfw[data-eyebrow="pill"] .tfw-eyebrow { padding: .55em 1.1em; border: 1px solid currentColor; border-radius: 999px; }
.tfw .tfw-title {
  margin: 0; font-family: var(--tfw-font); font-size: var(--tfw-title); font-weight: var(--tfw-weight); line-height: 1.06;
  letter-spacing: -.015em; color: inherit; text-wrap: balance;
}
.tfw[data-font="sans"] .tfw-title { letter-spacing: -.03em; }
.tfw .tfw-text { margin: 0; max-width: 34em; font-size: var(--tfw-text); line-height: 1.6; color: color-mix(in srgb, var(--tfw-fg) 86%, transparent); text-wrap: pretty; }
.tfw .tfw-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 50px; padding: 0 28px;
  border: 1px solid var(--tfw-btn); border-radius: var(--tfw-btn-r); background: var(--tfw-btn); color: var(--tfw-btn-fg);
  font-size: max(12px, calc(var(--tfw-text) * .8)); font-weight: 600; letter-spacing: .04em; line-height: 1; text-decoration: none;
  cursor: pointer; transition: background-color .3s ease, color .3s ease, border-color .3s ease, transform .3s ${RISE}, gap .3s ${RISE};
}
.tfw-cta { margin-top: calc(var(--tfw-text) * .35); }
.tfw .tfw-btn:hover { transform: translateY(-2px); }
.tfw .tfw-btn:focus-visible { outline: 2px solid var(--tfw-fg); outline-offset: 3px; }
.tfw[data-button="outline"] .tfw-btn { background: transparent; color: var(--tfw-fg); border-color: color-mix(in srgb, var(--tfw-fg) 60%, transparent); }
.tfw[data-button="outline"] .tfw-btn:hover { background: color-mix(in srgb, var(--tfw-fg) 12%, transparent); border-color: var(--tfw-fg); }
.tfw[data-button="link"] .tfw-btn { min-height: 0; padding: 6px 0; border: 0; border-radius: 0; background: none; color: var(--tfw-fg); }
.tfw[data-button="link"] .tfw-btn:hover { transform: none; gap: 16px; }
.tfw .tfw-btn svg { width: 18px; height: 18px; flex: none; }
.tfw:not([data-button="link"]) .tfw-btn svg { display: none; }
.tfw span.tfw-btn { cursor: default; }

/* Text entrance: hidden until its slide is shown, then line by line. */
.tfw-inner > * { transition: opacity .35s ease, transform .35s ease; }
.tfw[data-intro="rise"] .tfw-inner > * { opacity: 0; transform: translateY(26px); }
.tfw[data-intro="fade"] .tfw-inner > * { opacity: 0; }
.tfw .tfw-shown .tfw-inner > * { opacity: 1; transform: none; transition: opacity .9s ease var(--d, 0s), transform 1.1s ${RISE} var(--d, 0s); }

/* Arrows */
.tfw button.tfw-arrow {
  all: unset; box-sizing: border-box; position: absolute; top: 50%; z-index: 5; display: flex; align-items: center; justify-content: center;
  width: 52px; height: 52px; margin-top: -26px; border-radius: 50%; color: var(--tfw-nav); cursor: pointer;
  border: 1px solid color-mix(in srgb, var(--tfw-nav) 40%, transparent); background: color-mix(in srgb, var(--tfw-ov) 18%, transparent);
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); transition: background-color .25s ease, border-color .25s ease, opacity .25s ease, transform .3s ${RISE};
}
.tfw button.tfw-prev { left: max(16px, calc(var(--tfw-pad) * .5 - 26px)); }
.tfw button.tfw-next { right: max(16px, calc(var(--tfw-pad) * .5 - 26px)); }
.tfw button.tfw-arrow:hover { background: color-mix(in srgb, var(--tfw-nav) 16%, transparent); border-color: var(--tfw-nav); }
.tfw button.tfw-prev:hover { transform: translateX(-2px); }
.tfw button.tfw-next:hover { transform: translateX(2px); }
.tfw button.tfw-arrow:focus-visible { outline: 2px solid var(--tfw-nav); outline-offset: 3px; }
.tfw button.tfw-arrow:disabled { opacity: .3; cursor: default; transform: none; }
.tfw-arrow svg { width: 20px; height: 20px; }
.tfw[data-compact] button.tfw-arrow { top: auto; bottom: 14px; width: 40px; height: 40px; margin: 0; }
.tfw[data-compact] button.tfw-prev { left: 14px; }
.tfw[data-compact] button.tfw-next { right: 14px; }
.tfw[data-compact] .tfw-arrow svg { width: 16px; height: 16px; }

/* Bullets */
.tfw-bullets {
  position: absolute; left: 50%; bottom: max(18px, calc(var(--tfw-pad) * .3)); z-index: 5; display: flex; align-items: center; gap: 10px;
  transform: translateX(-50%); color: var(--tfw-nav);
}
.tfw[data-compact] .tfw-bullets { bottom: 26px; }
.tfw button.tfw-bullet {
  all: unset; box-sizing: border-box; position: relative; display: flex; align-items: center; justify-content: center; cursor: pointer;
  height: 24px; color: inherit;
}
.tfw button.tfw-bullet:focus-visible { outline: 2px solid var(--tfw-nav); outline-offset: 2px; border-radius: 4px; }
.tfw-bullet i { position: relative; display: block; overflow: hidden; background: color-mix(in srgb, var(--tfw-nav) 35%, transparent); transition: background-color .3s ease, width .4s ${RISE}; }
.tfw-bullet i::after { content: ""; position: absolute; inset: 0; background: var(--tfw-nav); transform-origin: left center; transform: scaleX(var(--p, 0)); }
.tfw[data-bullet="lines"] .tfw-bullet i { width: 34px; height: 2px; border-radius: 2px; }
.tfw[data-bullet="lines"] .tfw-bullet[aria-current="true"] i { width: 56px; }
.tfw[data-bullet="dots"] .tfw-bullet { width: 18px; }
.tfw[data-bullet="dots"] .tfw-bullet i { width: 8px; height: 8px; border-radius: 50%; transition: background-color .3s ease, transform .4s ${RISE}; }
.tfw[data-bullet="dots"] .tfw-bullet i::after { display: none; }
.tfw[data-bullet="dots"] .tfw-bullet[aria-current="true"] i { background: var(--tfw-nav); transform: scale(1.35); }
.tfw[data-bullet="numbers"] .tfw-bullets { gap: 18px; }
.tfw[data-bullet="numbers"] .tfw-bullet { flex-direction: column; gap: 6px; height: auto; padding: 4px 0; font-size: 12px; font-weight: 600; letter-spacing: .08em; font-variant-numeric: tabular-nums; opacity: .55; transition: opacity .3s ease; }
.tfw[data-bullet="numbers"] .tfw-bullet[aria-current="true"], .tfw[data-bullet="numbers"] .tfw-bullet:hover { opacity: 1; }
.tfw[data-bullet="numbers"] .tfw-bullet i { width: 100%; height: 1.5px; background: color-mix(in srgb, var(--tfw-nav) 30%, transparent); }
.tfw:not([data-bullet="numbers"]) .tfw-bullet b { display: none; }
.tfw[data-bullet="numbers"] .tfw-bullet b { font-weight: inherit; }
.tfw-bullet:hover i { background: color-mix(in srgb, var(--tfw-nav) 60%, transparent); }

.tfw-note {
  position: absolute; inset: 16px; z-index: 20; display: flex; align-items: center; justify-content: center; padding: 20px;
  border: 1px dashed currentColor; border-radius: 12px; font-size: 13px; text-align: center; opacity: .7;
}
.tfw-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .tfw .tfw-inner > * { transform: none !important; }
}
`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON_PREV = svg('M15 5l-7 7 7 7');
  const ICON_NEXT = svg('M9 5l7 7-7 7');
  const ICON_GO = svg('M4 12h15M13 6l6 6-6 6');
  const FOCUS = { center: [50, 50], top: [50, 0], bottom: [50, 100], left: [0, 50], right: [100, 50] };
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  const PARALLAX = 0.4;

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

  global.Teora.register('full-width-slider', {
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

      const root = make('section', 'tfw');
      root.setAttribute('aria-roledescription', 'carousel');
      root.tabIndex = -1;
      const stage = make('div', 'tfw-stage');
      const prevBtn = make('button', 'tfw-arrow tfw-prev');
      prevBtn.type = 'button';
      prevBtn.setAttribute('aria-label', __('Previous slide', 'teoraslider'));
      prevBtn.innerHTML = ICON_PREV;
      const nextBtn = make('button', 'tfw-arrow tfw-next');
      nextBtn.type = 'button';
      nextBtn.setAttribute('aria-label', __('Next slide', 'teoraslider'));
      nextBtn.innerHTML = ICON_NEXT;
      const bullets = make('div', 'tfw-bullets');
      bullets.setAttribute('role', 'group');
      bullets.setAttribute('aria-label', __('Choose a slide', 'teoraslider'));
      const live = make('span', 'tfw-sr');
      live.setAttribute('aria-live', 'polite');
      root.append(stage, prevBtn, nextBtn, bullets, live);
      el.appendChild(root);

      let cfg = config;
      let o = {};
      let bp = null;
      let slides = [];
      let views = []; // [{ el, img, bullet }]
      let dataKey = '';
      let n = 0;
      let pos = 0; // fractional slide index (Slide / Vertical)
      let active = 0;
      let fade = null; // { from, to } while fading
      let fadeT = 1;
      let tween = null; // { from, to, start, dur, ease, done }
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

      const mode = () => (['vertical', 'fade'].includes(o.transition) ? o.transition : 'slide');
      const loop = () => !!o.loop && n > 1;
      const speed = () => (reduceMotion.matches ? 0.01 : clamp(+o.speed || 0.9, 0.1, 5));
      const interval = () => Math.max(1, +o.interval || 6);

      // ---------- build ----------

      function buildSlides() {
        stage.textContent = '';
        bullets.textContent = '';
        views = slides.map((slide, i) => {
          const view = make('div', 'tfw-slide');
          view.setAttribute('role', 'group');
          view.setAttribute('aria-roledescription', 'slide');
          view.setAttribute('aria-label', /* translators: 1: slide number, 2: number of slides. */ sprintf(__('%1$d of %2$d', 'teoraslider'), i + 1, slides.length));
          const media = make('div', 'tfw-media');
          const img = make('img', 'tfw-img');
          img.alt = '';
          img.decoding = 'async';
          img.draggable = false;
          if (i === 0) img.setAttribute('fetchpriority', 'high');
          else img.loading = 'lazy';
          const [fx, fy] = FOCUS[slide.focus] || FOCUS.center;
          img.style.objectPosition = `${fx}% ${fy}%`;
          global.Teora.setImage(img, slide, el);
          media.appendChild(img);
          const shade = make('div', 'tfw-shade');
          const content = make('div', 'tfw-content');
          const inner = make('div', 'tfw-inner');
          const parts = [];
          if (slide.eyebrow) parts.push(make('p', 'tfw-eyebrow', slide.eyebrow));
          if (slide.title) parts.push(make(i === 0 ? 'h2' : 'h3', 'tfw-title', slide.title));
          if (slide.text) parts.push(make('p', 'tfw-text', slide.text));
          if (slide.button) {
            const btn = make(slide.link ? 'a' : 'span', 'tfw-btn');
            btn.append(doc.createTextNode(slide.button));
            btn.insertAdjacentHTML('beforeend', ICON_GO);
            btn.draggable = false;
            if (slide.link) {
              btn.href = slide.link;
              btn.addEventListener('click', (e) => {
                if (editing || dragged) e.preventDefault();
              });
            }
            const cta = make('div', 'tfw-cta'); // the wrapper animates in; the button keeps its own hover transitions
            cta.appendChild(btn);
            parts.push(cta);
          }
          parts.forEach((p, k) => p.style.setProperty('--d', `${(k * 0.11).toFixed(2)}s`));
          inner.append(...parts);
          content.appendChild(inner);
          view.append(media, shade, content);
          stage.appendChild(view);

          const bullet = make('button', 'tfw-bullet');
          bullet.type = 'button';
          bullet.setAttribute('aria-label', /* translators: %d: slide number. */ sprintf(__('Go to slide %d', 'teoraslider'), i + 1) + (slide.title ? `: ${slide.title}` : ''));
          bullet.innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b><i></i>`;
          bullet.addEventListener('click', () => goTo(i));
          bullets.appendChild(bullet);
          return { el: view, img, bullet, bar: bullet.querySelector('i') };
        });
        const note = root.querySelector('.tfw-note');
        if (note) note.remove();
        if (!slides.length) root.appendChild(make('div', 'tfw-note', 'Add slides to the slider.'));
      }

      // ---------- drawing ----------

      function draw() {
        const m = mode();
        const k = o.parallax && m !== 'fade' && !reduceMotion.matches ? PARALLAX : 0;
        views.forEach((v, i) => {
          if (m === 'fade') {
            let op = i === active ? 1 : 0;
            let z = i === active ? 2 : 0;
            if (fade && fadeT < 1) {
              if (i === fade.to) op = fadeT;
              else if (i === fade.from) { op = 1; z = 1; }
            }
            v.el.style.transform = '';
            v.el.style.opacity = String(op);
            v.el.style.zIndex = String(z);
            v.el.style.visibility = op > 0 ? '' : 'hidden';
            const s = fade && i === fade.to && fadeT < 1 && !reduceMotion.matches ? 1 + 0.06 * (1 - easeOut(fadeT)) : 1;
            v.img.style.transform = s === 1 ? '' : `scale(${s.toFixed(4)})`;
            return;
          }
          let p = i - pos;
          if (loop()) p = mod(p + n / 2, n) - n / 2;
          const visible = Math.abs(p) < 1;
          v.el.style.opacity = '';
          v.el.style.zIndex = visible ? '1' : '0';
          v.el.style.visibility = visible ? '' : 'hidden';
          if (!visible) return;
          const pct = (p * 100).toFixed(3);
          const ipct = (-p * k * 100).toFixed(3);
          v.el.style.transform = m === 'vertical' ? `translate3d(0,${pct}%,0)` : `translate3d(${pct}%,0,0)`;
          v.img.style.transform = k ? (m === 'vertical' ? `translate3d(0,${ipct}%,0)` : `translate3d(${ipct}%,0,0)`) : '';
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
          if ('inert' in v.el) v.el.inert = !on;
        });
        prevBtn.disabled = !loop() && active <= 0;
        nextBtn.disabled = !loop() && active >= n - 1;
      }

      // Text of the active slide rises in once it has (almost) arrived.
      function showText(delay) {
        win.clearTimeout(shownTimer);
        views.forEach((v, i) => i !== active && v.el.classList.remove('tfw-shown'));
        const v = views[active];
        if (!v || !started) return;
        if (delay <= 0) v.el.classList.add('tfw-shown');
        else shownTimer = win.setTimeout(() => v.el.classList.add('tfw-shown'), delay);
      }

      // ---------- moving ----------

      function setActive(i, announce) {
        if (i === active && views[i] && views[i].el.classList.contains('tfw-shown')) return;
        active = i;
        elapsed = 0;
        drawNav();
        showText(speed() * 1000 * (mode() === 'fade' ? 0.35 : 0.5));
        if (announce) live.textContent = /* translators: 1: slide number, 2: number of slides. */ sprintf(__('Slide %1$d of %2$d', 'teoraslider'), i + 1, n) + (slides[i].title ? `: ${slides[i].title}` : '');
        // Warm up the next photo.
        const after = views[mod(i + 1, n)];
        if (after && after.img.loading === 'lazy') after.img.loading = 'eager';
      }

      // Move to an unwrapped target position (Slide / Vertical) or index (Fade).
      function moveTo(target, opts = {}) {
        if (n < 2) return;
        if (mode() === 'fade') {
          const to = mod(Math.round(target), n);
          if (to === active && !fade) return;
          fade = { from: active, to };
          fadeT = 0;
          tween = { kind: 'fade', from: 0, to: 1, start: 0, dur: speed() * 1000, ease: easeInOut };
          setActive(to, true);
        } else {
          if (!loop()) target = clamp(target, 0, n - 1);
          const dist = Math.abs(target - pos);
          if (dist < 0.0005) {
            pos = target;
            draw();
            return;
          }
          const dur = speed() * 1000 * (opts.fromDrag ? clamp(dist, 0.35, 1) : 1);
          tween = { kind: 'pos', from: pos, to: target, start: 0, dur, ease: opts.fromDrag ? easeOut : easeInOut };
          setActive(mod(Math.round(target), n), true);
        }
        wake();
      }

      // Where the slider is heading: a click during a move continues from there.
      const anchor = () => (tween && tween.kind === 'pos' ? tween.to : Math.round(pos));
      const step = (by) => moveTo(mode() === 'fade' ? active + by : anchor() + by);

      function goTo(i) {
        if (i === active) return;
        if (mode() === 'fade') moveTo(i);
        else moveTo(anchor() + (i - active));
      }

      function autoAdvance() {
        if (!loop() && active >= n - 1) goTo(0);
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
          const e = tween.ease(q);
          if (tween.kind === 'fade') fadeT = e;
          else pos = tween.from + (tween.to - tween.from) * e;
          if (q >= 1) {
            if (tween.kind === 'fade') fade = null;
            else pos = loop() ? mod(Math.round(tween.to), n) : Math.round(tween.to);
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
        drag = { x: e.clientX, y: e.clientY, dx: 0, on: false, t: e.timeStamp, id: e.pointerId, base: pos, w: root.clientWidth || 1, v: 0, lx: e.clientX, lt: e.timeStamp };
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
          root.classList.add('tfw-dragging');
          try { root.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
          if (tween && tween.kind === 'pos') {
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
        if (mode() === 'slide' && !tween) {
          let shift = -dx / drag.w;
          let next = drag.base + shift;
          if (!loop() && (next < 0 || next > n - 1)) {
            const edge = next < 0 ? 0 : n - 1;
            next = edge + (next - edge) * 0.3; // resist past the ends
          }
          pos = next;
          draw();
        }
      });
      const endDrag = (e) => {
        if (!drag || (e && e.pointerId !== drag.id)) return;
        const { dx, on, v, w, base } = drag;
        drag = null;
        root.classList.remove('tfw-dragging');
        if (!on) {
          wake();
          return;
        }
        const flick = Math.abs(v) > 0.45;
        const far = Math.abs(dx) > w * 0.18;
        const dir = dx < 0 ? 1 : -1;
        if (mode() === 'slide') {
          const target = flick || far ? Math.round(base) + dir : Math.round(base);
          moveTo(target, { fromDrag: true });
        } else if (flick || far) {
          step(dir);
        }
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
        const vertical = mode() === 'vertical';
        if (e.key === 'ArrowRight' || (vertical && e.key === 'ArrowDown')) {
          e.preventDefault();
          step(1);
        } else if (e.key === 'ArrowLeft' || (vertical && e.key === 'ArrowUp')) {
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
        const key = JSON.stringify(slides.map((s) => [s.url, s.eyebrow, s.title, s.text, s.button, s.link, s.focus]));
        if (key !== dataKey) {
          dataKey = key;
          buildSlides();
          n = slides.length;
          active = clamp(active, 0, Math.max(0, n - 1));
          pos = active;
          tween = null;
          fade = null;
        }

        el.style.height = `${Math.max(200, +o.height || 720)}px`;
        const many = n > 1;
        const ds = root.dataset;
        ds.align = ['left', 'right'].includes(o.align) ? o.align : 'center';
        ds.valign = ['top', 'bottom'].includes(o.valign) ? o.valign : 'center';
        ds.font = ['sans', 'inherit'].includes(o.font) ? o.font : 'serif';
        ds.eyebrow = o.eyebrowStyle === 'pill' ? 'pill' : 'plain';
        ds.button = ['outline', 'link'].includes(o.buttonStyle) ? o.buttonStyle : 'solid';
        ds.bullet = ['dots', 'numbers'].includes(o.bulletStyle) ? o.bulletStyle : 'lines';
        ds.intro = ['fade', 'none'].includes(o.textIntro) ? o.textIntro : 'rise';
        if (reduceMotion.matches && ds.intro === 'rise') ds.intro = 'fade';
        if (ds.intro === 'none') delete ds.intro;
        const toggle = (name, on) => (on ? root.setAttribute(`data-${name}`, '') : root.removeAttribute(`data-${name}`));
        toggle('arrows', o.showArrows && many);
        toggle('bullets', o.showBullets && many);
        toggle('compact', bp === 'phone');
        prevBtn.hidden = nextBtn.hidden = !o.showArrows || !many;
        bullets.hidden = !o.showBullets || !many;
        root.classList.toggle('tfw-drag', !!o.drag && many);

        const color = (v, d) => (HEX.test(v || '') ? v : d);
        const vars = {
          '--tfw-pad': `${+o.padding || 0}px`,
          '--tfw-tw': `${+o.textWidth || 640}px`,
          '--tfw-title': `${+o.titleSize || 64}px`,
          '--tfw-text': `${+o.textSize || 18}px`,
          '--tfw-weight': String(o.weight || 400),
          '--tfw-radius': `${+o.radius || 0}px`,
          '--tfw-btn-r': `${+o.buttonRadius || 0}px`,
          '--tfw-fg': color(o.textColor, '#fff'),
          '--tfw-accent': color(o.accent, '#f4c27a'),
          '--tfw-btn': color(o.buttonBg, '#fff'),
          '--tfw-btn-fg': color(o.buttonFg, '#111'),
          '--tfw-nav': color(o.navColor, '#fff'),
          '--tfw-ov': color(o.overlayColor, '#0b0b14'),
          '--tfw-dark': String(clamp(+o.overlay || 0, 0, 100) / 100),
          '--tfw-grad': String(clamp(+o.gradient || 0, 0, 100) / 100),
        };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));

        if (mode() !== 'fade') fade = null;
        drawNav();
        draw();
        if (started) showText(0);
        wake();
      }

      function start() {
        if (started) return;
        started = true;
        showText(120);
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

      const ro = new win.ResizeObserver(() => {
        if (!el.isConnected) {
          destroy();
          return;
        }
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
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
