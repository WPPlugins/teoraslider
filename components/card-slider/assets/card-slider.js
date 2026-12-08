/*
 * Card Slider — one large card in the centre, the neighbours peeking at the sides.
 *
 * Every card has the same width; the active one is taller and the side ones
 * shorter (Side cards %). Cards are placed side by side with transforms, so
 * going to another card is one transition of position and height: the side
 * card slides to the centre while it grows. Photos fill their card
 * (object-fit: cover) from the slide's focal point, so photos of different
 * sizes never show while sliding. With Loop, cards wrap around; a card that
 * jumps from one end to the other does it off screen, without a transition.
 *
 * Registered in Teora as "card-slider".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-card-slider-styles';
  const EASE = 'cubic-bezier(.22,.8,.24,1)';
  const PAD = 44; // room above and below the cards for the hover glow
  const STYLES = `
.tcs {
  --tcs-radius: 24px; --tcs-speed: .7s; --tcs-from: #4399FF; --tcs-to: #9583FF; --tcs-title: 28px;
  position: relative; width: 100%; font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.tcs *, .tcs *::before, .tcs *::after { box-sizing: border-box; }
.tcs [hidden] { display: none !important; }
.tcs-viewport { position: relative; overflow: hidden; touch-action: pan-y; outline: none; }
.tcs-card {
  position: absolute; left: 50%; top: 50%; margin: 0; transform: translate(calc(-50% + var(--x, 0px)), -50%);
  transition: transform var(--tcs-speed) ${EASE}, height var(--tcs-speed) ${EASE}, opacity .3s ease;
  -webkit-tap-highlight-color: transparent;
}
.tcs-dragging .tcs-card, .tcs-card.tcs-jump { transition: none; }
/* A soft halo only, no ring: the card's shape blurred behind it, fading out ~30px. */
.tcs-glow {
  position: absolute; inset: 0; border-radius: var(--tcs-radius); pointer-events: none;
  background: linear-gradient(96deg, var(--tcs-from), var(--tcs-to)); filter: blur(12px); opacity: 0; transition: opacity .35s ease;
}
.tcs[data-glow="on"] .tcs-card:hover .tcs-glow, .tcs[data-glow="on"] .tcs-card:focus-within .tcs-glow { opacity: 1; }
.tcs a.tcs-frame, .tcs div.tcs-frame {
  position: absolute; inset: 0; z-index: 1; display: block; overflow: hidden; isolation: isolate;
  border-radius: var(--tcs-radius); background: #1d1d20; color: #fff; text-decoration: none; outline: none; cursor: pointer;
}
.tcs-card.tcs-active div.tcs-frame { cursor: default; }
.tcs-frame:focus-visible { box-shadow: 0 0 0 3px #fff, 0 0 0 5px var(--tcs-from); }
.tcs .tcs-img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; margin: 0; padding: 0; border: 0;
  object-fit: cover; user-select: none; -webkit-user-drag: none; pointer-events: none;
}
.tcs-scrim {
  position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(90deg, rgba(0,0,0,.42), rgba(0,0,0,0) 62%), linear-gradient(0deg, rgba(0,0,0,.38), rgba(0,0,0,0) 55%);
}
.tcs-tag {
  position: absolute; z-index: 1; top: max(18px, 8%); left: max(18px, 5.5%); max-width: calc(100% - 36px); padding: 4px 8px; border-radius: 4px;
  background: rgba(16,16,18,.82); color: #fff; font: 500 12px/1.3 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.tcs-body {
  position: absolute; z-index: 1; left: max(18px, 5.5%); right: max(18px, 5.5%); bottom: max(18px, 9%);
  display: flex; flex-direction: column; align-items: flex-start; gap: 14px;
}
.tcs-title {
  max-width: 34em; margin: 0; color: #fff; font-size: var(--tcs-title); font-weight: 600; line-height: 1.25; letter-spacing: -.01em;
  text-wrap: balance; text-shadow: 0 1px 12px rgba(0,0,0,.25);
}
.tcs-more { display: inline-flex; align-items: center; color: #fff; font-size: 15px; font-weight: 500; line-height: 1.2; white-space: nowrap; }
.tcs-more-text { display: inline-block; max-width: 0; overflow: hidden; opacity: 0; transition: max-width .35s ${EASE}, opacity .25s ease, margin .35s ${EASE}; }
.tcs-more svg { flex: none; display: block; width: 18px; height: 18px; transition: transform .25s ease; }
.tcs-card:hover .tcs-more-text, .tcs-frame:focus-visible .tcs-more-text { max-width: 20em; margin-right: 8px; opacity: 1; }
.tcs-card:hover .tcs-more svg { transform: translateX(2px); }
@media (hover: none) { .tcs-more-text { max-width: 20em; margin-right: 8px; opacity: 1; } }

.tcs-nav { position: relative; display: flex; justify-content: center; margin-top: -16px; }
.tcs-pill {
  display: inline-flex; align-items: center; gap: 2px; padding: 4px; border-radius: 999px;
  background: #161d26; color: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.12);
}
.tcs[data-nav="light"] .tcs-pill { background: #fff; color: #161d26; box-shadow: 0 0 0 1px rgba(0,0,0,.08), 0 2px 10px rgba(0,0,0,.08); }
.tcs button.tcs-arrow {
  all: unset; box-sizing: border-box; display: flex; align-items: center; justify-content: center; width: 36px; height: 36px;
  border-radius: 999px; color: inherit; cursor: pointer; transition: background-color .2s ease, opacity .2s ease, scale .15s ease-out;
}
.tcs button.tcs-arrow svg { display: block; width: 18px; height: 18px; }
.tcs button.tcs-arrow:hover { background: color-mix(in srgb, currentColor 14%, transparent); }
.tcs button.tcs-arrow:active { scale: .92; }
.tcs button.tcs-arrow:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
.tcs button.tcs-arrow:disabled { opacity: .35; cursor: default; background: none; }
.tcs-count { min-width: 3.4em; padding: 0 4px; font-size: 14px; font-weight: 600; text-align: center; font-variant-numeric: tabular-nums; letter-spacing: .02em; }
.tcs-note {
  display: flex; align-items: center; justify-content: center; min-height: 220px; padding: 20px; border-radius: var(--tcs-radius);
  border: 1px dashed rgba(0,0,0,.15); color: #6b6a65; font-size: 13px; text-align: center;
}
.tcs-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .tcs-card, .tcs-glow, .tcs-more-text, .tcs-more svg { transition: none; }
}
`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON_PREV = svg('M15 18l-6-6 6-6');
  const ICON_NEXT = svg('M9 18l6-6-6-6');
  const ICON_ARROW = svg('M5 12h14M13 6l6 6-6 6');
  const FOCUS = { center: '50% 50%', top: '50% 0%', bottom: '50% 100%', left: '0% 50%', right: '100% 50%' };

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function ratioOf(value) {
    const [a, b] = String(value || '2:1').split(':').map(Number);
    return a > 0 && b > 0 ? a / b : 2;
  }

  global.Teora.register('card-slider', {
    mount(el, config, env) {
      const doc = el.ownerDocument;
      const win = doc.defaultView || global;
      injectStyles(doc);

      const reduceMotion = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
      // In the editors a click selects the widget: links do not navigate there.
      const editing = !!(env && (env.editor || env.preview))
        || !!(win.elementorFrontend && win.elementorFrontend.isEditMode && win.elementorFrontend.isEditMode());

      const make = (tag, className) => {
        const node = doc.createElement(tag);
        if (className) node.className = className;
        return node;
      };

      el.textContent = '';
      el.style.width = '100%';
      el.style.height = 'auto';

      const root = make('div', 'tcs');
      root.setAttribute('role', 'region');
      root.setAttribute('aria-roledescription', 'carousel');
      const viewport = make('div', 'tcs-viewport');
      const nav = make('div', 'tcs-nav');
      const pill = make('div', 'tcs-pill');
      const prev = make('button', 'tcs-arrow');
      prev.type = 'button';
      prev.setAttribute('aria-label', __('Previous', 'teoraslider'));
      prev.innerHTML = ICON_PREV;
      const next = make('button', 'tcs-arrow');
      next.type = 'button';
      next.setAttribute('aria-label', __('Next', 'teoraslider'));
      next.innerHTML = ICON_NEXT;
      const count = make('span', 'tcs-count');
      count.setAttribute('aria-hidden', 'true');
      const live = make('span', 'tcs-sr');
      live.setAttribute('aria-live', 'polite');
      pill.append(prev, count, next);
      nav.appendChild(pill);
      root.append(viewport, nav, live);
      el.appendChild(root);

      let cfg = config;
      let o = {};
      let bp = null;
      let slides = [];
      let cards = []; // [{ el, frame, d }]
      let active = 0;
      let dataKey = '';
      let size = { w: 0, h: 0, step: 0 };
      let hovering = false;
      let inView = true;
      let timer = 0;
      let timerKey = '';
      let destroyed = false;
      let drag = null;
      let dragged = false;

      // ---------- cards ----------

      function buildCards() {
        viewport.textContent = '';
        cards = [];
        if (!slides.length) {
          const note = make('div', 'tcs-note');
          note.textContent = __('Add images to the slider.', 'teoraslider');
          viewport.appendChild(note);
          return;
        }

        slides.forEach((slide, i) => {
          const card = make('div', 'tcs-card');
          card.setAttribute('role', 'group');
          card.setAttribute('aria-roledescription', 'slide');
          card.setAttribute('aria-label', `${i + 1} / ${slides.length}`);

          const glow = make('span', 'tcs-glow');
          const frame = make(slide.link ? 'a' : 'div', 'tcs-frame');
          if (slide.link) frame.href = slide.link;

          const img = make('img', 'tcs-img');
          global.Teora.setImage(img, slide, el);
          img.decoding = 'async';
          img.draggable = false;

          const scrim = make('span', 'tcs-scrim');
          const tag = make('span', 'tcs-tag');
          const body = make('div', 'tcs-body');
          const title = make('h3', 'tcs-title');
          const more = make('span', 'tcs-more');
          const moreText = make('span', 'tcs-more-text');
          more.append(moreText);
          more.insertAdjacentHTML('beforeend', ICON_ARROW);
          body.append(title, more);
          frame.append(img, scrim, tag, body);
          card.append(glow, frame);

          frame.addEventListener('click', (e) => {
            if (dragged) {
              e.preventDefault();
              return;
            }
            if (i !== active) {
              e.preventDefault();
              go(i);
            } else if (editing) {
              e.preventDefault();
            }
          });

          viewport.appendChild(card);
          cards.push({ el: card, frame, img, tag, title, more, moreText, d: null });
        });
      }

      // Texts and focal points change without rebuilding the cards.
      function applyContent() {
        cards.forEach((card, i) => {
          const slide = slides[i];
          card.img.alt = slide.title || '';
          card.img.style.objectPosition = FOCUS[slide.focus] || FOCUS.center;
          card.tag.textContent = slide.category || '';
          card.tag.hidden = !o.showTag || !slide.category;
          card.title.textContent = slide.title || '';
          card.title.hidden = !o.showTitle || !slide.title;
          card.moreText.textContent = o.linkText || '';
          card.more.hidden = !slide.link && !o.linkText;
        });
      }

      // Signed distance of card i from the active one (wrapped with Loop).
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
        const W = viewport.clientWidth || el.clientWidth || 1000;
        const w = Math.round((W * clamp(o.cardWidth, 10, 100)) / 100);
        const h = Math.round(w / ratioOf(o.ratio));
        size = { w, h, step: w + o.gap };
        viewport.style.height = `${h + PAD * 2}px`;
      }

      function place(dx) {
        const sideH = Math.round((size.h * clamp(o.sideSize, 50, 100)) / 100);
        cards.forEach((card, i) => {
          const d = offset(i);
          const jump = card.d !== null && Math.abs(d - card.d) > 1;
          card.el.classList.toggle('tcs-jump', jump);
          card.el.classList.toggle('tcs-active', d === 0);
          card.el.style.width = `${size.w}px`;
          card.el.style.height = `${d === 0 ? size.h : sideH}px`;
          card.el.style.setProperty('--x', `${d * size.step + (dx || 0)}px`);
          card.el.style.visibility = Math.abs(d) > 2 ? 'hidden' : '';
          card.el.style.zIndex = String(10 - Math.abs(d));
          const hiddenCard = d !== 0;
          card.el.setAttribute('aria-hidden', String(hiddenCard));
          card.frame.tabIndex = hiddenCard ? -1 : 0;
          card.d = d;
        });
        // Jumping cards get their transition back on the next frame.
        if (cards.some((card) => card.el.classList.contains('tcs-jump'))) {
          void viewport.offsetWidth;
          cards.forEach((card) => card.el.classList.remove('tcs-jump'));
        }

        const n = slides.length;
        count.textContent = n ? `${active + 1} / ${n}` : '';
        prev.disabled = !o.loop && active === 0;
        next.disabled = !o.loop && active === n - 1;
      }

      function go(i, announce = true) {
        const n = slides.length;
        if (!n) return;
        const target = o.loop ? ((i % n) + n) % n : clamp(i, 0, n - 1);
        if (target === active) return;
        active = target;
        place();
        if (announce) live.textContent = `${active + 1} / ${n}${slides[active].title ? ` · ${slides[active].title}` : ''}`;
        restartTimer(true);
      }

      prev.addEventListener('click', () => go(active - 1));
      next.addEventListener('click', () => go(active + 1));

      root.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        if (e.target.closest && e.target.closest('input, textarea, select')) return;
        e.preventDefault();
        go(active + (e.key === 'ArrowLeft' ? -1 : 1));
      });

      // ---------- drag / swipe ----------

      function onDown(e) {
        if (e.button !== 0 || slides.length < 2) return;
        drag = { x: e.clientX, y: e.clientY, dx: 0, on: false };
        dragged = false;
        win.addEventListener('pointermove', onMove);
        win.addEventListener('pointerup', onUp);
        win.addEventListener('pointercancel', onUp);
      }

      function onMove(e) {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        if (!drag.on) {
          if (Math.abs(dx) < 8) return;
          // A mostly vertical move is a page scroll, not a swipe.
          if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) {
            onUp();
            return;
          }
          drag.on = true;
          dragged = true;
          root.classList.add('tcs-dragging');
        }
        let shift = dx;
        // Resistance past the ends without Loop.
        if (!o.loop && ((active === 0 && dx > 0) || (active === slides.length - 1 && dx < 0))) shift = dx / 3;
        drag.dx = dx;
        place(shift);
      }

      function onUp() {
        win.removeEventListener('pointermove', onMove);
        win.removeEventListener('pointerup', onUp);
        win.removeEventListener('pointercancel', onUp);
        if (!drag) return;
        const { dx, on } = drag;
        drag = null;
        if (!on) return;
        root.classList.remove('tcs-dragging');
        const limit = Math.min(80, size.w * 0.15);
        if (dx <= -limit) go(active + 1);
        else if (dx >= limit) go(active - 1);
        else place();
        // The click that ends a drag must not open or select a card.
        win.setTimeout(() => {
          dragged = false;
        }, 0);
      }

      viewport.addEventListener('pointerdown', onDown);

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

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        o = global.Teora.resolve(cfg, bp);

        slides = (Array.isArray(o.slides) ? o.slides : []).filter((slide) => slide && slide.url);
        const key = JSON.stringify(slides.map((s) => [s.url, s.link]));
        if (key !== dataKey) {
          dataKey = key;
          buildCards();
        }
        active = clamp(active, 0, Math.max(0, slides.length - 1));

        root.dataset.glow = o.glow ? 'on' : 'off';
        root.dataset.nav = o.navTheme === 'light' ? 'light' : 'dark';
        root.style.setProperty('--tcs-radius', `${o.radius}px`);
        root.style.setProperty('--tcs-speed', `${o.speed}s`);
        root.style.setProperty('--tcs-from', o.glowFrom);
        root.style.setProperty('--tcs-to', o.glowTo);
        root.style.setProperty('--tcs-title', `${o.titleSize}px`);
        nav.hidden = !o.nav || slides.length < 2;

        applyContent();
        measure();
        place();
        restartTimer(false);
      }

      apply();

      let lastWidth = el.clientWidth;
      const ro = new win.ResizeObserver(() => {
        if (!el.isConnected) {
          destroy();
          return;
        }
        if (el.clientWidth === lastWidth) return;
        lastWidth = el.clientWidth;
        if (global.Teora.breakpointOf(el, env) !== bp) {
          apply();
          return;
        }
        // Resizing moves every card: no transition for that.
        root.classList.add('tcs-dragging');
        measure();
        place();
        void viewport.offsetWidth;
        root.classList.remove('tcs-dragging');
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
        onUp();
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
