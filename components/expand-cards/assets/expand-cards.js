/*
 * Expand Cards — image cards where the selected one grows and tells its story.
 *
 * Row layout: the cards share one flex row; the open card's flex-grow is set so
 * it takes "Open card width" of the row and the others split the rest, so
 * opening another card is one transition of flex-grow. Accordion layout: the
 * cards are stacked and the open one transitions to the full height.
 *
 * The photo inside each card is laid out at the size of an OPEN card and only
 * slides inside the (narrower) closed frame, following its focal point, so it
 * never re-crops while the card grows. Closed photos are zoomed in a little
 * and ease back out when their card opens. The text block also keeps the open
 * width all the time, so it never reflows during the transition.
 *
 * Each card has one hit area covering it: a button, or a link when the card
 * has one. On a closed card a click (or hover, if set) opens it; on the open
 * card a link navigates.
 *
 * Registered in Teora as "expand-cards".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-expand-cards-styles';
  const EASE = 'cubic-bezier(.65,0,.25,1)';
  const SOFT = 'cubic-bezier(.2,.7,.2,1)';
  const STYLES = `
.tec {
  --tec-speed: .7s; --tec-gap: 12px; --tec-pad: 32px; --tec-radius: 20px; --tec-h: 560px; --tec-ch: 96px; --tec-ow: 600px;
  --tec-title: 40px; --tec-text: 16px; --tec-weight: 500; --tec-fg: #fff; --tec-btn: #fff; --tec-btn-fg: #111;
  --tec-tint: .45; --tec-shade: .6; --tec-zoom: 1.12;
  display: flex; gap: var(--tec-gap); width: 100%; height: 100%; color: var(--tec-fg); font-family: inherit;
}
.tec *, .tec *::before, .tec *::after { box-sizing: border-box; }
.tec[data-layout="stack"] { flex-direction: column; height: auto; }

.tec-card {
  position: relative; flex: var(--g, 1) 1 0; min-width: 0; min-height: 0; overflow: hidden; isolation: isolate;
  border-radius: var(--tec-radius); background: #222;
  transition: flex-grow var(--tec-speed) ${EASE}, height var(--tec-speed) ${EASE};
}
.tec[data-layout="stack"] .tec-card { flex: none; height: var(--tec-ch); }
.tec[data-layout="stack"] .tec-card.tec-open { height: var(--tec-h); }

/* Photo: open-card size, slid inside the frame by its focal point. */
.tec-media {
  position: absolute; top: 0; height: 100%; width: var(--tec-ow); left: calc((100% - var(--tec-ow)) * var(--fx, .5));
  pointer-events: none;
}
.tec[data-layout="stack"] .tec-media { left: 0; width: 100%; height: var(--tec-h); top: calc((100% - var(--tec-h)) * var(--fy, .5)); }
.tec .tec-img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; margin: 0; padding: 0; border: 0;
  object-fit: cover; user-select: none; -webkit-user-drag: none;
  transform: scale(var(--tec-zoom)); transition: transform calc(var(--tec-speed) * 1.8) ${SOFT};
}
.tec-open .tec-img { transform: scale(1); }
.tec-tint {
  position: absolute; inset: 0; background: var(--tint, #000); opacity: var(--tec-tint); pointer-events: none;
  transition: opacity var(--tec-speed) ease;
}
.tec-open .tec-tint { opacity: calc(var(--tec-tint) * .5); }
.tec-shade {
  position: absolute; inset: 0; pointer-events: none; opacity: var(--tec-shade);
  background: linear-gradient(to top, rgba(0,0,0,.85) 0%, rgba(0,0,0,.35) 45%, rgba(0,0,0,0) 75%);
}

/* Closed state: the category (vertical in a row) and a plus sign. */
.tec-label {
  position: absolute; inset: var(--tec-pad); display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start;
  pointer-events: none; transition: opacity calc(var(--tec-speed) * .5) ease calc(var(--tec-speed) * .4);
}
.tec-open .tec-label { opacity: 0; transition-delay: 0s; transition-duration: calc(var(--tec-speed) * .3); }
.tec-name {
  writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; max-height: 100%; overflow: hidden; text-overflow: ellipsis;
  font-size: max(13px, calc(var(--tec-text) * 1.05)); font-weight: 500; letter-spacing: .01em; line-height: 1.2;
}
.tec-plus {
  display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex: none;
  border: 1px solid currentColor; border-radius: 50%; opacity: .9;
}
.tec-plus svg { width: 14px; height: 14px; }
.tec[data-layout="stack"] .tec-label { inset: 0 var(--tec-pad); flex-direction: row; align-items: center; height: var(--tec-ch); }
.tec[data-layout="stack"] .tec-name { writing-mode: horizontal-tb; transform: none; max-width: calc(100% - 48px); }
.tec[data-layout="row"] .tec-label { flex-direction: column-reverse; align-items: center; right: auto; width: 32px; }

/* Open state: eyebrow, headline, description and button, at open width. */
.tec-body {
  position: absolute; left: 0; bottom: 0; width: var(--tec-ow); max-width: none; padding: var(--tec-pad);
  display: flex; flex-direction: column; align-items: flex-start; gap: calc(var(--tec-text) * .75); pointer-events: none;
}
.tec[data-layout="stack"] .tec-body { width: 100%; }
.tec-body > * {
  opacity: 0; transform: translateY(18px);
  transition: opacity calc(var(--tec-speed) * .35) ease, transform calc(var(--tec-speed) * .35) ease;
}
.tec-open .tec-body > * {
  opacity: 1; transform: none;
  transition: opacity calc(var(--tec-speed) * .7) ease var(--d, 0s), transform calc(var(--tec-speed) * .9) ${SOFT} var(--d, 0s);
}
.tec .tec-eyebrow {
  margin: 0 0 calc(var(--tec-text) * -.25); font-size: max(11px, calc(var(--tec-text) * .8)); font-weight: 500; letter-spacing: .08em;
  text-transform: uppercase; opacity: 0; line-height: 1.3;
}
.tec-open .tec-eyebrow { opacity: .8; }
.tec .tec-title {
  margin: 0; max-width: 18em; font-size: var(--tec-title); font-weight: var(--tec-weight); line-height: 1.05; letter-spacing: -.02em;
  color: inherit; text-wrap: balance;
}
.tec .tec-text { margin: 0; max-width: 34em; font-size: var(--tec-text); line-height: 1.5; opacity: 0; text-wrap: pretty; }
.tec-open .tec-text { opacity: .86; }
.tec-cta {
  display: inline-flex; align-items: center; gap: .55em; margin-top: calc(var(--tec-text) * .35); padding: .8em 1.25em;
  border-radius: 999px; background: var(--tec-btn); color: var(--tec-btn-fg);
  font-size: max(13px, calc(var(--tec-text) * .9)); font-weight: 500; line-height: 1;
}
.tec-cta svg { width: 1em; height: 1em; transition: transform .3s ${SOFT}; }
.tec-card.tec-open:hover .tec-cta svg { transform: translateX(3px); }

/* Hit area: the whole card. */
.tec a.tec-hit, .tec button.tec-hit {
  all: unset; position: absolute; inset: 0; z-index: 3; display: block; border-radius: inherit; cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.tec-open button.tec-hit, .tec-open div.tec-hit { cursor: default; }
.tec .tec-hit:focus-visible { outline: none; box-shadow: inset 0 0 0 3px var(--tec-fg), inset 0 0 0 5px rgba(0,0,0,.35); }
.tec-card:not(.tec-open):hover .tec-plus { background: var(--tec-fg); color: #111; }
.tec-plus { transition: background-color .25s ease, color .25s ease; }

.tec-note {
  display: flex; align-items: center; justify-content: center; width: 100%; min-height: 160px; padding: 20px;
  border: 1px dashed currentColor; border-radius: var(--tec-radius); color: #666; font-size: 13px; text-align: center;
}
.tec-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .tec-card, .tec-img, .tec-tint, .tec-label, .tec-body > * { transition-duration: .01s !important; transition-delay: 0s !important; }
  .tec .tec-img { transform: none !important; }
}
`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON_PLUS = svg('M12 5v14M5 12h14');
  const ICON_ARROW = svg('M5 12h14M13 6l6 6-6 6');
  const FOCUS = { center: [0.5, 0.5], top: [0.5, 0], bottom: [0.5, 1], left: [0, 0.5], right: [1, 0.5] };
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  global.Teora.register('expand-cards', {
    mount(el, config, env) {
      const doc = el.ownerDocument;
      const win = doc.defaultView || global;
      injectStyles(doc);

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

      const root = make('div', 'tec');
      el.appendChild(root);

      let cfg = config;
      let o = {};
      let bp = null;
      let items = [];
      let cards = []; // [{ el, hit, body, img, tint }]
      let open = 0;
      let startKey = null;
      let dataKey = '';
      let destroyed = false;
      let touchAt = 0;

      // ---------- build ----------

      function build() {
        root.textContent = '';
        cards = [];
        if (!items.length) {
          root.appendChild(make('div', 'tec-note', 'Add images to the cards.'));
          return;
        }
        const uid = `tec${Math.random().toString(36).slice(2, 8)}`;
        items.forEach((item, i) => {
          const card = make('div', 'tec-card');

          const media = make('div', 'tec-media');
          const img = make('img', 'tec-img');
          global.Teora.setImage(img, item, el);
          img.alt = '';
          img.decoding = 'async';
          img.draggable = false;
          if (i > 1) img.loading = 'lazy';
          media.appendChild(img);

          const tint = make('div', 'tec-tint');
          const shade = make('div', 'tec-shade');

          const label = make('div', 'tec-label');
          label.setAttribute('aria-hidden', 'true');
          const name = make('span', 'tec-name', item.category || item.title || '');
          const plus = make('span', 'tec-plus');
          plus.innerHTML = ICON_PLUS;
          label.append(name, plus);

          const body = make('div', 'tec-body');
          body.id = `${uid}-${i}`;
          const parts = [];
          if (item.category) parts.push(make('p', 'tec-eyebrow', item.category));
          if (item.title) parts.push(make('h3', 'tec-title', item.title));
          if (item.text) parts.push(make('p', 'tec-text', item.text));
          if (item.cta) {
            const cta = make('span', 'tec-cta', item.cta);
            cta.insertAdjacentHTML('beforeend', ICON_ARROW);
            parts.push(cta);
          }
          parts.forEach((p, k) => p.style.setProperty('--d', `calc(var(--tec-speed) * ${(0.3 + k * 0.08).toFixed(2)})`));
          body.append(...parts);

          const isLink = !!item.link && !editing;
          const hit = make(isLink ? 'a' : 'button', 'tec-hit');
          if (isLink) hit.href = item.link;
          else hit.type = 'button';
          hit.setAttribute('aria-controls', body.id);
          hit.setAttribute('aria-label', [item.category, item.title].filter(Boolean).join(': ') || /* translators: %d: card number. */ sprintf(__('Card %d', 'teoraslider'), i + 1));

          hit.addEventListener('click', (e) => {
            if (i === open) return; // open card: a link navigates, a button does nothing
            e.preventDefault();
            select(i);
          });
          card.addEventListener('pointerdown', (e) => {
            if (e.pointerType !== 'mouse') touchAt = Date.now();
          });
          card.addEventListener('pointerenter', (e) => {
            // Hover opening is for a real mouse only; taps still go through click.
            if (o.trigger !== 'hover' || e.pointerType !== 'mouse' || Date.now() - touchAt < 800) return;
            select(i);
          });

          card.append(media, tint, shade, label, body, hit);
          root.appendChild(card);
          cards.push({ el: card, hit, body, img, tint, media });
        });
      }

      // Texts, tints and focal points change without rebuilding.
      function applyContent() {
        cards.forEach((card, i) => {
          const item = items[i];
          const [fx, fy] = FOCUS[item.focus] || FOCUS.center;
          card.media.style.setProperty('--fx', fx);
          card.media.style.setProperty('--fy', fy);
          card.img.style.objectPosition = `${fx * 100}% ${fy * 100}%`;
          card.el.style.setProperty('--tint', HEX.test(item.tint || '') ? item.tint : '#000');
        });
      }

      // ---------- state ----------

      function grow() {
        // flex-grow of the open card so it takes p of the free space: g / (g + n - 1) = p.
        const n = cards.length;
        const p = clamp(+o.activeWidth || 52, 10, 95) / 100;
        return n > 1 ? (p * (n - 1)) / (1 - p) : 1;
      }

      function paint() {
        const g = grow();
        cards.forEach((card, i) => {
          const on = i === open;
          card.el.classList.toggle('tec-open', on);
          card.el.style.setProperty('--g', on ? g.toFixed(4) : '1');
          card.hit.setAttribute('aria-expanded', String(on));
          card.body.setAttribute('aria-hidden', String(!on));
        });
      }

      function select(i) {
        if (i === open || !cards[i]) return;
        open = i;
        paint();
      }

      // Width of an open card in the row, so the photo and text keep it while animating.
      function measure() {
        const n = cards.length;
        if (!n) return;
        if (root.dataset.layout === 'stack') {
          const h = +o.height || 420;
          const ch = +o.closedHeight || 80;
          const gap = +o.gap || 0;
          root.style.setProperty('--tec-ow', '100%');
          el.style.height = `${h + (n - 1) * (ch + gap)}px`;
          return;
        }
        el.style.height = `${Math.max(160, +o.height || 560)}px`;
        const free = (root.clientWidth || el.clientWidth || 800) - (n - 1) * (+o.gap || 0);
        const p = n > 1 ? clamp(+o.activeWidth || 52, 10, 95) / 100 : 1;
        root.style.setProperty('--tec-ow', `${Math.max(120, Math.round(free * p))}px`);
      }

      // ---------- keyboard ----------

      root.addEventListener('keydown', (e) => {
        const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -Infinity, End: Infinity };
        if (!(e.key in map) || !cards.length) return;
        const at = cards.findIndex((c) => c.hit === doc.activeElement);
        if (at < 0) return;
        e.preventDefault();
        const n = cards.length;
        let to = at + map[e.key];
        if (to === -Infinity) to = 0;
        else if (to === Infinity) to = n - 1;
        else to = (to + n) % n;
        cards[to].hit.focus();
        select(to);
      });

      // ---------- config ----------

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        o = global.Teora.resolve(cfg, bp);

        items = (Array.isArray(o.cards) ? o.cards : []).filter((item) => item && item.url);
        const key = JSON.stringify(items.map((it) => [it.url, it.link, it.category, it.title, it.text, it.cta]));
        if (key !== dataKey) {
          dataKey = key;
          build();
        }
        // "Open first" wins when it changes; otherwise keep the card the visitor opened.
        const start = clamp(Math.round(+o.start || 1), 1, Math.max(1, items.length)) - 1;
        if (start !== startKey) {
          startKey = start;
          open = start;
        }
        open = clamp(open, 0, Math.max(0, items.length - 1));

        root.dataset.layout = o.layout === 'stack' ? 'stack' : 'row';
        const vars = {
          '--tec-speed': `${Math.max(0.2, +o.speed || 0.7)}s`,
          '--tec-gap': `${+o.gap || 0}px`,
          '--tec-pad': `${+o.padding || 0}px`,
          '--tec-radius': `${+o.radius || 0}px`,
          '--tec-h': `${+o.height || 560}px`,
          '--tec-ch': `${+o.closedHeight || 80}px`,
          '--tec-title': `${+o.titleSize || 40}px`,
          '--tec-text': `${+o.textSize || 16}px`,
          '--tec-weight': String(o.weight || 500),
          '--tec-fg': HEX.test(o.textColor || '') ? o.textColor : '#fff',
          '--tec-btn': HEX.test(o.buttonBg || '') ? o.buttonBg : '#fff',
          '--tec-btn-fg': HEX.test(o.buttonText || '') ? o.buttonText : '#111',
          '--tec-tint': String(clamp(+o.tintStrength || 0, 0, 100) / 100),
          '--tec-shade': String(clamp(+o.shade || 0, 0, 100) / 100),
          '--tec-zoom': String(1 + clamp(+o.zoom || 0, 0, 60) / 100),
        };
        Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));

        applyContent();
        paint();
        measure();
      }

      apply();

      let last = '';
      const ro = new win.ResizeObserver(() => {
        if (!el.isConnected) {
          destroy();
          return;
        }
        const now = String(el.clientWidth);
        if (now === last) return;
        last = now;
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
        else measure();
      });
      ro.observe(el);
      // The breakpoint follows the window, which can change without this element resizing.
      const onWinResize = () => {
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
      };
      win.addEventListener('resize', onWinResize);

      function destroy() {
        if (destroyed) return;
        destroyed = true;
        ro.disconnect();
        win.removeEventListener('resize', onWinResize);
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
