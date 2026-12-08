/*
 * Thumb Gallery — a large photo with a column of reference images on the
 * right. A click on a reference shows its photo (crossfade). Every photo may
 * have its own reference image; without one, its "large" copy or the photo
 * itself is used. When the column overflows, arrows (and the wheel / touch)
 * scroll it. Autoplay pauses while the cursor is over the component, while it
 * is off screen, with the tab hidden and while a reference has keyboard focus.
 *
 * Registered in Teora as "thumb-gallery".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-thumb-gallery-styles';
  const RING = 4; // room around each reference for the selection ring
  const STYLES = `
.ttg { position: relative; display: flex; width: 100%; height: 100%; gap: var(--ttg-gap); }
.ttg-main {
  position: relative; flex: 1 1 auto; min-width: 0; overflow: hidden; isolation: isolate;
  border-radius: var(--ttg-radius); background: rgba(127,127,127,.12); touch-action: pan-y;
}
.ttg .ttg-main .ttg-photo {
  position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; margin: 0; display: block;
  object-fit: var(--ttg-fit); opacity: 0; z-index: 0; transform: scale(1.035); transition: none;
  pointer-events: none; user-select: none; -webkit-user-drag: none;
}
.ttg .ttg-main .ttg-photo.is-prev { opacity: 1; transform: none; }
.ttg[data-fit="contain"] .ttg-main .ttg-photo.is-prev { opacity: 0; transition: opacity var(--ttg-speed) ease; }
.ttg .ttg-main .ttg-photo.is-active {
  opacity: 1; z-index: 1; transform: none;
  transition: opacity var(--ttg-speed) ease, transform calc(var(--ttg-speed) * 2.4) cubic-bezier(.2,.7,.2,1);
}
.ttg-side { position: relative; flex: 0 0 calc(var(--ttg-tw) + ${RING * 2}px); min-width: 0; }
.ttg-side[hidden] { display: none; }
.ttg-list {
  --ttg-mt: 0px; --ttg-mb: 0px;
  position: relative; display: flex; flex-direction: column; gap: var(--ttg-tgap);
  height: 100%; margin: 0; padding: ${RING}px; box-sizing: border-box; list-style: none;
  overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;
  scrollbar-width: none; -ms-overflow-style: none;
  -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 var(--ttg-mt), #000 calc(100% - var(--ttg-mb)), transparent 100%);
  mask-image: linear-gradient(to bottom, transparent 0, #000 var(--ttg-mt), #000 calc(100% - var(--ttg-mb)), transparent 100%);
}
.ttg-list::-webkit-scrollbar { display: none; }
.ttg[data-up="1"] .ttg-list { --ttg-mt: 42px; }
.ttg[data-down="1"] .ttg-list { --ttg-mb: 42px; }
.ttg .ttg-thumb {
  position: relative; flex: none; display: block; width: 100%; aspect-ratio: var(--ttg-ratio);
  margin: 0; padding: 0; border: 0; border-radius: var(--ttg-tradius); overflow: hidden;
  background: rgba(127,127,127,.15); cursor: pointer; opacity: calc(1 - var(--ttg-dim));
  box-shadow: 0 0 0 0 transparent; -webkit-tap-highlight-color: transparent;
  transition: opacity .25s ease, box-shadow .25s ease, transform .25s ease;
}
.ttg .ttg-thumb:hover { opacity: 1; transform: translateY(-1px); }
.ttg .ttg-thumb.is-active { opacity: 1; transform: none; box-shadow: 0 0 0 2px #fff, 0 0 0 ${RING}px var(--ttg-accent); }
.ttg .ttg-thumb:focus { outline: none; }
.ttg .ttg-thumb:focus-visible { box-shadow: 0 0 0 2px #fff, 0 0 0 ${RING}px var(--ttg-accent); opacity: 1; }
.ttg .ttg-thumb img {
  display: block; width: 100%; height: 100%; max-width: none; margin: 0; object-fit: cover;
  pointer-events: none; -webkit-user-drag: none;
}
.ttg-bar {
  position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--ttg-accent);
  transform: scaleX(0); transform-origin: left center; pointer-events: none; opacity: 0;
}
.ttg[data-progress="on"].ttg-running .ttg-thumb.is-active .ttg-bar {
  opacity: 1; animation: ttg-progress var(--ttg-interval) linear forwards;
}
@keyframes ttg-progress { to { transform: scaleX(1); } }
.ttg .ttg-arrow {
  position: absolute; left: 50%; z-index: 2; width: 30px; height: 30px; margin: 0 0 0 -15px; padding: 0;
  display: grid; place-items: center; border: 0; border-radius: 50%; cursor: pointer;
  background: rgba(255,255,255,.96); color: #1d1d1f; box-shadow: 0 2px 10px rgba(0,0,0,.22);
  opacity: 0; visibility: hidden; transform: translateY(var(--ttg-shift, 0)) scale(.85);
  transition: opacity .2s ease, transform .2s ease, visibility 0s linear .2s;
}
.ttg[data-arrows="dark"] .ttg-arrow { background: rgba(20,20,22,.88); color: #fff; }
.ttg .ttg-arrow svg { width: 16px; height: 16px; display: block; }
.ttg .ttg-arrow:hover { transform: translateY(var(--ttg-shift, 0)) scale(1.08); }
.ttg .ttg-arrow:focus { outline: none; }
.ttg .ttg-arrow:focus-visible { outline: 2px solid var(--ttg-accent); outline-offset: 2px; }
.ttg-up { top: 6px; --ttg-shift: -4px; }
.ttg-down { bottom: 6px; --ttg-shift: 4px; }
.ttg[data-up="1"] .ttg-up, .ttg[data-down="1"] .ttg-down {
  opacity: 1; visibility: visible; transform: none; transition: opacity .2s ease, transform .2s ease;
}
.ttg[data-up="1"] .ttg-up:hover, .ttg[data-down="1"] .ttg-down:hover { transform: scale(1.08); }
@media (prefers-reduced-motion: reduce) {
  .ttg .ttg-main .ttg-photo, .ttg .ttg-main .ttg-photo.is-active { transform: none; transition: none; }
  .ttg .ttg-thumb, .ttg .ttg-arrow { transition: none; }
}
`;
  const CHEVRON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  global.Teora.register('thumb-gallery', {
    mount(el, config, env) {
      const doc = el.ownerDocument;
      const win = doc.defaultView || global;
      injectStyles(doc);

      const make = (tag, className) => {
        const node = doc.createElement(tag);
        if (className) node.className = className;
        return node;
      };

      el.textContent = '';
      el.style.position = 'relative';
      el.style.width = '100%';

      const root = make('div', 'ttg');
      const main = make('div', 'ttg-main');
      main.setAttribute('role', 'region');
      main.setAttribute('aria-roledescription', 'gallery');
      const side = make('div', 'ttg-side');
      const list = make('div', 'ttg-list');
      list.setAttribute('role', 'group');
      list.setAttribute('aria-label', __('Thumbnails', 'teoraslider'));
      const up = make('button', 'ttg-arrow ttg-up');
      const down = make('button', 'ttg-arrow ttg-down');
      up.type = 'button';
      down.type = 'button';
      up.innerHTML = CHEVRON;
      down.innerHTML = CHEVRON;
      up.querySelector('svg').style.transform = 'rotate(180deg)';
      up.setAttribute('aria-label', __('Show previous thumbnails', 'teoraslider'));
      down.setAttribute('aria-label', __('Show more thumbnails', 'teoraslider'));
      up.tabIndex = -1;
      down.tabIndex = -1;

      side.append(list, up, down);
      root.append(main, side);
      el.appendChild(root);

      const reduceMotion = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

      let cfg = config;
      let o = {};
      let bp = null;
      let items = [];
      let photos = [];
      let thumbs = [];
      let dataKey = null;
      let active = 0;
      let prev = -1;
      let prevTimer = 0;
      let timer = 0;
      let hovering = false;
      let inView = true;
      let destroyed = false;

      // ---------- build ----------

      function load(i) {
        const photo = photos[i];
        if (photo && !photo.getAttribute('src')) global.Teora.setImage(photo, items[i], el);
      }

      function build() {
        main.textContent = '';
        list.textContent = '';
        photos = items.map((item) => {
          const img = make('img', 'ttg-photo');
          img.alt = item.title || '';
          img.decoding = 'async';
          img.draggable = false;
          main.appendChild(img);
          return img;
        });
        thumbs = items.map((item, i) => {
          const b = make('button', 'ttg-thumb');
          b.type = 'button';
          b.setAttribute('aria-label', /* translators: 1: image number, 2: number of images. */ sprintf(__('Image %1$d of %2$d', 'teoraslider'), i + 1, items.length) + (item.title ? `: ${item.title}` : ''));
          const img = make('img');
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
          img.draggable = false;
          img.src = item.reference || item.thumb || item.url;
          b.append(img, make('span', 'ttg-bar'));
          b.addEventListener('click', () => go(i));
          list.appendChild(b);
          return b;
        });
        prev = -1;
        active = clamp(active, 0, Math.max(0, items.length - 1));
        show(true);
      }

      // ---------- selection ----------

      function show(instant) {
        win.clearTimeout(prevTimer);
        photos.forEach((p, i) => {
          p.classList.toggle('is-active', i === active);
          p.classList.toggle('is-prev', i === prev && !instant);
        });
        thumbs.forEach((t, i) => {
          const on = i === active;
          t.classList.toggle('is-active', on);
          if (on) t.setAttribute('aria-current', 'true');
          else t.removeAttribute('aria-current');
        });
        if (items.length) {
          load(active);
          load((active + 1) % items.length);
        }
        // The previous photo stays under the new one while it fades in.
        if (prev >= 0 && !instant) {
          prevTimer = win.setTimeout(() => {
            if (photos[prev]) photos[prev].classList.remove('is-prev');
          }, o.speed * 1000 + 60);
        }
        reveal(active, !instant);
      }

      function go(i) {
        if (!items.length) return;
        const next = ((i % items.length) + items.length) % items.length;
        if (next !== active) {
          if (prev >= 0 && photos[prev]) photos[prev].classList.remove('is-prev');
          prev = active;
          active = next;
          show(false);
        }
        schedule();
      }

      // ---------- reference column ----------

      function smooth(yes) {
        return yes && !reduceMotion.matches ? 'smooth' : 'auto';
      }

      // Scrolls only the column (never the page) so the reference is fully visible.
      function reveal(i, animate) {
        const t = thumbs[i];
        if (!t || list.scrollHeight <= list.clientHeight) return;
        const margin = 46; // keep it clear of the arrows
        const top = t.offsetTop;
        const bottom = top + t.offsetHeight;
        let target = null;
        if (top - margin < list.scrollTop) target = top - margin;
        else if (bottom + margin > list.scrollTop + list.clientHeight) target = bottom + margin - list.clientHeight;
        if (target !== null) list.scrollTo({ top: Math.max(0, target), behavior: smooth(animate) });
      }

      function arrows() {
        const canUp = list.scrollTop > 2;
        const canDown = list.scrollTop + list.clientHeight < list.scrollHeight - 2;
        root.dataset.up = canUp ? '1' : '0';
        root.dataset.down = canDown ? '1' : '0';
      }

      function page(dir) {
        const step = Math.max(40, list.clientHeight - (thumbs[0] ? thumbs[0].offsetHeight : 0));
        list.scrollBy({ top: dir * step, behavior: smooth(true) });
      }

      list.addEventListener('scroll', arrows, { passive: true });
      up.addEventListener('click', () => page(-1));
      down.addEventListener('click', () => page(1));

      list.addEventListener('keydown', (e) => {
        const keys = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 };
        let next = null;
        if (e.key in keys) next = clamp(active + keys[e.key], 0, items.length - 1);
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = items.length - 1;
        if (next === null) return;
        e.preventDefault();
        go(next);
        thumbs[next].focus({ preventScroll: true });
      });

      // Swipe on the photo (touch / pen) to change it.
      let swipe = null;
      main.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return;
        swipe = { x: e.clientX, y: e.clientY };
      });
      main.addEventListener('pointerup', (e) => {
        if (!swipe) return;
        const dx = e.clientX - swipe.x;
        const dy = e.clientY - swipe.y;
        swipe = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(active + (dx < 0 ? 1 : -1));
      });
      main.addEventListener('pointercancel', () => {
        swipe = null;
      });

      // ---------- autoplay ----------

      function keyboardFocus() {
        const a = doc.activeElement;
        if (!a || !root.contains(a)) return false;
        try {
          return a.matches(':focus-visible');
        } catch (_) {
          return true;
        }
      }

      function paused() {
        return !o.autoplay || items.length < 2 || hovering || !inView || doc.hidden
          || reduceMotion.matches || keyboardFocus();
      }

      // Every (re)start waits a full interval, so leaving the component never
      // jumps straight to the next photo.
      function schedule() {
        win.clearTimeout(timer);
        root.classList.remove('ttg-running');
        if (destroyed || paused()) return;
        void root.offsetWidth; // restart the progress bar
        root.classList.add('ttg-running');
        timer = win.setTimeout(() => go(active + 1), Math.max(0.5, o.interval) * 1000);
      }

      root.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        hovering = true;
        schedule();
      });
      root.addEventListener('pointerleave', () => {
        if (!hovering) return;
        hovering = false;
        schedule();
      });
      root.addEventListener('focusin', schedule);
      root.addEventListener('focusout', () => win.setTimeout(schedule, 0));
      const onVisibility = () => schedule();
      doc.addEventListener('visibilitychange', onVisibility);

      // ---------- config ----------

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        o = global.Teora.resolve(cfg, bp);

        items = (Array.isArray(o.images) ? o.images : []).filter((item) => item && item.url);
        const key = JSON.stringify(items.map((i) => [i.url, i.thumb, i.reference, i.title]));
        if (key !== dataKey) {
          dataKey = key;
          build();
        }

        const [rw, rh] = String(o.thumbRatio || '4:3').split(':').map(Number);
        el.style.height = `${o.height}px`;
        root.dataset.fit = o.fit === 'contain' ? 'contain' : 'cover';
        root.dataset.progress = o.progress ? 'on' : 'off';
        root.dataset.arrows = o.arrowTheme === 'dark' ? 'dark' : 'light';
        root.style.setProperty('--ttg-fit', o.fit === 'contain' ? 'contain' : 'cover');
        root.style.setProperty('--ttg-gap', `${o.gap}px`);
        root.style.setProperty('--ttg-tw', `${o.thumbWidth}px`);
        root.style.setProperty('--ttg-tgap', `${o.thumbGap}px`);
        root.style.setProperty('--ttg-ratio', `${rw || 4} / ${rh || 3}`);
        root.style.setProperty('--ttg-radius', `${o.radius}px`);
        root.style.setProperty('--ttg-tradius', `${o.thumbRadius}px`);
        root.style.setProperty('--ttg-accent', o.accent);
        root.style.setProperty('--ttg-dim', String(o.dim || 0));
        root.style.setProperty('--ttg-speed', `${o.speed}s`);
        root.style.setProperty('--ttg-interval', `${Math.max(0.5, o.interval)}s`);
        side.hidden = items.length < 2;

        arrows();
        reveal(active, false);
        schedule();
      }

      apply();

      const ro = new win.ResizeObserver(() => {
        if (!el.isConnected) {
          destroy();
          return;
        }
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
        else {
          arrows();
          reveal(active, false);
        }
      });
      ro.observe(el);
      ro.observe(list);
      const onWinResize = () => {
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
      };
      win.addEventListener('resize', onWinResize);

      let io = null;
      if (win.IntersectionObserver) {
        io = new win.IntersectionObserver((entries) => {
          const now = entries[entries.length - 1].isIntersecting;
          if (now === inView) return;
          inView = now;
          schedule();
        });
        io.observe(el);
      }

      function destroy() {
        if (destroyed) return;
        destroyed = true;
        win.clearTimeout(timer);
        win.clearTimeout(prevTimer);
        ro.disconnect();
        if (io) io.disconnect();
        win.removeEventListener('resize', onWinResize);
        doc.removeEventListener('visibilitychange', onVisibility);
      }

      return {
        update(next) {
          cfg = next;
          apply();
        },
        destroy,
      };
    },
  });
})(window);
