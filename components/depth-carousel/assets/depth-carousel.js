/*
 * Depth Carousel — a continuous 3D strip of cards with momentum.
 *
 * The whole state is one number, `pos`: the (fractional) index of the card in
 * the centre. Every frame each card gets its signed distance d from `pos`
 * (wrapped with Loop) and from it a transform: it turns toward the centre
 * (rotation saturates after one step), shrinks by Side scale per step and
 * moves back by Depth per step. Card centres are spaced by integrating the
 * on-screen width of the cards between them, so the gaps stay even however
 * small and far the side cards get; the X offset is then divided by the
 * perspective factor so the projected centre lands where it should.
 *
 * Motion: dragging maps pixels to `pos` directly; on release the strip glides
 * with an exponential decay (Momentum) and, with Snap, a critically damped
 * spring takes it to the nearest card. Clicks, arrows, keys and autoplay use
 * the same spring. A frame loop runs only while something moves.
 *
 * Both edges are covered by strips with backdrop-filter blur, masked so the
 * blur fades in toward the edge.
 *
 * Registered in Teora as "depth-carousel".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-depth-carousel-styles';
  const STYLES = `
.tdc {
  --tdc-radius: 18px; --tdc-blur: 12px; --tdc-bw: 20%; --tdc-title: 26px; --tdc-fg: #fff;
  position: relative; width: 100%; height: 100%; overflow: hidden; touch-action: pan-y; outline: none;
  font-family: inherit; user-select: none; -webkit-user-select: none; cursor: grab;
}
.tdc.tdc-dragging { cursor: grabbing; }
.tdc *, .tdc *::before, .tdc *::after { box-sizing: border-box; }
.tdc [hidden] { display: none !important; }
.tdc:focus-visible { box-shadow: inset 0 0 0 2px currentColor; }
.tdc-stage { position: absolute; inset: 0; perspective: 1200px; perspective-origin: 50% 50%; }
.tdc-card {
  position: absolute; left: 50%; top: 50%; margin: 0; will-change: transform; backface-visibility: hidden;
  border-radius: var(--tdc-radius); -webkit-tap-highlight-color: transparent;
}
/* Sized to the free space under the cards (--tdc-gap, set on measure) so it fades out before the clipped edge. */
.tdc[data-shadow="on"] .tdc-card {
  box-shadow: 0 calc(var(--tdc-gap, 40px) * .3) calc(var(--tdc-gap, 40px) * .7) calc(var(--tdc-gap, 40px) * -.3) rgba(0,0,0,.42),
    0 calc(var(--tdc-gap, 40px) * .1) calc(var(--tdc-gap, 40px) * .25) calc(var(--tdc-gap, 40px) * -.1) rgba(0,0,0,.18);
}
.tdc a.tdc-frame, .tdc div.tdc-frame {
  position: absolute; inset: 0; display: block; overflow: hidden; border-radius: inherit; background: rgba(127,127,127,.15);
  color: inherit; outline: none; cursor: inherit; -webkit-user-drag: none;
}
.tdc-frame:focus-visible { box-shadow: 0 0 0 3px #fff, 0 0 0 5px #111; }
.tdc .tdc-img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; margin: 0; padding: 0; border: 0;
  object-fit: cover; pointer-events: none; -webkit-user-drag: none;
}
.tdc-dim { position: absolute; inset: 0; background: #000; opacity: 0; pointer-events: none; }
.tdc-cap {
  position: absolute; left: 0; right: 0; bottom: 0; padding: 22% 8% 8%; color: var(--tdc-fg); pointer-events: none;
  background: linear-gradient(to top, rgba(0,0,0,.6), rgba(0,0,0,0)); opacity: 0;
}
.tdc .tdc-title { display: block; margin: 0; font-size: var(--tdc-title); font-weight: 600; line-height: 1.1; letter-spacing: -.01em; }
.tdc .tdc-sub { display: block; margin: .4em 0 0; font-size: max(12px, calc(var(--tdc-title) * .52)); line-height: 1.3; opacity: .82; }
.tdc-edge {
  position: absolute; top: 0; bottom: 0; z-index: 50; width: var(--tdc-bw); pointer-events: none;
  -webkit-backdrop-filter: blur(var(--tdc-blur)); backdrop-filter: blur(var(--tdc-blur));
}
.tdc-edge.tdc-l { left: 0; -webkit-mask-image: linear-gradient(to right, #000 20%, transparent); mask-image: linear-gradient(to right, #000 20%, transparent); }
.tdc-edge.tdc-r { right: 0; -webkit-mask-image: linear-gradient(to left, #000 20%, transparent); mask-image: linear-gradient(to left, #000 20%, transparent); }
.tdc button.tdc-btn {
  all: unset; box-sizing: border-box; position: absolute; top: 50%; z-index: 60; display: flex; align-items: center; justify-content: center;
  width: 48px; height: 48px; margin-top: -24px; border-radius: 50%; background: rgba(255,255,255,.88); color: #111; cursor: pointer;
  box-shadow: 0 6px 20px -8px rgba(0,0,0,.4); transition: background-color .2s ease, scale .15s ease-out, opacity .2s ease;
}
.tdc button.tdc-btn:hover { background: #fff; }
.tdc button.tdc-btn:active { scale: .93; }
.tdc button.tdc-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.tdc button.tdc-btn:disabled { opacity: .35; cursor: default; }
.tdc button.tdc-btn svg { width: 20px; height: 20px; }
.tdc-prev { left: 16px; }
.tdc-next { right: 16px; }
.tdc-note {
  position: absolute; inset: 16px; display: flex; align-items: center; justify-content: center; padding: 20px;
  border: 1px dashed currentColor; border-radius: var(--tdc-radius); font-size: 13px; text-align: center; opacity: .7;
}
.tdc-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON_PREV = svg('M15 5l-7 7 7 7');
  const ICON_NEXT = svg('M9 5l7 7-7 7');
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
    const [a, b] = String(value || '3:4').split(':').map(Number);
    return a > 0 && b > 0 ? a / b : 0.75;
  }

  global.Teora.register('depth-carousel', {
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

      const root = make('div', 'tdc');
      root.tabIndex = 0;
      root.setAttribute('role', 'region');
      root.setAttribute('aria-roledescription', 'carousel');
      const stage = make('div', 'tdc-stage');
      const edgeL = make('div', 'tdc-edge tdc-l');
      const edgeR = make('div', 'tdc-edge tdc-r');
      const prev = make('button', 'tdc-btn tdc-prev');
      prev.type = 'button';
      prev.setAttribute('aria-label', __('Previous', 'teoraslider'));
      prev.innerHTML = ICON_PREV;
      const next = make('button', 'tdc-btn tdc-next');
      next.type = 'button';
      next.setAttribute('aria-label', __('Next', 'teoraslider'));
      next.innerHTML = ICON_NEXT;
      const live = make('span', 'tdc-sr');
      live.setAttribute('aria-live', 'polite');
      root.append(stage, edgeL, edgeR, prev, next, live);
      el.appendChild(root);

      let cfg = config;
      let o = {};
      let bp = null;
      let slides = [];
      let cards = []; // [{ el, frame, img, dim, cap }]
      let dataKey = '';
      let startKey = null;
      let size = { w: 200, h: 260, W: 800 };
      let geo = null; // cached spacing table
      let pos = 0;
      let anim = null; // { type: 'decay'|'spring', ... }
      let raf = 0;
      let lastT = 0;
      let drag = null;
      let dragged = false;
      let wheelTimer = 0;
      let announced = -1;
      let hovering = false;
      let inView = true;
      let timer = 0;
      let timerKey = '';
      let destroyed = false;

      // ---------- build ----------

      function build() {
        stage.textContent = '';
        cards = [];
        if (!slides.length) {
          stage.appendChild(make('div', 'tdc-note', 'Add images to the carousel.'));
          return;
        }
        slides.forEach((slide, i) => {
          const card = make('div', 'tdc-card');
          card.setAttribute('role', 'group');
          card.setAttribute('aria-roledescription', 'slide');
          card.setAttribute('aria-label', `${i + 1} / ${slides.length}${slide.title ? ` · ${slide.title}` : ''}`);
          const isLink = !!slide.link && !editing;
          const frame = make(isLink ? 'a' : 'div', 'tdc-frame');
          if (isLink) frame.href = slide.link;
          frame.draggable = false;
          const img = make('img', 'tdc-img');
          global.Teora.setImage(img, slide, el);
          img.alt = slide.title || '';
          img.decoding = 'async';
          img.draggable = false;
          const dim = make('div', 'tdc-dim');
          const cap = make('div', 'tdc-cap');
          cap.setAttribute('aria-hidden', 'true');
          if (slide.title) cap.appendChild(make('strong', 'tdc-title', slide.title));
          if (slide.subtitle) cap.appendChild(make('span', 'tdc-sub', slide.subtitle));
          frame.append(img, dim, cap);
          card.appendChild(frame);
          frame.addEventListener('click', (e) => {
            if (dragged) {
              e.preventDefault();
              return;
            }
            const d = offset(i);
            if (Math.abs(d) > 0.5) {
              e.preventDefault();
              goTo(Math.round(pos) + Math.round(d));
            }
          });
          stage.appendChild(card);
          cards.push({ el: card, frame, img, dim, cap, isLink });
        });
      }

      function applyContent() {
        cards.forEach((card, i) => {
          card.img.style.objectPosition = FOCUS[slides[i].focus] || FOCUS.center;
          card.cap.hidden = !o.captions || !(slides[i].title || slides[i].subtitle);
        });
      }

      // ---------- geometry ----------

      const n = () => slides.length;
      const wrap = (v) => {
        const m = n();
        return ((v % m) + m) % m;
      };

      // Signed distance of card i from the centre (shortest way round with Loop).
      function offset(i) {
        let d = i - pos;
        const m = n();
        if (o.loop && m > 1) {
          d = ((d % m) + m) % m;
          if (d > m / 2) d -= m;
        }
        return d;
      }

      const P = () => Math.max(100, +o.perspective || 1200);
      const S = () => clamp(+o.sideScale || 84, 30, 100) / 100;
      const Z = () => Math.max(0, +o.depth || 0);
      const R = () => clamp(+o.rotation || 0, 0, 89);

      function shapeAt(a) {
        // a >= 0: scale, depth and turn of a card a steps from the centre.
        const s = Math.pow(S(), a);
        const z = Z() * a;
        const r = R() * Math.min(a, 1);
        const persp = P() / (P() + z);
        return { s, z, r, persp, w: size.w * s * persp * Math.cos((r * Math.PI) / 180) };
      }

      // Screen X of a card's centre `a` steps away: integral of (on-screen width + gap).
      function buildGeo() {
        const STEP = 0.05;
        const max = Math.max(4, n() / 2 + 1);
        const xs = [0];
        let x = 0;
        for (let k = 1; k * STEP <= max + 1e-9; k++) {
          const a = (k - 0.5) * STEP;
          x += (shapeAt(a).w + (+o.gap || 0)) * STEP;
          xs.push(x);
        }
        geo = { STEP, xs, max };
      }

      function screenX(a) {
        const { STEP, xs } = geo;
        const f = a / STEP;
        const k = Math.min(xs.length - 2, Math.floor(f));
        return xs[k] + (xs[k + 1] - xs[k]) * (f - k);
      }

      function measure() {
        const W = root.clientWidth || el.clientWidth || 800;
        const H = root.clientHeight || 400;
        const ratio = ratioOf(o.ratio);
        let h = H * 0.86;
        let w = h * ratio;
        if (w > W * 0.8) {
          w = W * 0.8;
          h = w / ratio;
        }
        size = { w: Math.round(w), h: Math.round(h), W };
        root.style.setProperty('--tdc-gap', `${Math.round(Math.min(64, (H - size.h) / 2))}px`);
        cards.forEach((card) => {
          const s = card.el.style;
          s.width = `${size.w}px`;
          s.height = `${size.h}px`;
          s.marginLeft = `${-size.w / 2}px`;
          s.marginTop = `${-size.h / 2}px`;
        });
        stage.style.perspective = `${P()}px`;
        buildGeo();
        render();
      }

      function render() {
        if (!geo) return;
        const m = n();
        const half = size.W / 2;
        const dimMax = clamp(+o.dim || 0, 0, 95) / 100;
        cards.forEach((card, i) => {
          const d = offset(i);
          const a = Math.min(Math.abs(d), geo.max);
          const sh = shapeAt(a);
          const X = screenX(a) * Math.sign(d);
          // Off screen (or on the loop seam): hide.
          const edge = Math.abs(X) - sh.w / 2;
          const seam = o.loop && m > 1 ? clamp(m / 2 - Math.abs(d), 0, 1) : 1;
          const visible = edge < half + 40 && seam > 0;
          const s = card.el.style;
          const centre = Math.abs(d) < 0.5;
          card.el.setAttribute('aria-hidden', String(!centre));
          card.frame.tabIndex = centre && card.isLink ? 0 : -1;
          s.visibility = visible ? '' : 'hidden';
          if (!visible) return;
          const x = (X * (P() + sh.z)) / P();
          s.transform = `translate3d(${x.toFixed(2)}px,0,${(-sh.z).toFixed(2)}px) rotateY(${(-Math.sign(d) * sh.r).toFixed(2)}deg) scale(${sh.s.toFixed(4)})`;
          s.zIndex = String(100 - Math.round(Math.abs(d) * 10));
          s.opacity = seam < 1 ? seam.toFixed(3) : '';
          card.dim.style.opacity = (Math.min(Math.abs(d), 2) / 2 * dimMax).toFixed(3);
          card.cap.style.opacity = clamp(1 - Math.abs(d) * 2.2, 0, 1).toFixed(3);
        });
        const cur = m ? wrap(Math.round(pos)) : 0;
        if (cur !== announced) {
          if (announced !== -1) live.textContent = `${cur + 1} / ${m}${slides[cur] && slides[cur].title ? ` · ${slides[cur].title}` : ''}`;
          announced = cur;
        }
        prev.disabled = !o.loop && pos <= 0.001;
        next.disabled = !o.loop && pos >= m - 1.001;
      }

      // ---------- motion ----------

      const lo = () => (o.loop ? -Infinity : 0);
      const hi = () => (o.loop ? Infinity : n() - 1);
      const omega = () => 6.6 / Math.max(0.2, +o.settle || 0.8); // ~99% of the way after `settle`

      function tick(t) {
        raf = 0;
        if (destroyed || !anim) return;
        const dt = Math.min(0.05, Math.max(0, (t - (lastT || t)) / 1000));
        lastT = t;
        if (anim.type === 'decay') {
          // Exponential glide toward pos0 + v * tau.
          anim.t += dt;
          pos = anim.from + anim.dist * (1 - Math.exp(-anim.t / anim.tau));
          const v = (anim.dist / anim.tau) * Math.exp(-anim.t / anim.tau);
          const end = Math.abs(v) < 0.02;
          if (pos < lo() || pos > hi()) {
            // Out of the strip: spring back to the end, keeping the speed.
            pos = clamp(pos, lo() - 0.3, hi() + 0.3);
            anim = { type: 'spring', to: clamp(Math.round(pos), lo(), hi()), v };
          } else if (end) {
            anim = o.snap ? { type: 'spring', to: Math.round(pos), v } : null;
          }
        } else {
          // Critically damped spring, integrated in small steps.
          const w = omega();
          let left = dt;
          while (left > 0) {
            const h = Math.min(left, 1 / 240);
            const acc = -w * w * (pos - anim.to) - 2 * w * anim.v;
            anim.v += acc * h;
            pos += anim.v * h;
            left -= h;
          }
          if (Math.abs(pos - anim.to) < 0.0005 && Math.abs(anim.v) < 0.01) {
            pos = anim.to;
            anim = null;
          }
        }
        normalise();
        render();
        if (anim) raf = win.requestAnimationFrame(tick);
      }

      // Keep pos small with Loop (the view is periodic).
      function normalise() {
        if (!o.loop || !n()) return;
        const m = n();
        const k = Math.floor(pos / m) * m;
        if (k) {
          pos -= k;
          if (anim && anim.type === 'spring') anim.to -= k;
          if (anim && anim.type === 'decay') anim.from -= k;
        }
      }

      function start(a) {
        anim = a;
        if (reduceMotion.matches && anim) {
          pos = anim.type === 'spring' ? anim.to : anim.from + anim.dist;
          if (o.snap) pos = Math.round(pos);
          pos = clamp(pos, lo(), hi());
          anim = null;
          normalise();
          render();
          return;
        }
        if (!raf && anim) {
          lastT = 0;
          raf = win.requestAnimationFrame(tick);
        }
      }

      function goTo(i) {
        if (!n()) return;
        const target = o.loop ? i : clamp(i, 0, n() - 1);
        start({ type: 'spring', to: target, v: anim && anim.v ? anim.v : 0 });
        restartTimer(true);
      }

      // Release with velocity v (cards per second).
      function release(v) {
        const tau = reduceMotion.matches ? 0 : Math.max(0, +o.momentum || 0);
        if (tau > 0.02 && Math.abs(v) > 0.05) {
          let dist = v * tau;
          if (o.snap) dist = Math.round(pos + dist) - pos; // glide straight onto a card
          start({ type: 'decay', from: pos, dist, tau, t: 0 });
        } else if (o.snap || pos < lo() || pos > hi()) {
          start({ type: 'spring', to: clamp(Math.round(pos), lo(), hi()), v });
        } else {
          anim = null;
        }
      }

      prev.addEventListener('click', () => goTo(Math.round(anim && anim.type === 'spring' ? anim.to : pos) - 1));
      next.addEventListener('click', () => goTo(Math.round(anim && anim.type === 'spring' ? anim.to : pos) + 1));
      [prev, next].forEach((b) => b.addEventListener('pointerdown', (e) => e.stopPropagation()));

      root.addEventListener('keydown', (e) => {
        const map = { ArrowRight: 1, ArrowLeft: -1 };
        if (!(e.key in map)) return;
        e.preventDefault();
        const from = anim && anim.type === 'spring' ? anim.to : Math.round(pos);
        goTo(from + map[e.key]);
      });

      // ---------- drag ----------

      const unit = () => Math.max(40, size.w + (+o.gap || 0)); // pixels per card at the centre

      function onDown(e) {
        if (e.button !== 0 || n() < 2) return;
        drag = { x: e.clientX, y: e.clientY, pos, touch: e.pointerType !== 'mouse', on: false, samples: [[e.timeStamp, e.clientX]] };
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
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
          if (drag.touch && Math.abs(dy) > Math.abs(dx)) {
            onCancel();
            return;
          }
          drag.on = true;
          dragged = true;
          anim = null;
          drag.pos = pos;
          drag.x = e.clientX;
          root.classList.add('tdc-dragging');
          return;
        }
        let p = drag.pos - (e.clientX - drag.x) / unit();
        // Rubber band past the ends without Loop.
        if (p < lo()) p = lo() - (lo() - p) * 0.3;
        if (p > hi()) p = hi() + (p - hi()) * 0.3;
        pos = p;
        drag.samples.push([e.timeStamp, e.clientX]);
        if (drag.samples.length > 6) drag.samples.shift();
        normalise();
        if (o.loop) drag.pos = pos + (e.clientX - drag.x) / unit();
        render();
      }

      function onCancel() {
        win.removeEventListener('pointermove', onMove);
        win.removeEventListener('pointerup', onUp);
        win.removeEventListener('pointercancel', onCancel);
        drag = null;
        root.classList.remove('tdc-dragging');
      }

      function onUp(e) {
        const d = drag;
        onCancel();
        if (!d || !d.on) return;
        const s = d.samples.filter((p) => e.timeStamp - p[0] < 120);
        let v = 0;
        if (s.length > 1) {
          const [t0, x0] = s[0];
          const dt = (e.timeStamp - t0) / 1000;
          if (dt > 0) v = -((e.clientX - x0) / unit()) / dt;
        }
        release(clamp(v, -12, 12));
        restartTimer(true);
        // The click that ends a drag must not open or select a card.
        win.setTimeout(() => {
          dragged = false;
        }, 0);
      }

      root.addEventListener('pointerdown', onDown);
      root.addEventListener('dragstart', (e) => e.preventDefault());

      // ---------- wheel ----------

      root.addEventListener('wheel', (e) => {
        const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
        const delta = horizontal ? e.deltaX : (o.wheel ? e.deltaY : 0);
        if (!delta || n() < 2) return;
        const by = delta * (e.deltaMode === 1 ? 16 : 1) / unit();
        // At the ends without Loop the page scrolls again.
        if (!horizontal && !o.loop && ((by < 0 && pos <= 0) || (by > 0 && pos >= n() - 1))) return;
        e.preventDefault();
        anim = null;
        pos = clamp(pos + by, lo(), hi());
        normalise();
        render();
        win.clearTimeout(wheelTimer);
        wheelTimer = win.setTimeout(() => {
          if (o.snap) start({ type: 'spring', to: Math.round(pos), v: 0 });
        }, 140);
        restartTimer(true);
      }, { passive: false });

      // ---------- autoplay ----------

      function paused() {
        return !o.autoplay || reduceMotion.matches || hovering || drag || !inView || doc.hidden
          || root.contains(doc.activeElement) || n() < 2;
      }

      function restartTimer(force) {
        const key = `${o.autoplay}|${o.interval}`;
        if (key === timerKey && !force) return;
        timerKey = key;
        win.clearInterval(timer);
        if (o.autoplay) {
          timer = win.setInterval(() => {
            if (paused()) return;
            const cur = Math.round(pos);
            goTo(!o.loop && cur >= n() - 1 ? 0 : cur + 1);
          }, Math.max(1, +o.interval || 3.5) * 1000);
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

        slides = (Array.isArray(o.slides) ? o.slides : []).filter((s) => s && s.url);
        const key = JSON.stringify(slides.map((s) => [s.url, s.link, s.title, s.subtitle]));
        if (key !== dataKey) {
          dataKey = key;
          build();
        }
        const first = clamp(Math.round(+o.start || 1), 1, Math.max(1, n())) - 1;
        if (first !== startKey) {
          startKey = first;
          pos = first;
          anim = null;
        }
        if (!o.loop) pos = clamp(pos, 0, Math.max(0, n() - 1));

        el.style.height = `${Math.max(200, +o.height || 560)}px`;
        root.dataset.shadow = o.shadow ? 'on' : 'off';
        const blur = clamp(+o.blur || 0, 0, 60);
        const vars = {
          '--tdc-radius': `${+o.radius || 0}px`,
          '--tdc-blur': `${blur}px`,
          '--tdc-bw': `${clamp(+o.blurWidth || 0, 0, 50)}%`,
          '--tdc-title': `${+o.titleSize || 26}px`,
          '--tdc-fg': HEX.test(o.textColor || '') ? o.textColor : '#fff',
        };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
        edgeL.hidden = edgeR.hidden = !blur || !(+o.blurWidth > 0);
        prev.hidden = next.hidden = !o.arrows || n() < 2;

        applyContent();
        measure();
        restartTimer(false);
      }

      apply();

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
        else measure();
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
        });
        io.observe(el);
      }

      function destroy() {
        if (destroyed) return;
        destroyed = true;
        win.cancelAnimationFrame(raf);
        win.clearInterval(timer);
        win.clearTimeout(wheelTimer);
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
