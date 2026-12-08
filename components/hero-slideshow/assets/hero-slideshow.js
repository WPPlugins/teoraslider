/*
 * Hero Slideshow — a hero with a self-playing photo background.
 *
 * Transitions are a true crossfade: the incoming photo fades in ON TOP of the
 * outgoing one, which stays fully opaque (and keeps drifting) underneath until
 * the fade ends, so the picture never dips in brightness or snaps. Each photo
 * runs its Ken Burns move (Web Animations, linear) over its whole time on
 * screen plus both fades, so the motion never stops or restarts while it is
 * visible. With "Soft blur" the incoming photo also comes into focus.
 *
 * One clock (requestAnimationFrame, only while playing) drives the progress
 * ring in the corner and the change to the next photo; pausing it also pauses
 * the Ken Burns moves. It pauses off screen, in a hidden tab, on hover (if
 * set) and when the visitor presses the ring. The next photo is decoded before
 * its fade starts, so a slow image never fades in half loaded.
 *
 * Registered in Teora as "hero-slideshow".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-hero-slideshow-styles';
  const SOFT = 'cubic-bezier(.45,.05,.35,1)'; // gentle in and out
  const RISE = 'cubic-bezier(.2,.7,.2,1)';
  const STYLES = `
.ths {
  --ths-pad: 64px; --ths-tw: 680px; --ths-title: 72px; --ths-text: 18px; --ths-weight: 400; --ths-fg: #fff;
  --ths-b1: #fff; --ths-b1-fg: #111; --ths-radius: 0px; --ths-ov: #000; --ths-dark: .15; --ths-grad: .55;
  position: relative; width: 100%; height: 100%; overflow: hidden; isolation: isolate; border-radius: var(--ths-radius);
  background: #111; color: var(--ths-fg); font-family: inherit;
}
.ths *, .ths *::before, .ths *::after { box-sizing: border-box; }
.ths [hidden] { display: none !important; }
.ths-slide { position: absolute; inset: 0; overflow: hidden; opacity: 0; will-change: opacity; }
.ths-slide.ths-on { opacity: 1; }
.ths .ths-img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; margin: 0; padding: 0; border: 0;
  object-fit: cover; will-change: transform; user-select: none; -webkit-user-drag: none;
}
.ths-shade { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
.ths-shade::before { content: ""; position: absolute; inset: 0; background: var(--ths-ov); opacity: var(--ths-dark); }
.ths-shade::after { content: ""; position: absolute; inset: 0; opacity: var(--ths-grad); }
.ths[data-gradient="bottom"] .ths-shade::after { background: linear-gradient(to top, var(--ths-ov) 0%, transparent 60%); }
.ths[data-gradient="left"] .ths-shade::after { background: linear-gradient(to right, var(--ths-ov) 0%, transparent 65%); }
.ths[data-gradient="both"] .ths-shade::after {
  background: linear-gradient(to top, var(--ths-ov) 0%, transparent 55%), linear-gradient(to right, color-mix(in srgb, var(--ths-ov) 70%, transparent) 0%, transparent 60%);
}

.ths-content {
  position: absolute; inset: 0; z-index: 10; display: flex; flex-direction: column; justify-content: flex-end;
  padding: var(--ths-pad); padding-bottom: calc(var(--ths-pad) + 56px); pointer-events: none;
}
.ths[data-valign="top"] .ths-content { justify-content: flex-start; }
.ths[data-valign="center"] .ths-content { justify-content: center; padding-bottom: var(--ths-pad); }
.ths[data-align="center"] .ths-content { align-items: center; text-align: center; }
.ths-inner { display: flex; flex-direction: column; align-items: flex-start; gap: calc(var(--ths-text) * 1.1); max-width: var(--ths-tw); pointer-events: auto; }
.ths[data-align="center"] .ths-inner { align-items: center; }
.ths .ths-eyebrow {
  margin: 0; font-size: max(11px, calc(var(--ths-text) * .72)); font-weight: 500; letter-spacing: .14em; text-transform: uppercase; opacity: .85; line-height: 1.3;
}
.ths .ths-title {
  margin: 0; font-size: var(--ths-title); font-weight: var(--ths-weight); line-height: 1.02; letter-spacing: -.025em; color: inherit; text-wrap: balance;
}
.ths .ths-text { margin: 0; max-width: 36em; font-size: var(--ths-text); line-height: 1.55; opacity: .88; text-wrap: pretty; white-space: pre-line; }
.ths-btns { display: flex; flex-wrap: wrap; gap: 12px; margin-top: calc(var(--ths-text) * .4); }
.ths .ths-btn {
  display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 26px; border-radius: 999px;
  font-size: max(12px, calc(var(--ths-text) * .78)); font-weight: 500; letter-spacing: .08em; text-transform: uppercase; line-height: 1;
  text-decoration: none; cursor: pointer; transition: background-color .3s ease, color .3s ease, border-color .3s ease, transform .3s ${RISE};
}
.ths .ths-btn:hover { transform: translateY(-1px); }
.ths .ths-btn:focus-visible { outline: 2px solid var(--ths-fg); outline-offset: 3px; }
.ths .ths-b1 { background: var(--ths-b1); color: var(--ths-b1-fg); border: 1px solid var(--ths-b1); }
.ths .ths-b2 { background: transparent; color: var(--ths-fg); border: 1px solid color-mix(in srgb, var(--ths-fg) 55%, transparent); }
.ths .ths-b2:hover { background: color-mix(in srgb, var(--ths-fg) 12%, transparent); border-color: var(--ths-fg); }
.ths span.ths-btn { cursor: default; }
.ths-intro .ths-inner > * { opacity: 0; transform: translateY(22px); }
.ths-inner > * { transition: opacity 1.1s ease var(--d, 0s), transform 1.3s ${RISE} var(--d, 0s); }

/* Corner indicator */
.ths-corner {
  position: absolute; right: var(--ths-pad); bottom: calc(var(--ths-pad) * .6 + 8px); z-index: 12; display: flex; align-items: center; gap: 14px;
  font-size: 13px; line-height: 1.2; text-shadow: 0 1px 12px rgba(0,0,0,.35);
}
.ths-info { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; min-width: 0; }
.ths-cap { position: relative; display: grid; justify-items: end; max-width: 260px; font-weight: 500; letter-spacing: .01em; }
.ths-cap > span { grid-area: 1 / 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.ths-count { font-variant-numeric: tabular-nums; opacity: .72; font-size: 12px; letter-spacing: .06em; }
.ths button.ths-ring, .ths button.ths-arrow {
  all: unset; box-sizing: border-box; position: relative; display: flex; flex: none; align-items: center; justify-content: center;
  width: 40px; height: 40px; border-radius: 50%; color: inherit; cursor: pointer;
}
.ths button.ths-arrow { border: 1px solid color-mix(in srgb, var(--ths-fg) 45%, transparent); transition: background-color .25s ease, border-color .25s ease; }
.ths button.ths-arrow:hover { background: color-mix(in srgb, var(--ths-fg) 14%, transparent); border-color: var(--ths-fg); }
.ths button.ths-ring:focus-visible, .ths button.ths-arrow:focus-visible { outline: 2px solid var(--ths-fg); outline-offset: 3px; }
.ths-ring svg.ths-track { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
.ths-ring circle { fill: none; stroke: currentColor; stroke-width: 1.5; }
.ths-ring circle.ths-bgc { opacity: .28; }
.ths-ring circle.ths-fgc { stroke-linecap: round; }
.ths-ring .ths-icon { width: 12px; height: 12px; opacity: .9; }
.ths-arrow svg { width: 16px; height: 16px; }

.ths-note {
  position: absolute; inset: 16px; z-index: 20; display: flex; align-items: center; justify-content: center; padding: 20px;
  border: 1px dashed currentColor; border-radius: 12px; font-size: 13px; text-align: center; opacity: .7;
}
.ths-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .ths-inner > * { transition: opacity .4s ease !important; transform: none !important; }
}
`;

  const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}><path d="${d}"/></svg>`;
  const ICON_PAUSE = '<svg class="ths-icon" viewBox="0 0 12 12" aria-hidden="true"><rect x="2.5" y="1.5" width="2.2" height="9" rx=".6" fill="currentColor"/><rect x="7.3" y="1.5" width="2.2" height="9" rx=".6" fill="currentColor"/></svg>';
  const ICON_PLAY = '<svg class="ths-icon" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 1.8v8.4L10 6z" fill="currentColor"/></svg>';
  const ICON_PREV = svg('M15 5l-7 7 7 7');
  const ICON_NEXT = svg('M9 5l7 7-7 7');
  const FOCUS = { center: [50, 50], top: [50, 0], bottom: [50, 100], left: [0, 50], right: [100, 50] };
  const AUTO = ['in', 'right', 'out', 'left'];
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  const R = 18.5; // ring radius in a 40 x 40 box
  const C = 2 * Math.PI * R;

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  global.Teora.register('hero-slideshow', {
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

      const root = make('section', 'ths');
      root.setAttribute('aria-roledescription', 'slideshow');
      const bg = make('div', 'ths-bg');
      bg.setAttribute('aria-hidden', 'true');
      const shade = make('div', 'ths-shade');
      const content = make('div', 'ths-content');
      const inner = make('div', 'ths-inner');
      content.appendChild(inner);

      const corner = make('div', 'ths-corner');
      const prevBtn = make('button', 'ths-arrow');
      prevBtn.type = 'button';
      prevBtn.setAttribute('aria-label', __('Previous photo', 'teoraslider'));
      prevBtn.innerHTML = ICON_PREV;
      const info = make('div', 'ths-info');
      const cap = make('div', 'ths-cap');
      cap.setAttribute('aria-hidden', 'true');
      const count = make('div', 'ths-count');
      count.setAttribute('aria-hidden', 'true');
      info.append(cap, count);
      const ring = make('button', 'ths-ring');
      ring.type = 'button';
      ring.innerHTML = `<svg class="ths-track" viewBox="0 0 40 40" aria-hidden="true"><circle class="ths-bgc" cx="20" cy="20" r="${R}"/><circle class="ths-fgc" cx="20" cy="20" r="${R}" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${C.toFixed(2)}"/></svg><span class="ths-ico"></span>`;
      const ringArc = ring.querySelector('.ths-fgc');
      const ringIcon = ring.querySelector('.ths-ico');
      const nextBtn = make('button', 'ths-arrow');
      nextBtn.type = 'button';
      nextBtn.setAttribute('aria-label', __('Next photo', 'teoraslider'));
      nextBtn.innerHTML = ICON_NEXT;
      corner.append(prevBtn, info, ring, nextBtn);

      const live = make('span', 'ths-sr');
      live.setAttribute('aria-live', 'polite');
      root.append(bg, shade, content, corner, live);
      el.appendChild(root);

      let cfg = config;
      let o = {};
      let bp = null;
      let slides = [];
      let layers = []; // [{ el, img, kb }]
      let dataKey = '';
      let textKey = '';
      let active = -1;
      let elapsed = 0;
      let raf = 0;
      let lastT = 0;
      let userPaused = false;
      let hovering = false;
      let inView = true;
      let waiting = false; // decoding the next photo
      let introDone = false;
      let fades = [];
      let destroyed = false;

      // ---------- build ----------

      function buildSlides() {
        bg.textContent = '';
        layers.forEach((l) => l.kb && l.kb.cancel());
        layers = [];
        slides.forEach((slide, i) => {
          const layer = make('div', 'ths-slide');
          const img = make('img', 'ths-img');
          img.alt = '';
          img.decoding = 'async';
          img.draggable = false;
          if (i === 0) img.setAttribute('fetchpriority', 'high');
          global.Teora.setImage(img, slide, el);
          layer.appendChild(img);
          bg.appendChild(layer);
          layers.push({ el: layer, img, kb: null });
        });
        const note = root.querySelector('.ths-note');
        if (note) note.remove();
        if (!slides.length) root.appendChild(make('div', 'ths-note', 'Add photos to the slideshow.'));
      }

      function link(label, href, className) {
        if (!label) return null;
        const a = make(href ? 'a' : 'span', `ths-btn ${className}`, label);
        if (href) {
          a.href = href;
          if (editing) a.addEventListener('click', (e) => e.preventDefault());
        }
        return a;
      }

      function buildText() {
        inner.textContent = '';
        const parts = [];
        if (o.eyebrow) parts.push(make('p', 'ths-eyebrow', o.eyebrow));
        if (o.headline) parts.push(make('h2', 'ths-title', o.headline));
        if (o.text) parts.push(make('p', 'ths-text', o.text));
        const b1 = link(o.button1, o.link1, 'ths-b1');
        const b2 = link(o.button2, o.link2, 'ths-b2');
        if (b1 || b2) {
          const btns = make('div', 'ths-btns');
          if (b1) btns.appendChild(b1);
          if (b2) btns.appendChild(b2);
          parts.push(btns);
        }
        parts.forEach((p, k) => p.style.setProperty('--d', `${(0.15 + k * 0.12).toFixed(2)}s`));
        inner.append(...parts);
        root.setAttribute('aria-label', o.headline || __('Slideshow', 'teoraslider'));
      }

      // ---------- Ken Burns ----------

      function kenBurns(i) {
        const layer = layers[i];
        if (!layer) return;
        if (layer.kb) layer.kb.cancel();
        layer.kb = null;
        const slide = slides[i];
        const [fx, fy] = FOCUS[slide.focus] || FOCUS.center;
        layer.img.style.objectPosition = `${fx}% ${fy}%`;
        layer.img.style.transformOrigin = `${fx}% ${fy}%`;
        const z = clamp(+o.zoom || 0, 0, 40) / 100;
        let kind = slide.motion || 'auto';
        if (kind === 'auto') kind = AUTO[i % AUTO.length];
        if (reduceMotion.matches || !z || kind === 'none') {
          layer.img.style.transform = '';
          return;
        }
        const s = 1 + z;
        const t = (((s - 1) / (2 * s)) * 100 * 0.85).toFixed(2); // stays inside the frame
        const frames = {
          in: ['scale(1)', `scale(${s})`],
          out: [`scale(${s})`, 'scale(1)'],
          left: [`scale(${s}) translateX(${t}%)`, `scale(${s}) translateX(-${t}%)`],
          right: [`scale(${s}) translateX(-${t}%)`, `scale(${s}) translateX(${t}%)`],
        }[kind] || ['scale(1)', `scale(${s})`];
        if (kind === 'left' || kind === 'right') layer.img.style.transformOrigin = '50% 50%';
        const dur = (interval() + 2 * fadeTime() + 0.5) * 1000;
        layer.kb = layer.img.animate(
          [{ transform: frames[0] }, { transform: frames[1] }],
          { duration: dur, easing: 'linear', fill: 'forwards' }
        );
        if (isPaused()) layer.kb.pause();
      }

      // ---------- slides ----------

      const interval = () => Math.max(1, +o.interval || 6);
      const fadeTime = () => (reduceMotion.matches ? 0.6 : clamp(+o.fade || 2, 0.2, 8));

      function show(i, instant) {
        const n = slides.length;
        if (!n) return;
        i = ((i % n) + n) % n;
        if (i === active && !instant) return;
        const prev = active;
        active = i;
        elapsed = 0;
        const incoming = layers[i];
        const outgoing = prev >= 0 ? layers[prev] : null;

        // Finish any fade still running, so at most two photos are visible.
        fades.forEach((f) => f.finish());
        fades = [];
        layers.forEach((l, k) => {
          if (k !== i && (!outgoing || k !== prev)) {
            l.el.classList.remove('ths-on');
            l.el.style.zIndex = '';
          }
        });

        kenBurns(i);
        incoming.el.style.zIndex = '2';
        if (outgoing && outgoing !== incoming) outgoing.el.style.zIndex = '1';

        if (instant || !outgoing || outgoing === incoming) {
          incoming.el.classList.add('ths-on');
          if (outgoing && outgoing !== incoming) outgoing.el.classList.remove('ths-on');
        } else {
          const ms = fadeTime() * 1000;
          const blur = o.transition === 'blur' && !reduceMotion.matches;
          const keys = blur
            ? [{ opacity: 0, filter: 'blur(14px)' }, { opacity: 1, filter: 'blur(0px)' }]
            : [{ opacity: 0 }, { opacity: 1 }];
          incoming.el.classList.add('ths-on');
          const fade = incoming.el.animate(keys, { duration: ms, easing: SOFT });
          fades.push(fade);
          fade.onfinish = () => {
            fades = fades.filter((f) => f !== fade);
            if (active === i && outgoing) {
              outgoing.el.classList.remove('ths-on');
              outgoing.el.style.zIndex = '';
              if (outgoing.kb) outgoing.kb.cancel();
              outgoing.kb = null;
            }
          };
        }
        updateCorner(prev >= 0 && !instant);
        if (prev >= 0 && !instant) live.textContent = `${i + 1} / ${n}${slides[i].title ? ` · ${slides[i].title}` : ''}`;
        // Warm up the photo after this one.
        const after = layers[(i + 1) % n];
        if (after && after.img.decode) after.img.decode().catch(() => {});
      }

      // Change only once the next photo is ready.
      function advance(by) {
        const n = slides.length;
        if (n < 2 || waiting) return;
        const i = (((active + by) % n) + n) % n;
        const img = layers[i].img;
        if (img.complete && img.naturalWidth) {
          show(i);
          return;
        }
        waiting = true;
        const go = () => {
          waiting = false;
          if (!destroyed) show(i);
        };
        (img.decode ? img.decode() : Promise.reject()).then(go, () => {
          img.addEventListener('load', go, { once: true });
          img.addEventListener('error', go, { once: true });
        });
      }

      // ---------- corner ----------

      function updateCorner(animate) {
        const n = slides.length;
        const slide = slides[active] || {};
        count.textContent = `${active + 1} / ${n}`;
        const text = slide.title || '';
        const old = Array.from(cap.children);
        const span = make('span', null, text);
        cap.appendChild(span);
        if (animate && !reduceMotion.matches) {
          span.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 700, easing: RISE, delay: 150, fill: 'backwards' });
          old.forEach((node) => {
            const a = node.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 450, easing: 'ease', fill: 'forwards' });
            a.onfinish = () => node.remove();
          });
        } else {
          old.forEach((node) => node.remove());
        }
        drawRing();
      }

      function drawRing() {
        const p = slides.length > 1 ? clamp(elapsed / interval(), 0, 1) : 0;
        ringArc.setAttribute('stroke-dashoffset', (C * (1 - p)).toFixed(2));
      }

      function drawPlayState() {
        const playing = !userPaused;
        ringIcon.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
        ring.setAttribute('aria-label', playing ? __('Pause slideshow', 'teoraslider') : __('Play slideshow', 'teoraslider'));
        ring.setAttribute('aria-pressed', String(!playing));
      }

      ring.addEventListener('click', () => {
        userPaused = !userPaused;
        drawPlayState();
        sync();
      });
      prevBtn.addEventListener('click', () => advance(-1));
      nextBtn.addEventListener('click', () => advance(1));

      // ---------- clock ----------

      function isPaused() {
        return userPaused || !inView || doc.hidden || (o.pauseOnHover && hovering) || slides.length < 2;
      }

      function tick(t) {
        raf = 0;
        if (destroyed || isPaused()) return;
        const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0;
        lastT = t;
        if (!waiting) elapsed += dt;
        if (elapsed >= interval()) advance(1);
        drawRing();
        raf = win.requestAnimationFrame(tick);
      }

      // Start or stop the clock and the Ken Burns moves to match isPaused().
      // Fades always run to the end: a photo the visitor asked for must appear.
      function sync() {
        const paused = isPaused();
        layers.forEach((l) => l.kb && (paused ? l.kb.pause() : l.kb.play()));
        if (paused) {
          win.cancelAnimationFrame(raf);
          raf = 0;
        } else if (!raf) {
          lastT = 0;
          raf = win.requestAnimationFrame(tick);
        }
      }

      root.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        hovering = true;
        if (o.pauseOnHover) sync();
      });
      root.addEventListener('pointerleave', () => {
        hovering = false;
        if (o.pauseOnHover) sync();
      });
      root.addEventListener('keydown', (e) => {
        if (e.target.closest && e.target.closest('a, input, textarea')) return;
        if (e.key === 'ArrowRight') advance(1);
        else if (e.key === 'ArrowLeft') advance(-1);
      });
      const onVisibility = () => sync();
      doc.addEventListener('visibilitychange', onVisibility);

      // ---------- intro ----------

      function playIntro() {
        if (introDone) return;
        introDone = true;
        if (!root.classList.contains('ths-intro')) return;
        void root.offsetWidth;
        root.classList.remove('ths-intro');
      }

      // ---------- config ----------

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        o = global.Teora.resolve(cfg, bp);

        slides = (Array.isArray(o.slides) ? o.slides : []).filter((s) => s && s.url);
        const key = JSON.stringify(slides.map((s) => s.url));
        if (key !== dataKey) {
          dataKey = key;
          buildSlides();
          active = -1;
        }
        const tkey = JSON.stringify([o.eyebrow, o.headline, o.text, o.button1, o.link1, o.button2, o.link2]);
        if (tkey !== textKey) {
          textKey = tkey;
          buildText();
        }

        el.style.height = `${Math.max(200, +o.height || 760)}px`;
        root.dataset.align = o.align === 'center' ? 'center' : 'left';
        root.dataset.valign = ['top', 'center'].includes(o.valign) ? o.valign : 'bottom';
        root.dataset.gradient = ['bottom', 'left', 'both'].includes(o.gradient) ? o.gradient : 'none';
        const color = (v, d) => (HEX.test(v || '') ? v : d);
        const vars = {
          '--ths-pad': `${+o.padding || 0}px`,
          '--ths-tw': `${+o.textWidth || 680}px`,
          '--ths-title': `${+o.titleSize || 72}px`,
          '--ths-text': `${+o.textSize || 18}px`,
          '--ths-weight': String(o.weight || 400),
          '--ths-radius': `${+o.radius || 0}px`,
          '--ths-fg': color(o.textColor, '#fff'),
          '--ths-b1': color(o.button1Bg, '#fff'),
          '--ths-b1-fg': color(o.button1Fg, '#111'),
          '--ths-ov': color(o.overlayColor, '#000'),
          '--ths-dark': String(clamp(+o.overlay || 0, 0, 100) / 100),
          '--ths-grad': String(clamp(+o.gradientStrength || 0, 0, 100) / 100),
        };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));

        const many = slides.length > 1;
        cap.hidden = !o.showCaption;
        count.hidden = !o.showCounter;
        info.hidden = !o.showCaption && !o.showCounter;
        ring.hidden = !o.showRing || !many;
        prevBtn.hidden = nextBtn.hidden = !o.showArrows || !many;
        corner.hidden = !slides.length || (info.hidden && ring.hidden && prevBtn.hidden);

        if (!introDone && o.intro && !reduceMotion.matches && !editing) root.classList.add('ths-intro');
        else root.classList.remove('ths-intro');

        if (slides.length) {
          if (active < 0) show(clamp(0, 0, slides.length - 1), true);
          else {
            active = Math.min(active, slides.length - 1);
            kenBurns(active); // new strength or timing
            updateCorner(false);
          }
        }
        drawPlayState();
        sync();
      }

      apply();

      let io = null;
      if (win.IntersectionObserver) {
        io = new win.IntersectionObserver((entries) => {
          inView = entries[entries.length - 1].isIntersecting;
          if (inView) playIntro();
          sync();
        }, { threshold: 0.15 });
        io.observe(el);
      } else {
        playIntro();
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
        layers.forEach((l) => l.kb && l.kb.cancel());
        fades.forEach((f) => f.cancel());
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
