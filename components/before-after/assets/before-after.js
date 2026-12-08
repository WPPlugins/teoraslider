/*
 * Before / After — drag (or use the arrow keys) to compare two images.
 * The "after" image sits on top and is clipped at the divider position.
 *
 * Registered in Teora as "before-after".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-before-after-styles';
  const STYLES = `
.tba { position: relative; width: 100%; height: 100%; }
.tba-frame {
  position: absolute; inset: 0; overflow: hidden; isolation: isolate; border-radius: inherit;
  cursor: ew-resize; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; outline: none;
}
.tba-frame:focus-visible { outline: 2px solid var(--tba-accent); outline-offset: 3px; }
.tba .tba-frame .tba-img {
  position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; margin: 0; display: block;
  object-fit: var(--tba-fit); pointer-events: none; -webkit-user-drag: none;
}
.tba-after { position: absolute; inset: 0; clip-path: inset(0 0 0 var(--tba-pos)); }
.tba-line {
  position: absolute; top: 0; bottom: 0; left: var(--tba-pos); width: var(--tba-line);
  transform: translateX(-50%); background: var(--tba-handle); pointer-events: none;
}
.tba-knob {
  position: absolute; top: 50%; left: var(--tba-pos); width: 36px; height: 36px; margin: -18px 0 0 -18px;
  display: grid; place-items: center; border: 2px solid var(--tba-handle); border-radius: 50%;
  background: var(--tba-accent); color: #fff; pointer-events: none;
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--tba-accent) 28%, transparent), 0 0 18px var(--tba-accent), 0 4px 14px rgba(0,0,0,.35);
  transition: transform .15s ease;
}
.tba-dragging .tba-knob { transform: scale(1.08); }
.tba-knob svg { width: 18px; height: 18px; display: block; }
.tba-label {
  position: absolute; top: 12px; padding: 5px 9px; border-radius: 6px;
  background: rgba(0,0,0,.55); color: #fff; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
  font: 700 11px/1 Inter, system-ui, -apple-system, "Segoe UI", sans-serif; letter-spacing: .06em; text-transform: uppercase;
  white-space: nowrap; pointer-events: none; transition: opacity .2s ease;
}
.tba-label-before { left: 12px; }
.tba-label-after { right: 12px; }
.tba[data-dir="vertical"] .tba-frame { cursor: ns-resize; }
.tba[data-dir="vertical"] .tba-after { clip-path: inset(var(--tba-pos) 0 0 0); }
.tba[data-dir="vertical"] .tba-line { top: var(--tba-pos); bottom: auto; left: 0; right: 0; width: auto; height: var(--tba-line); transform: translateY(-50%); }
.tba[data-dir="vertical"] .tba-knob { top: var(--tba-pos); left: 50%; }
.tba[data-dir="vertical"] .tba-knob svg { transform: rotate(90deg); }
.tba[data-dir="vertical"] .tba-label-after { top: auto; bottom: 12px; left: 12px; right: auto; }
`;
  const ARROWS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>';

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function rgba(hex, alpha) {
    let h = String(hex || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  global.Teora.register('before-after', {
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

      const root = make('div', 'tba');
      const frame = make('div', 'tba-frame');
      frame.tabIndex = 0;
      frame.setAttribute('role', 'slider');
      frame.setAttribute('aria-label', __('Before and after comparison', 'teoraslider'));
      frame.setAttribute('aria-valuemin', '0');
      frame.setAttribute('aria-valuemax', '100');

      const before = make('img', 'tba-img');
      const afterWrap = make('div', 'tba-after');
      const after = make('img', 'tba-img');
      before.alt = '';
      after.alt = '';
      before.draggable = false;
      after.draggable = false;
      afterWrap.appendChild(after);

      const line = make('div', 'tba-line');
      const knob = make('div', 'tba-knob');
      knob.innerHTML = ARROWS;
      const labelBefore = make('span', 'tba-label tba-label-before');
      const labelAfter = make('span', 'tba-label tba-label-after');

      frame.append(before, afterWrap, line, knob, labelBefore, labelAfter);
      root.appendChild(frame);
      el.appendChild(root);

      let cfg = config;
      let bp = null;
      let pos = 50;
      let start = null;
      let vertical = false;
      let dragging = false;

      function setPos(p) {
        pos = clamp(p, 0, 100);
        root.style.setProperty('--tba-pos', `${pos}%`);
        frame.setAttribute('aria-valuenow', String(Math.round(pos)));
        // Hide a label once its side gets too small to hold it.
        labelBefore.style.opacity = pos < 14 ? '0' : '1';
        labelAfter.style.opacity = pos > 86 ? '0' : '1';
      }

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        const o = global.Teora.resolve(cfg, bp);
        vertical = o.direction === 'vertical';

        el.style.height = `${o.height}px`;
        root.dataset.dir = vertical ? 'vertical' : 'horizontal';
        root.style.borderRadius = `${o.radius}px`;
        root.style.boxShadow = o.auraStrength > 0 && o.auraSpread > 0
          ? `0 0 ${o.auraSpread}px ${rgba(o.auraColor, o.auraStrength)}`
          : 'none';
        root.style.setProperty('--tba-fit', o.fit === 'contain' ? 'contain' : 'cover');
        root.style.setProperty('--tba-accent', o.accent);
        root.style.setProperty('--tba-handle', o.handle);
        root.style.setProperty('--tba-line', `${o.lineWidth}px`);
        frame.style.touchAction = vertical ? 'pan-x' : 'pan-y';
        frame.setAttribute('aria-orientation', vertical ? 'vertical' : 'horizontal');

        if (before.getAttribute('src') !== o.before) before.src = o.before || '';
        if (after.getAttribute('src') !== o.after) after.src = o.after || '';

        labelBefore.textContent = o.beforeLabel;
        labelAfter.textContent = o.afterLabel;
        labelBefore.hidden = !o.labels || !o.beforeLabel;
        labelAfter.hidden = !o.labels || !o.afterLabel;

        if (o.start !== start) {
          start = o.start;
          setPos(start);
        }
      }

      // Position from the pointer, as a ratio of the frame (works when the frame is scaled).
      function fromPointer(e) {
        const r = frame.getBoundingClientRect();
        const p = vertical ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width;
        setPos(p * 100);
      }

      frame.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        dragging = true;
        root.classList.add('tba-dragging');
        frame.setPointerCapture(e.pointerId);
        frame.focus({ preventScroll: true });
        fromPointer(e);
        e.preventDefault();
      });
      frame.addEventListener('pointermove', (e) => {
        if (dragging) fromPointer(e);
      });
      const stop = () => {
        dragging = false;
        root.classList.remove('tba-dragging');
      };
      frame.addEventListener('pointerup', stop);
      frame.addEventListener('pointercancel', stop);

      frame.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 10 : 1;
        const keys = {
          ArrowLeft: -step, ArrowUp: -step, ArrowRight: step, ArrowDown: step,
          PageUp: -10, PageDown: 10, Home: -100, End: 100,
        };
        if (!(e.key in keys)) return;
        e.preventDefault();
        setPos(pos + keys[e.key]);
      });

      apply();

      const unwatch = () => {
        ro.disconnect();
        win.removeEventListener('resize', onResize);
      };
      const onResize = () => {
        if (!el.isConnected) {
          unwatch();
          return;
        }
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
      };
      const ro = new win.ResizeObserver(onResize);
      ro.observe(el);
      win.addEventListener('resize', onResize);

      return {
        update(next) {
          cfg = next;
          apply();
        },
        destroy: unwatch,
      };
    },
  });
})(window);
