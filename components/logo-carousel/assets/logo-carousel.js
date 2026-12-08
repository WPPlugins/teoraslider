/*
 * Logo Carousel — one endless row of logos. The row is a set of logos repeated
 * as many times as needed to cover the width; it moves with
 * requestAnimationFrame and wraps every time it travels one set.
 *
 * Speed is eased towards a target, so every change is smooth:
 *   target = speed × direction × scroll direction × (1 + burst) × hover
 * Scrolling up flips the scroll direction, scrolling down restores it; every
 * scrolled pixel adds to the burst, which then decays. It only runs while the
 * component is on screen.
 *
 * Registered in Teora as "logo-carousel".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-logo-carousel-styles';
  const STYLES = `
.tlc { position: relative; width: 100%; box-sizing: border-box; padding: var(--tlc-pad) 0; border-radius: var(--tlc-radius); background: var(--tlc-bg); }
.tlc-viewport {
  position: relative; width: 100%; overflow: hidden;
  -webkit-mask-image: linear-gradient(to right, transparent 0, #000 var(--tlc-fade), #000 calc(100% - var(--tlc-fade)), transparent 100%);
  mask-image: linear-gradient(to right, transparent 0, #000 var(--tlc-fade), #000 calc(100% - var(--tlc-fade)), transparent 100%);
}
.tlc-track { display: flex; align-items: center; width: max-content; will-change: transform; }
.tlc-set { display: flex; flex: none; align-items: center; gap: var(--tlc-gap); padding-right: var(--tlc-gap); }
.tlc .tlc-item { display: flex; flex: none; align-items: center; justify-content: center; height: var(--tlc-row); text-decoration: none; outline: none; }
.tlc a.tlc-item:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; border-radius: 4px; }
.tlc .tlc-item img {
  display: block; width: auto; max-width: none; height: calc(var(--tlc-h) * var(--tlc-scale, 1)); margin: 0;
  object-fit: contain; user-select: none; -webkit-user-drag: none;
  transition: filter .3s ease, opacity .3s ease;
}
.tlc[data-gray="on"] .tlc-item img { filter: grayscale(1); opacity: var(--tlc-gray-op); }
.tlc[data-gray="on"][data-hover-color="on"] .tlc-item:hover img,
.tlc[data-gray="on"][data-hover-color="on"] a.tlc-item:focus-visible img { filter: none; opacity: 1; }
`;

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  global.Teora.register('logo-carousel', {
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
      el.style.width = '100%';

      const root = make('div', 'tlc');
      root.setAttribute('role', 'region');
      root.setAttribute('aria-label', __('Logos', 'teoraslider'));
      const viewport = make('div', 'tlc-viewport');
      const track = make('div', 'tlc-track');
      viewport.appendChild(track);
      root.appendChild(viewport);
      el.appendChild(root);

      const reduceMotion = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

      let cfg = config;
      let o = {};
      let bp = null;
      let logos = [];
      let dataKey = null;
      let setWidth = 0;
      let copies = 0;
      let x = 0; // px travelled, 0..setWidth
      let v = 0; // current speed, px/s (sign = direction)
      let burst = 0;
      let scrollDir = 1;
      let hoverFactor = 1;
      let hovering = false;
      let inView = true;
      let raf = 0;
      let last = 0;
      let lastY = win.scrollY;
      let destroyed = false;

      // ---------- build ----------

      function buildSet(hidden) {
        const set = make('div', 'tlc-set');
        if (hidden) set.setAttribute('aria-hidden', 'true');
        logos.forEach((logo) => {
          const item = make(logo.link ? 'a' : 'span', 'tlc-item');
          if (logo.link) {
            item.href = logo.link;
            if (hidden) item.tabIndex = -1;
            if (/^https?:/i.test(logo.link) && !logo.link.startsWith(win.location.origin)) {
              item.target = '_blank';
              item.rel = 'noopener';
            }
          }
          const img = make('img');
          img.src = logo.url;
          img.alt = hidden ? '' : (logo.title || '');
          img.decoding = 'async';
          img.draggable = false;
          const scale = parseFloat(logo.scale) / 100;
          if (scale > 0 && scale !== 1) img.style.setProperty('--tlc-scale', String(scale));
          img.addEventListener('load', measure);
          item.appendChild(img);
          set.appendChild(item);
        });
        return set;
      }

      function build() {
        track.textContent = '';
        copies = 0;
        setWidth = 0;
        if (logos.length) {
          track.appendChild(buildSet(false));
          measure();
        }
      }

      // One set must be followed by enough copies to always cover the viewport.
      function measure() {
        const first = track.firstElementChild;
        if (!first) return;
        setWidth = first.offsetWidth;
        const need = setWidth > 0 ? Math.min(40, Math.max(2, Math.ceil(viewport.clientWidth / setWidth) + 1)) : 2;
        while (track.children.length < need) track.appendChild(buildSet(true));
        while (track.children.length > need) track.lastElementChild.remove();
        copies = need;
        wrap();
        paint();
      }

      function wrap() {
        if (setWidth > 0) x = ((x % setWidth) + setWidth) % setWidth;
      }

      function paint() {
        track.style.transform = `translate3d(${-x}px, 0, 0)`;
      }

      // ---------- motion ----------

      function still() {
        return reduceMotion.matches || !logos.length;
      }

      function frame(t) {
        raf = 0;
        if (destroyed) return;
        const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
        last = t;

        const base = (o.direction === 'right' ? -1 : 1) * o.speed;
        hoverFactor += ((hovering ? 0 : 1) - hoverFactor) * (1 - Math.exp(-dt * 7));
        burst *= Math.exp(-dt * 2.2);
        const target = base * (o.scrollReverse ? scrollDir : 1) * (1 + burst) * hoverFactor;
        v += (target - v) * (1 - Math.exp(-dt * 5));

        x += v * dt;
        wrap();
        paint();
        start();
      }

      function start() {
        if (raf || destroyed || still() || !inView || doc.hidden) return;
        raf = win.requestAnimationFrame(frame);
      }

      function stop() {
        if (raf) win.cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }

      const onScroll = () => {
        const y = win.scrollY;
        const dy = y - lastY;
        lastY = y;
        if (!dy) return;
        if (o.scrollReverse) scrollDir = dy > 0 ? 1 : -1;
        if (o.scrollBoost) {
          const max = Math.max(0, o.boost - 1);
          burst = Math.min(max, burst + Math.abs(dy) * max * 0.006);
        }
      };
      win.addEventListener('scroll', onScroll, { passive: true });

      root.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'touch' && o.hoverPause) hovering = true;
      });
      root.addEventListener('pointerleave', () => {
        hovering = false;
      });
      // Keyboard users tabbing through the links get a still row.
      root.addEventListener('focusin', () => {
        hovering = true;
      });
      root.addEventListener('focusout', () => {
        hovering = false;
      });

      const onVisibility = () => (doc.hidden ? stop() : start());
      doc.addEventListener('visibilitychange', onVisibility);

      // ---------- config ----------

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        o = global.Teora.resolve(cfg, bp);

        logos = (Array.isArray(o.logos) ? o.logos : []).filter((logo) => logo && logo.url);
        const key = JSON.stringify(logos.map((l) => [l.url, l.link, l.title, l.scale]));
        const scales = logos.map((l) => parseFloat(l.scale) / 100 || 1);

        root.dataset.gray = o.grayscale ? 'on' : 'off';
        root.dataset.hoverColor = o.hoverColor ? 'on' : 'off';
        root.style.setProperty('--tlc-h', `${o.logoHeight}px`);
        root.style.setProperty('--tlc-row', `${o.logoHeight * Math.max(1, ...scales)}px`);
        root.style.setProperty('--tlc-gap', `${o.gap}px`);
        root.style.setProperty('--tlc-pad', `${o.padding}px`);
        root.style.setProperty('--tlc-fade', `${o.edgeFade === false ? 0 : o.fade}%`);
        root.style.setProperty('--tlc-gray-op', String(o.grayOpacity));
        root.style.setProperty('--tlc-bg', o.background === 'color' ? o.bgColor : 'transparent');
        root.style.setProperty('--tlc-radius', o.background === 'color' ? `${o.radius}px` : '0');
        if (!o.hoverPause) hovering = false;

        if (key !== dataKey) {
          dataKey = key;
          build();
        } else {
          measure();
        }
        if (still()) stop();
        else start();
      }

      apply();

      let lastWidth = el.clientWidth;
      const ro = new win.ResizeObserver(() => {
        if (!el.isConnected) {
          destroy();
          return;
        }
        if (global.Teora.breakpointOf(el, env) !== bp) {
          apply();
          return;
        }
        if (el.clientWidth !== lastWidth) {
          lastWidth = el.clientWidth;
          measure();
        }
      });
      ro.observe(el);
      const onWinResize = () => {
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
      };
      win.addEventListener('resize', onWinResize);

      let io = null;
      if (win.IntersectionObserver) {
        io = new win.IntersectionObserver((entries) => {
          inView = entries[entries.length - 1].isIntersecting;
          if (inView) start();
          else stop();
        });
        io.observe(el);
      }

      const onMotionPref = () => (still() ? stop() : start());
      if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', onMotionPref);

      function destroy() {
        if (destroyed) return;
        destroyed = true;
        stop();
        ro.disconnect();
        if (io) io.disconnect();
        win.removeEventListener('scroll', onScroll);
        win.removeEventListener('resize', onWinResize);
        doc.removeEventListener('visibilitychange', onVisibility);
        if (reduceMotion.removeEventListener) reduceMotion.removeEventListener('change', onMotionPref);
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
