/*
 * Vertical Slider — a big title next to a vertical stack of photos.
 *
 * Photos are placed with transforms around the active one: the neighbours sit
 * above and below, a bit larger, tilted and blurred, cut by the edges. Going
 * to another slide is one transition of those transforms, so the stack slides
 * up or down while the incoming photo straightens and sharpens. At the same
 * time the letters of the old title leave (up when going forward) and the
 * letters of the new one rise one by one from an invisible baseline, and the
 * background and text fade to the slide's own colors.
 *
 * Every slide title is built once; only its state changes (on / above / below).
 * With Loop, photos wrap around; one that jumps from one end to the other does
 * it out of sight, without a transition.
 *
 * Registered in Teora as "vertical-slider".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-vertical-slider-styles';
  const EASE = 'cubic-bezier(.76,0,.2,1)';
  const RISE = 'cubic-bezier(.2,.75,.25,1)';
  const STYLES = `
.tvs {
  --tvs-bg: #D4F53C; --tvs-fg: #14180F; --tvs-speed: .9s; --tvs-cw: 44%; --tvs-pad: 72px; --tvs-title: 168px;
  --tvs-btn: 88px; --tvs-radius: 16px; --tvs-weight: 500; --tvs-track: -.05em;
  position: relative; display: grid; grid-template-columns: minmax(0, 1fr) var(--tvs-cw); width: 100%; height: 100%; overflow: hidden;
  background-color: var(--tvs-bg); color: var(--tvs-fg); font-family: inherit; isolation: isolate;
  transition: background-color var(--tvs-speed) ease, color var(--tvs-speed) ease;
}
.tvs *, .tvs *::before, .tvs *::after { box-sizing: border-box; }
.tvs [hidden] { display: none !important; }
.tvs[data-layout="right"] { grid-template-columns: var(--tvs-cw) minmax(0, 1fr); }
.tvs[data-layout="right"] .tvs-text { order: 2; }
.tvs[data-stack] { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
.tvs[data-stack] .tvs-text { order: 2; }

.tvs-text {
  position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: center; min-width: 0;
  gap: clamp(16px, calc(var(--tvs-title) * .22), 48px); padding: var(--tvs-pad);
}
.tvs[data-stack] .tvs-text { padding: 8px var(--tvs-pad) var(--tvs-pad); gap: 16px; }
.tvs-title {
  position: relative; display: grid; margin: 0; padding: .08em 0 .16em; overflow: hidden;
  font-size: var(--tvs-title); font-weight: var(--tvs-weight); line-height: .92; letter-spacing: var(--tvs-track);
}
.tvs-word { grid-area: 1 / 1; min-width: 0; }
.tvs-g { display: inline-block; white-space: nowrap; }
.tvs-ch {
  display: inline-block; transform-origin: 0% 100%;
  transform: translateY(var(--y, 0)) rotate(var(--r, 0deg)); opacity: var(--o, 1);
  transition: transform var(--dur, .9s) ${RISE} var(--d, 0s), opacity var(--dur, .9s) ease var(--d, 0s);
}
.tvs-word[data-state="below"] .tvs-ch { --y: 135%; --r: 9deg; --o: 0; }
.tvs-word[data-state="above"] .tvs-ch { --y: -135%; --r: -5deg; --o: 0; }
.tvs-word[data-state="hidden"] { visibility: hidden; }
.tvs-word[data-state="hidden"] .tvs-ch { --y: 135%; --o: 0; }
.tvs-snap .tvs-ch, .tvs-snap .tvs-card, .tvs-snap .tvs-frame { transition: none !important; }

.tvs-ctrl { display: flex; align-items: center; gap: max(8px, calc(var(--tvs-btn) * .14)); }
.tvs button.tvs-btn {
  all: unset; box-sizing: border-box; display: flex; flex: none; align-items: center; justify-content: center;
  width: var(--tvs-btn); height: var(--tvs-btn); border: 1px solid currentColor; border-radius: 50%; color: inherit; cursor: pointer;
  transition: background-color .3s ease, color .3s ease, border-color .3s ease, scale .15s ease-out, opacity .2s ease;
}
.tvs button.tvs-btn svg { display: block; width: max(16px, 30%); height: auto; }
.tvs button.tvs-btn:hover { background-color: var(--tvs-fg); border-color: var(--tvs-fg); color: var(--tvs-bg); }
.tvs button.tvs-btn:active { scale: .94; }
.tvs button.tvs-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.tvs button.tvs-btn:disabled { opacity: .3; cursor: default; background: none; color: inherit; border-color: currentColor; }
.tvs-count {
  display: inline-flex; align-items: baseline; gap: .35em; margin-left: max(6px, calc(var(--tvs-btn) * .3));
  font-size: max(14px, calc(var(--tvs-btn) * .3)); font-weight: 500; font-variant-numeric: tabular-nums; line-height: 1.2;
}
.tvs-cur { display: inline-block; overflow: hidden; }
.tvs-cur > span { display: inline-block; }
.tvs-cur.tvs-roll-up > span { animation: tvs-roll-up .55s ${RISE}; }
.tvs-cur.tvs-roll-down > span { animation: tvs-roll-down .55s ${RISE}; }
.tvs-sep, .tvs-total { opacity: .5; }
@keyframes tvs-roll-up { from { transform: translateY(100%); opacity: 0; } }
@keyframes tvs-roll-down { from { transform: translateY(-100%); opacity: 0; } }

.tvs-stage { position: relative; z-index: 1; min-width: 0; min-height: 0; margin-right: var(--tvs-pad); touch-action: pan-y; }
.tvs[data-layout="right"] .tvs-stage { margin-right: 0; margin-left: var(--tvs-pad); }
.tvs[data-stack] .tvs-stage {
  margin: 0; -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 56px), transparent); mask-image: linear-gradient(to bottom, #000 calc(100% - 56px), transparent);
}
.tvs-card {
  position: absolute; left: 50%; top: 50%; margin: 0; will-change: transform, filter;
  transform: translate(-50%, -50%) translateY(var(--ty, 0px)) rotate(var(--tr, 0deg)) scale(var(--ts, 1));
  filter: blur(var(--tb, 0px)); opacity: var(--to, 1);
  transition: transform var(--tvs-speed) ${EASE}, filter var(--tvs-speed) ${EASE}, opacity var(--tvs-speed) ease;
  -webkit-tap-highlight-color: transparent;
}
.tvs-card.tvs-jump { transition: none; }
.tvs a.tvs-frame, .tvs div.tvs-frame {
  position: absolute; inset: 0; display: block; overflow: hidden; border-radius: var(--tvs-radius);
  background: color-mix(in srgb, var(--tvs-fg) 10%, transparent); color: inherit; outline: none; cursor: pointer;
  transition: box-shadow var(--tvs-speed) ease;
}
.tvs-card.tvs-active div.tvs-frame { cursor: default; }
.tvs[data-shadow="on"] .tvs-card.tvs-active .tvs-frame { box-shadow: 0 34px 70px -28px rgba(0,0,0,.45), 0 10px 24px -12px rgba(0,0,0,.2); }
.tvs-frame:focus-visible { box-shadow: 0 0 0 3px var(--tvs-bg), 0 0 0 5px var(--tvs-fg) !important; }
.tvs .tvs-img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; margin: 0; padding: 0; border: 0;
  object-fit: cover; user-select: none; -webkit-user-drag: none; pointer-events: none; transition: transform .8s ${RISE};
}
.tvs[data-zoom="on"] .tvs-card.tvs-active:hover .tvs-img { transform: scale(1.05); }
.tvs-note {
  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 20px;
  border: 1px dashed currentColor; border-radius: var(--tvs-radius); font-size: 13px; text-align: center; opacity: .7;
}
.tvs-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .tvs-ch, .tvs-card, .tvs-img { transition-duration: .01s !important; transition-delay: 0s !important; }
  .tvs-cur > span { animation: none !important; }
}
`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON_DOWN = svg('M12 4v16M6 14l6 6 6-6');
  const ICON_UP = svg('M12 20V4M6 10l6-6 6 6');
  const FOCUS = { center: '50% 50%', top: '50% 0%', bottom: '50% 100%', left: '0% 50%', right: '100% 50%' };
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function ratioOf(value) {
    const [a, b] = String(value || '3:2').split(':').map(Number);
    return a > 0 && b > 0 ? a / b : 1.5;
  }

  global.Teora.register('vertical-slider', {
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

      const root = make('div', 'tvs');
      root.setAttribute('role', 'region');
      root.setAttribute('aria-roledescription', 'carousel');
      const text = make('div', 'tvs-text');
      const title = make('div', 'tvs-title');
      title.setAttribute('aria-hidden', 'true');
      const ctrl = make('div', 'tvs-ctrl');
      const down = make('button', 'tvs-btn');
      down.type = 'button';
      down.setAttribute('aria-label', __('Next', 'teoraslider'));
      down.innerHTML = ICON_DOWN;
      const up = make('button', 'tvs-btn');
      up.type = 'button';
      up.setAttribute('aria-label', __('Previous', 'teoraslider'));
      up.innerHTML = ICON_UP;
      const count = make('span', 'tvs-count');
      count.setAttribute('aria-hidden', 'true');
      const cur = make('span', 'tvs-cur');
      const total = make('span', 'tvs-total');
      count.append(cur, make('span', 'tvs-sep', '/'), total);
      ctrl.append(down, up, count);
      text.append(title, ctrl);
      const stage = make('div', 'tvs-stage');
      const live = make('span', 'tvs-sr');
      live.setAttribute('aria-live', 'polite');
      root.append(text, stage, live);
      el.appendChild(root);

      let cfg = config;
      let o = {};
      let bp = null;
      let slides = [];
      let cards = []; // [{ el, frame, img, d }]
      let words = []; // [{ el, chars }]
      let active = 0;
      let dataKey = '';
      let size = { w: 0, h: 0, step: 0 };
      let hovering = false;
      let inView = true;
      let timer = 0;
      let timerKey = '';
      let wheelLock = 0;
      let destroyed = false;
      let drag = null;
      let dragged = false;

      // ---------- build ----------

      function buildWord(str) {
        const word = make('div', 'tvs-word');
        const chars = [];
        String(str || '').split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            word.appendChild(doc.createTextNode(' '));
            return;
          }
          const group = make('span', 'tvs-g');
          Array.from(part).forEach((ch) => {
            const span = make('span', 'tvs-ch', ch);
            group.appendChild(span);
            chars.push(span);
          });
          word.appendChild(group);
        });
        title.appendChild(word);
        return { el: word, chars };
      }

      function build() {
        stage.textContent = '';
        title.textContent = '';
        cards = [];
        words = [];
        if (!slides.length) {
          stage.appendChild(make('div', 'tvs-note', 'Add images to the slider.'));
          return;
        }
        slides.forEach((slide, i) => {
          const card = make('div', 'tvs-card');
          card.setAttribute('role', 'group');
          card.setAttribute('aria-roledescription', 'slide');
          card.setAttribute('aria-label', `${i + 1} / ${slides.length}`);
          const frame = make(slide.link && !editing ? 'a' : 'div', 'tvs-frame');
          if (slide.link && !editing) frame.href = slide.link;
          const img = make('img', 'tvs-img');
          global.Teora.setImage(img, slide, el);
          img.decoding = 'async';
          img.draggable = false;
          frame.appendChild(img);
          card.appendChild(frame);
          frame.addEventListener('click', (e) => {
            if (dragged) {
              e.preventDefault();
              return;
            }
            if (i !== active) {
              e.preventDefault();
              go(i);
            }
          });
          stage.appendChild(card);
          cards.push({ el: card, frame, img, d: null });
          words.push(buildWord(slide.title));
        });
      }

      // Texts, colors and focal points change without rebuilding.
      function applyContent() {
        cards.forEach((card, i) => {
          card.img.alt = slides[i].title || '';
          card.img.style.objectPosition = FOCUS[slides[i].focus] || FOCUS.center;
        });
      }

      // ---------- title ----------

      function setWord(i, state, stagger) {
        const word = words[i];
        if (!word) return;
        const sp = Math.max(0.3, +o.speed || 0.9);
        const step = reduceMotion.matches ? 0 : (+o.stagger || 0) / 1000;
        const leaving = state !== 'on';
        word.el.style.setProperty('--dur', `${leaving ? sp * 0.75 : sp}s`);
        word.chars.forEach((ch, k) => {
          // Letters leave slightly faster, with half the delay, so the new word can start rising.
          const delay = stagger ? (leaving ? k * step * 0.5 : sp * 0.18 + k * step) : 0;
          ch.style.setProperty('--d', `${delay.toFixed(3)}s`);
        });
        word.el.dataset.state = state;
      }

      function showWords(dir) {
        words.forEach((word, i) => {
          if (i === active) return;
          if (!dir) setWord(i, 'hidden', false);
          else if (word.el.dataset.state === 'on') setWord(i, dir > 0 ? 'above' : 'below', true);
        });
        const word = words[active];
        if (!word) return;
        if (!dir) {
          setWord(active, 'on', false);
          return;
        }
        // Start the new word under (or over) the baseline without a transition, then let it rise.
        word.el.style.setProperty('--dur', '0s');
        word.chars.forEach((ch) => ch.style.setProperty('--d', '0s'));
        word.el.dataset.state = dir > 0 ? 'below' : 'above';
        void word.el.offsetWidth;
        setWord(active, 'on', true);
      }

      // Long titles shrink to the width of the column.
      function fitTitles() {
        const box = title.clientWidth;
        if (!box) return;
        const base = +o.titleSize || 168;
        words.forEach((word) => {
          word.el.style.fontSize = '';
          const w = word.el.scrollWidth;
          if (w > box + 1) word.el.style.fontSize = `${Math.floor((base * box) / w)}px`;
        });
      }

      // ---------- photos ----------

      // Signed distance of photo i from the active one (wrapped with Loop).
      function offset(i) {
        let d = i - active;
        const n = slides.length;
        if (o.loop && n > 2) {
          d = ((d % n) + n) % n;
          if (d > n / 2) d -= n;
        }
        return d;
      }

      function measure() {
        const W = stage.clientWidth || 400;
        const H = stage.clientHeight || 400;
        const ratio = ratioOf(o.ratio);
        let w = W;
        if (root.hasAttribute('data-stack')) w = Math.min(W, ((root.clientWidth || W) * clamp(+o.cardWidth, 10, 100)) / 100);
        // Leave room above and below for the neighbours to peek in.
        const maxH = H * (root.hasAttribute('data-stack') ? 0.74 : 0.66);
        if (w / ratio > maxH) w = maxH * ratio;
        w = Math.round(w);
        const h = Math.round(w / ratio);
        size = { w, h, step: h * 1.06 + (+o.gap || 0) };
      }

      function place(dy) {
        const tilt = +o.tilt || 0;
        const blur = +o.blur || 0;
        cards.forEach((card, i) => {
          const d = offset(i);
          const a = Math.abs(d);
          const jump = card.d !== null && Math.abs(d - card.d) > 1;
          card.el.classList.toggle('tvs-jump', jump);
          card.el.classList.toggle('tvs-active', d === 0);
          const s = card.el.style;
          s.width = `${size.w}px`;
          s.height = `${size.h}px`;
          s.setProperty('--ty', `${(d * size.step + (dy || 0)).toFixed(1)}px`);
          s.setProperty('--tr', `${(clamp(d, -2, 2) * tilt).toFixed(2)}deg`);
          s.setProperty('--ts', (1 + Math.min(a, 2) * 0.08).toFixed(3));
          s.setProperty('--tb', `${Math.min(a, 2) * blur}px`);
          s.setProperty('--to', a > 2 ? '0' : '1');
          s.visibility = a > 3 ? 'hidden' : '';
          s.zIndex = String(10 - a);
          card.el.setAttribute('aria-hidden', String(d !== 0));
          card.frame.tabIndex = d === 0 && card.frame.tagName === 'A' ? 0 : -1;
          card.d = d;
        });
        // Jumping photos get their transition back on the next frame.
        if (cards.some((card) => card.el.classList.contains('tvs-jump'))) {
          void stage.offsetWidth;
          cards.forEach((card) => card.el.classList.remove('tvs-jump'));
        }
      }

      // ---------- colors and counter ----------

      function paint() {
        const slide = slides[active] || {};
        root.style.setProperty('--tvs-bg', HEX.test(slide.bg || '') ? slide.bg : o.background);
        root.style.setProperty('--tvs-fg', HEX.test(slide.fg || '') ? slide.fg : o.textColor);
      }

      function counter(dir) {
        const n = slides.length;
        cur.innerHTML = '';
        cur.appendChild(make('span', null, String(active + 1)));
        total.textContent = String(n);
        cur.classList.remove('tvs-roll-up', 'tvs-roll-down');
        if (dir) {
          void cur.offsetWidth;
          cur.classList.add(dir > 0 ? 'tvs-roll-up' : 'tvs-roll-down');
        }
        up.disabled = !o.loop && active === 0;
        down.disabled = !o.loop && active === n - 1;
      }

      // ---------- navigation ----------

      function canGo(by) {
        const n = slides.length;
        if (n < 2) return false;
        return o.loop || (active + by >= 0 && active + by <= n - 1);
      }

      function go(i, announce = true) {
        const n = slides.length;
        if (!n) return;
        const target = o.loop ? ((i % n) + n) % n : clamp(i, 0, n - 1);
        if (target === active) return;
        // Direction of the move as seen on screen (the shortest way round with Loop).
        const d = offset(target);
        const dir = d > 0 ? 1 : -1;
        active = target;
        place();
        showWords(dir);
        paint();
        counter(dir);
        if (announce) live.textContent = `${active + 1} / ${n}${slides[active].title ? ` · ${slides[active].title}` : ''}`;
        restartTimer(true);
      }

      down.addEventListener('click', () => go(active + 1));
      up.addEventListener('click', () => go(active - 1));

      root.addEventListener('keydown', (e) => {
        const map = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        if (!(e.key in map)) return;
        if (e.target.closest && e.target.closest('input, textarea, select')) return;
        e.preventDefault();
        go(active + map[e.key]);
      });

      // Mouse wheel (optional): one slide per gesture; at the ends without Loop the page scrolls.
      root.addEventListener('wheel', (e) => {
        if (!o.wheel || Math.abs(e.deltaY) < 4 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        const by = e.deltaY > 0 ? 1 : -1;
        if (!canGo(by)) return;
        e.preventDefault();
        const now = Date.now();
        if (now < wheelLock) {
          wheelLock = now + 220; // still the same gesture (trackpad inertia)
          return;
        }
        wheelLock = now + Math.max(500, (+o.speed || 0.9) * 900);
        go(active + by);
      }, { passive: false });

      // ---------- drag / swipe ----------
      // Mouse: drag the stack up or down. Touch: swipe sideways (vertical swipes scroll the page).

      function onDown(e) {
        if (e.button !== 0 || slides.length < 2) return;
        drag = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', on: false, by: 0 };
        dragged = false;
        win.addEventListener('pointermove', onMove);
        win.addEventListener('pointerup', onUp);
        win.addEventListener('pointercancel', onCancel);
      }

      function onMove(e) {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.on) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
          if (drag.touch && Math.abs(dy) > Math.abs(dx)) {
            onCancel();
            return;
          }
          drag.on = true;
          dragged = true;
          root.classList.add('tvs-dragging');
        }
        if (drag.touch) {
          drag.by = dx < 0 ? 1 : -1;
          drag.dist = Math.abs(dx);
          return;
        }
        drag.by = dy < 0 ? 1 : -1;
        drag.dist = Math.abs(dy);
        // The stack follows the mouse, with resistance where it cannot go.
        root.classList.add('tvs-snap');
        place(canGo(drag.by) ? dy * 0.5 : dy * 0.15);
      }

      function onCancel() {
        win.removeEventListener('pointermove', onMove);
        win.removeEventListener('pointerup', onUp);
        win.removeEventListener('pointercancel', onCancel);
        drag = null;
        root.classList.remove('tvs-dragging');
      }

      function onUp() {
        const d = drag;
        onCancel();
        if (!d || !d.on) return;
        root.classList.remove('tvs-snap');
        void stage.offsetWidth;
        if (d.dist >= Math.min(70, size.h * 0.2) && canGo(d.by)) go(active + d.by);
        else place();
        // The click that ends a drag must not open or select a photo.
        win.setTimeout(() => {
          dragged = false;
        }, 0);
      }

      stage.addEventListener('pointerdown', onDown);

      // ---------- autoplay ----------

      function paused() {
        return !o.autoplay || reduceMotion.matches || hovering || drag || !inView || doc.hidden
          || root.contains(doc.activeElement) || slides.length < 2;
      }

      function restartTimer(force) {
        const key = `${o.autoplay}|${o.interval}`;
        if (key === timerKey && !force) return;
        timerKey = key;
        win.clearInterval(timer);
        if (o.autoplay) {
          timer = win.setInterval(() => {
            if (!paused()) go(!o.loop && active === slides.length - 1 ? 0 : active + 1, false);
          }, Math.max(1, o.interval) * 1000);
        }
      }

      root.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'touch') hovering = true;
      });
      root.addEventListener('pointerleave', () => {
        hovering = false;
      });

      // ---------- config ----------

      // Size changes move everything: no transitions for that.
      function relayout() {
        root.classList.add('tvs-snap');
        fitTitles();
        measure();
        place();
        void root.offsetWidth;
        root.classList.remove('tvs-snap');
      }

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        o = global.Teora.resolve(cfg, bp);

        slides = (Array.isArray(o.slides) ? o.slides : []).filter((slide) => slide && slide.url);
        const key = JSON.stringify(slides.map((s) => [s.url, s.link, s.title]));
        const rebuilt = key !== dataKey;
        if (rebuilt) {
          dataKey = key;
          build();
        }
        active = clamp(active, 0, Math.max(0, slides.length - 1));

        el.style.height = `${Math.max(200, +o.height || 600)}px`;
        root.dataset.layout = o.layout === 'right' ? 'right' : 'left';
        root.toggleAttribute('data-stack', bp === 'phone');
        root.dataset.shadow = o.shadow ? 'on' : 'off';
        root.dataset.zoom = o.zoom ? 'on' : 'off';
        const vars = {
          '--tvs-speed': `${Math.max(0.3, +o.speed || 0.9)}s`,
          '--tvs-cw': `${clamp(+o.cardWidth, 10, 95)}%`,
          '--tvs-pad': `${+o.padding || 0}px`,
          '--tvs-title': `${+o.titleSize || 168}px`,
          '--tvs-btn': `${+o.buttonSize || 88}px`,
          '--tvs-radius': `${+o.radius || 0}px`,
          '--tvs-weight': String(o.weight || 500),
          '--tvs-track': `${(+o.tracking || 0) / 100}em`,
        };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
        ctrl.hidden = (!o.buttons && !o.counter) || slides.length < 2;
        down.hidden = !o.buttons;
        up.hidden = !o.buttons;
        count.hidden = !o.counter;

        applyContent();
        if (rebuilt) root.classList.add('tvs-snap');
        showWords(0);
        paint();
        counter(0);
        relayout();
        restartTimer(false);
      }

      apply();
      if (doc.fonts && doc.fonts.ready) {
        doc.fonts.ready.then(() => {
          if (!destroyed) relayout();
        });
      }

      let last = '';
      const ro = new win.ResizeObserver(() => {
        if (!el.isConnected) {
          destroy();
          return;
        }
        const now = `${el.clientWidth}x${el.clientHeight}`;
        if (now === last) return;
        last = now;
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
        else relayout();
      });
      ro.observe(el);
      // The breakpoint follows the window, which can change without this element resizing.
      const onWinResize = () => {
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
      };
      win.addEventListener('resize', onWinResize);

      let io = null;
      if (win.IntersectionObserver) {
        io = new win.IntersectionObserver((entries) => {
          inView = entries[entries.length - 1].isIntersecting;
        });
        io.observe(el);
      }

      function destroy() {
        if (destroyed) return;
        destroyed = true;
        win.clearInterval(timer);
        onCancel();
        ro.disconnect();
        win.removeEventListener('resize', onWinResize);
        if (io) io.disconnect();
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
