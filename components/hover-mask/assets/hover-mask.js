/*
 * HoverMask — vanilla port of the Framer "Hover Mask" code component.
 * Reveals a foreground image/video through a soft circular mask that follows
 * the pointer, or sweeps left-right on its own on narrow screens.
 *
 *   const hm = new HoverMask(element, { fgImage: 'front.jpg', bgImage: 'back.jpg' });
 *   hm.set({ mask: 800, edgeBlur: 150 });
 *
 * Registered in Teora as "hover-mask".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  // Same defaults as the Framer property controls.
  const DEFAULTS = {
    bgType: 'image',              // 'image' | 'video'
    bgImage: '',
    bgVideo: '',
    fgType: 'image',
    fgImage: '',
    fgVideo: '',
    mask: 250,                    // mask diameter in px (40–1000)
    edgeBlur: 80,                 // soft edge width in px (0–300)
    delay: 0.5,                   // follow smoothing in seconds (0–2)
    rotation: 0,                  // seconds per full turn of both layers (0 = off)
    dimBg: 0,                     // 0..1, fades the background into the fill color
    fill: '#FFFFFF',              // color behind both layers
    fullVisibility: '.teora-full', // CSS selector (or data-name) of elements that show the whole foreground on hover
    mobileLoop: true,
    mobileLoopSpeed: 60,          // seconds per left-right sweep (20–120)
    viewport: 'window',           // width used for the mobile check: 'window' | 'self'
    focalX: 50,                   // object-position of both layers, in % (0–100)
    focalY: 50,
  };

  const MOBILE_WIDTH = 1025;
  const STYLE_ID = 'teora-hover-mask-styles';
  const STYLES = `
@keyframes hm-rotate360 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.hm { position: relative; width: 100%; height: 100%; overflow: hidden; touch-action: pan-y; }
.hm-layer { position: absolute; inset: 0; }
.hm-fg {
  pointer-events: none;
  transition: opacity 150ms ease;
  will-change: -webkit-mask-image, mask-image, opacity;
  -webkit-mask-repeat: no-repeat; -webkit-mask-size: 100% 100%; -webkit-mask-position: 0 0;
          mask-repeat: no-repeat;         mask-size: 100% 100%;         mask-position: 0 0;
}
.hm .hm-layer .hm-media { width: 100%; height: 100%; max-width: none; margin: 0; object-fit: cover; display: block; }
`;

  // Styles go into the element's own document (the block editor may be an iframe).
  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const now = () => (global.performance && performance.now ? performance.now() : Date.now());

  function maskGradient(x, y, radius, blur) {
    const r = Math.max(1, radius);
    const a = clamp(blur, 0, r);
    return `radial-gradient(circle ${r}px at ${x}px ${y}px, rgba(0,0,0,1) 0px, rgba(0,0,0,1) ${Math.max(0, r - a)}px, rgba(0,0,0,0) ${r}px)`;
  }

  // ".class", "#id" or "[attr]" are used as-is; a plain word matches data-name like in Framer.
  function fullSelector(name) {
    return /^[.#[]/.test(name) ? name : `[data-name="${CSS.escape(name)}"]`;
  }

  class HoverMask {
    // area: element that receives the pointer (defaults to root), e.g. a wrapper with text on top.
    constructor(root, options = {}, area = null) {
      this.doc = root.ownerDocument;
      this.win = this.doc.defaultView || global;
      injectStyles(this.doc);
      this.root = root;
      this.area = area || root;
      this.opts = { ...DEFAULTS };
      this.cur = { x: 0, y: 0 };
      this.target = { x: 0, y: 0 };
      this.lastTime = null;
      this.looping = false;
      this.full = false;
      this.inView = true;
      this.destroyed = false;
      this.onDestroy = null;

      root.classList.add('hm');
      root.setAttribute('role', 'img');
      root.setAttribute('aria-label', __('Hover mask', 'teoraslider'));
      this.bg = this.doc.createElement('div');
      this.fg = this.doc.createElement('div');
      this.bg.className = 'hm-layer hm-bg';
      this.fg.className = 'hm-layer hm-fg';
      root.append(this.bg, this.fg);

      Object.assign(this.opts, options);
      this._render();
      this._bind();
      this._updateLooping();
      this._rest(true);
      this._frame = this._frame.bind(this);
      this._raf = this.win.requestAnimationFrame(this._frame);
    }

    static get defaults() {
      return { ...DEFAULTS };
    }

    set(options) {
      const prev = { ...this.opts };
      Object.assign(this.opts, options);
      this._render(prev);
      this._updateLooping();
      this._bindFullVisibility();
      this._apply();
      return this;
    }

    destroy() {
      if (this.destroyed) return;
      this.destroyed = true;
      this.win.cancelAnimationFrame(this._raf);
      this._ro.disconnect();
      this._io.disconnect();
      this._mo.disconnect();
      this._fullEls.forEach((el) => this._toggleFullListeners(el, false));
      this.win.removeEventListener('resize', this._onResize);
      this.area.removeEventListener('pointerleave', this._onLeave);
      this.area.removeEventListener('pointermove', this._onMove);
      if (this.onDestroy) this.onDestroy();
    }

    get radius() {
      return Math.max(1, this.opts.mask / 2);
    }

    // ---------- rendering ----------

    _render(prev = {}) {
      const o = this.opts;
      this.root.style.background = o.fill;
      this.bg.style.opacity = clamp(1 - o.dimBg, 0, 1);
      this._setMedia(this.bg, o.bgType, o.bgType === 'video' ? o.bgVideo : o.bgImage, __('Background media', 'teoraslider'));
      this._setMedia(this.fg, o.fgType, o.fgType === 'video' ? o.fgVideo : o.fgImage, __('Foreground media', 'teoraslider'));
      if (prev.rotation !== o.rotation) {
        this.root.querySelectorAll('.hm-media').forEach((el) => this._spin(el));
      }
      if (prev.focalX !== o.focalX || prev.focalY !== o.focalY) {
        this.root.querySelectorAll('.hm-media').forEach((el) => this._focus(el));
      }
    }

    _setMedia(layer, type, src, label) {
      const sig = `${type}|${src}`;
      if (layer._sig === sig) return;
      layer._sig = sig;
      layer.textContent = '';
      let el;
      if (type === 'video') {
        el = this.doc.createElement('video');
        Object.assign(el, { muted: true, loop: true, playsInline: true, autoplay: true, preload: 'metadata' });
        if (src) el.src = src;
        if (this.inView) el.play().catch(() => {});
      } else {
        el = this.doc.createElement('img');
        el.alt = '';
        if (src) el.src = src;
      }
      el.className = 'hm-media';
      el.setAttribute('aria-label', label);
      this._spin(el);
      this._focus(el);
      layer.appendChild(el);
    }

    _focus(el) {
      el.style.objectPosition = `${clamp(+this.opts.focalX || 0, 0, 100)}% ${clamp(+this.opts.focalY || 0, 0, 100)}%`;
    }

    _spin(el) {
      const s = this.opts.rotation;
      el.style.animation = s > 0 ? `hm-rotate360 ${s}s linear infinite` : '';
    }

    _apply() {
      if (this.full) {
        this.fg.style.webkitMaskImage = 'none';
        this.fg.style.maskImage = 'none';
        return;
      }
      const mask = maskGradient(this.cur.x, this.cur.y, this.radius, this.opts.edgeBlur);
      this.fg.style.webkitMaskImage = mask;
      this.fg.style.maskImage = mask;
    }

    // ---------- behaviour ----------

    _isMobile() {
      const w = this.opts.viewport === 'self' ? this.root.clientWidth : this.win.innerWidth;
      return w < MOBILE_WIDTH;
    }

    _updateLooping() {
      const looping = this.opts.mobileLoop && this._isMobile();
      if (looping === this.looping) return;
      this.looping = looping;
      if (looping) {
        // Loop starts from the left edge, vertically centred.
        const h = this.root.clientHeight;
        this.cur = { x: 0, y: h * 0.5 };
        this.target = { ...this.cur };
        this._apply();
      } else {
        this._rest(false);
      }
    }

    // Resting spot while nobody hovers.
    _rest(jump) {
      const h = this.root.clientHeight;
      this.target = { x: this.radius - 200, y: h * 0.5 - 200 };
      if (jump) {
        this.cur = { ...this.target };
        this._apply();
      }
    }

    _frame() {
      // Removed from the page (editor re-render, block deleted): clean up.
      if (!this.root.isConnected) {
        this.destroy();
        return;
      }
      this._raf = this.win.requestAnimationFrame(this._frame);
      const w = this.root.clientWidth, h = this.root.clientHeight;
      const t = now();

      if (this.looping) {
        const n = clamp(this.opts.mobileLoopSpeed, 20, 120);
        const p = ((t / 1000) % n) / n;
        this.target = {
          x: clamp((0.5 - 0.5 * Math.cos(2 * Math.PI * p)) * w, 0, w),
          y: clamp(h * 0.5, 0, h),
        };
      }

      const last = this.lastTime ?? t;
      this.lastTime = t;
      const dt = Math.max(0, Math.min(0.25, (t - last) / 1000));
      const delay = Math.max(0, this.opts.delay);
      const k = delay <= 0 ? 1 : 1 - Math.exp(-dt / delay);
      const ease = 1 - (1 - k) ** 2;
      this.cur = {
        x: this.cur.x + (this.target.x - this.cur.x) * ease,
        y: this.cur.y + (this.target.y - this.cur.y) * ease,
      };
      this._apply();
    }

    _bind() {
      // Pointer position in the element's own pixels, also when it is shown scaled (admin preview).
      const point = (e) => {
        const r = this.root.getBoundingClientRect();
        const sx = r.width / (this.root.offsetWidth || r.width || 1);
        const sy = r.height / (this.root.offsetHeight || r.height || 1);
        return {
          x: clamp((e.clientX - r.left) / sx, 0, this.root.offsetWidth),
          y: clamp((e.clientY - r.top) / sy, 0, this.root.offsetHeight),
        };
      };
      this._onMove = (e) => { if (!this.looping) this.target = point(e); };
      this._onLeave = () => { if (!this.looping) this._rest(false); };
      this.area.addEventListener('pointermove', this._onMove);
      this.area.addEventListener('pointerleave', this._onLeave);

      this._onResize = () => this._updateLooping();
      this.win.addEventListener('resize', this._onResize);
      this._ro = new this.win.ResizeObserver(() => this._updateLooping());
      this._ro.observe(this.root);

      // Videos only play while at least 15% of the component is visible.
      this._io = new this.win.IntersectionObserver(([entry]) => {
        this.inView = entry.isIntersecting;
        this.root.querySelectorAll('video.hm-media').forEach((v) => {
          if (this.inView) v.play().catch(() => {});
          else v.pause();
        });
      }, { threshold: 0.15 });
      this._io.observe(this.root);

      // Elements matching `fullVisibility` anywhere on the page reveal the whole foreground.
      this._fullEls = [];
      this._onFullEnter = () => { this.full = true; this._apply(); };
      this._onFullLeave = () => { this.full = false; this._apply(); };
      this._mo = new this.win.MutationObserver(() => this._bindFullVisibility());
      this._mo.observe(this.doc.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'id', 'data-name'] });
      this._bindFullVisibility();
    }

    _toggleFullListeners(el, on) {
      const m = on ? 'addEventListener' : 'removeEventListener';
      el[m]('pointerenter', this._onFullEnter);
      el[m]('pointerleave', this._onFullLeave);
    }

    _bindFullVisibility() {
      if (!this._fullEls) return;
      const name = String(this.opts.fullVisibility || '').trim();
      let els = [];
      if (name) {
        try {
          els = Array.from(this.doc.querySelectorAll(fullSelector(name)));
        } catch (_) {
          els = []; // invalid selector while typing
        }
      }
      if (els.length === this._fullEls.length && els.every((el, i) => el === this._fullEls[i])) return;
      this._fullEls.forEach((el) => this._toggleFullListeners(el, false));
      this._fullEls = els;
      els.forEach((el) => this._toggleFullListeners(el, true));
      if (!els.length && this.full) this._onFullLeave();
    }
  }

  global.HoverMask = HoverMask;

  // ---------- text layer (live previews only) ----------
  // On the site the layer comes from render.php and is never touched here.
  // The admin and block editor previews have no server markup, so they build
  // the same one from the config.

  const INLINE_TAGS = ['span', 'br', 'strong', 'em'];
  const BP_SUFFIX = { desktop: 'd', tablet: 't', phone: 'p' };

  // Copies `html` keeping only span (with class), br, strong and em, like wp_kses.
  function inlineHtml(doc, html) {
    const tpl = doc.createElement('template');
    tpl.innerHTML = html;
    const out = doc.createDocumentFragment();
    const copy = (from, to) => from.childNodes.forEach((n) => {
      if (n.nodeType === 3) {
        to.appendChild(doc.createTextNode(n.textContent));
      } else if (n.nodeType === 1) {
        const tag = n.tagName.toLowerCase();
        if (!INLINE_TAGS.includes(tag)) return copy(n, to);
        const node = doc.createElement(tag);
        if (tag === 'span' && n.getAttribute('class')) node.className = n.getAttribute('class');
        copy(n, node);
        to.appendChild(node);
      }
    });
    copy(tpl.content, out);
    return out;
  }

  // { vars, node } for the config, or null when every Content field is empty.
  function contentLayer(doc, c) {
    const str = (v) => String(v == null ? '' : v).trim();
    const eyebrow = str(c.eyebrow);
    const title = inlineHtml(doc, str(c.title));
    const hasTitle = title.textContent.trim() !== '';
    const text = str(c.text);
    const btn = str(c.buttonText);
    const url = str(c.buttonUrl);
    const hasBtn = btn !== '' && url !== '';
    if (!eyebrow && !hasTitle && !text && !hasBtn) return null;

    const vars = {
      '--teora-hm-text': c.textColor,
      '--teora-hm-eyebrow': c.eyebrowColor,
      '--teora-hm-overlay': Math.round(c.overlay) / 100,
      '--teora-hm-overlay-color': c.overlayColor,
      '--teora-hm-btn-bg': c.buttonBg,
      '--teora-hm-btn-color': c.buttonColor,
    };
    Object.entries(BP_SUFFIX).forEach(([bp, s]) => {
      const max = +c.contentMaxWidth[bp];
      vars[`--teora-hm-title-size-${s}`] = `${+c.titleSize[bp]}px`;
      vars[`--teora-hm-max-width-${s}`] = max > 0 ? `${max}px` : '100%';
    });

    const el = (tag, className) => {
      const n = doc.createElement(tag);
      n.className = className;
      return n;
    };
    const node = el('div', `teora-hm-content teora-hm-align-${c.align} teora-hm-v-${c.vAlign}`);
    const inner = el('div', 'teora-hm-inner');
    node.appendChild(inner);
    if (eyebrow) inner.appendChild(el('p', 'teora-hm-eyebrow')).textContent = eyebrow;
    if (hasTitle) inner.appendChild(el(['h1', 'h2', 'div'].includes(c.titleTag) ? c.titleTag : 'h1', 'teora-hm-title')).appendChild(title);
    if (text) {
      const p = inner.appendChild(el('p', 'teora-hm-text'));
      text.split(/\r?\n/).forEach((line, i) => {
        if (i) p.appendChild(doc.createElement('br'));
        p.appendChild(doc.createTextNode(line));
      });
    }
    if (hasBtn) {
      const a = el('a', str(c.buttonClass).split(/\s+/).filter(Boolean).join(' ') || 'teora-hm-btn');
      a.href = url;
      a.textContent = btn;
      inner.appendChild(el('div', 'teora-hm-actions')).appendChild(a);
    }
    return { vars, node };
  }

  // ---------- Teora component ----------

  if (!global.Teora) return;

  global.Teora.register('hover-mask', {
    // env.preview: the admin preview, where "mobile" means the preview width, not the window.
    // env.preview / env.editor: live previews, which draw the text layer themselves.
    mount(el, config, env) {
      const doc = el.ownerDocument;
      const win = doc.defaultView || global;
      const live = !!(env.preview || env.editor);
      // Keep the server-rendered text layer; the effect goes underneath it.
      let content = el.querySelector(':scope > .teora-hm-content');
      Array.from(el.children).forEach((child) => { if (child !== content) child.remove(); });
      el.style.position = 'relative';
      el.style.width = '100%';
      el.style.overflow = 'hidden';
      const box = doc.createElement('div');
      box.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;';
      el.insertBefore(box, el.firstChild);

      let cfg = config;
      let bp = null;
      let hm = null;
      let varNames = [];

      const drawContent = () => {
        const layer = contentLayer(doc, cfg);
        varNames.forEach((name) => el.style.removeProperty(name));
        varNames = layer ? Object.keys(layer.vars) : [];
        varNames.forEach((name) => el.style.setProperty(name, layer.vars[name]));
        if (content) content.remove();
        content = layer ? el.appendChild(layer.node) : null;
      };

      const apply = () => {
        bp = global.Teora.breakpointOf(el, env);
        el.setAttribute('data-teora-bp', bp);
        const { height, heightMode, ...opts } = global.Teora.resolve(cfg, bp);
        // "content": height is a minimum and the text layer can make it grow.
        el.style.height = heightMode === 'content' ? '' : `${height}px`;
        el.style.minHeight = heightMode === 'content' ? `${height}px` : '';
        opts.viewport = env.preview ? 'self' : 'window';
        if (live) drawContent();
        if (hm) hm.set(opts);
        else hm = new HoverMask(box, opts, el);
      };
      apply();

      const onResize = () => {
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
      };
      const ro = new win.ResizeObserver(onResize);
      ro.observe(el);
      win.addEventListener('resize', onResize);
      hm.onDestroy = () => {
        ro.disconnect();
        win.removeEventListener('resize', onResize);
      };

      return {
        update(next) {
          cfg = next;
          apply();
        },
        destroy() {
          hm.destroy();
        },
      };
    },
  });
})(window);
