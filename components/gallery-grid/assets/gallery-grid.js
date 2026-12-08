/*
 * Gallery Grid — bento gallery that reshapes itself.
 *
 * The grid is a column of rows; each row splits its width between its photos.
 * Row heights and column widths are CSS fr tracks, so a new arrangement is a
 * transition of grid-template-rows / grid-template-columns: photos are
 * re-cropped (object-fit: cover), never stretched. Every few seconds some
 * photos are swapped for ones that did not fit and the tracks are reshuffled.
 * Hovering a photo pauses that, greys out the others and (True shape) gives
 * the hovered cell the photo's real proportions. Clicking opens a viewer.
 *
 * Registered in Teora as "gallery-grid".
 */
(function (global) {
  'use strict';

  const { __, sprintf } = global.Teora.i18n;

  if (!global.Teora) return;

  const STYLE_ID = 'teora-gallery-grid-styles';
  const EASE = 'cubic-bezier(.23,1,.32,1)';
  const STYLES = `
.tgg {
  --tgg-gap: 12px; --tgg-radius: 16px;
  --tgg-track: rgba(0,0,0,.05); --tgg-text: rgb(107,106,101); --tgg-active-bg: #fff; --tgg-active-text: #111;
  --tgg-pill-edge: rgba(0,0,0,.08); --tgg-tile: rgba(0,0,0,.05); --tgg-edge: rgba(0,0,0,.06); --tgg-ring: #141414;
  position: relative; width: 100%; font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
.tgg[data-theme="dark"] {
  --tgg-track: rgba(255,255,255,.08); --tgg-text: rgba(255,255,255,.62); --tgg-active-bg: rgba(255,255,255,.92); --tgg-active-text: #111;
  --tgg-pill-edge: rgba(0,0,0,.3); --tgg-tile: rgba(255,255,255,.06); --tgg-edge: rgba(255,255,255,.08); --tgg-ring: #f0f0f0;
}
.tgg *, .tgg *::before, .tgg *::after { box-sizing: border-box; }
.tgg [hidden] { display: none !important; }

.tgg-filters {
  display: flex; max-width: 100%; margin: 0 0 18px; overflow-x: auto; scrollbar-width: none;
  -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent);
}
.tgg-filters::-webkit-scrollbar { display: none; }
.tgg-track { position: relative; display: inline-flex; flex: none; gap: 2px; padding: 3px; border-radius: 999px; background: var(--tgg-track); }
.tgg-pill {
  position: absolute; top: 3px; bottom: 3px; left: 0; width: 0; border-radius: 999px; background: var(--tgg-active-bg);
  box-shadow: 0 0 0 .5px var(--tgg-pill-edge), 0 1px 2px rgba(0,0,0,.08); transition: transform .45s ${EASE}, width .45s ${EASE};
}
.tgg button.tgg-chip {
  all: unset; position: relative; z-index: 1; display: inline-flex; align-items: center; box-sizing: border-box;
  padding: 7px 14px; border-radius: 999px; color: var(--tgg-text); cursor: pointer; white-space: nowrap;
  font-family: inherit; font-size: 13px; font-weight: 500; line-height: 1.2; letter-spacing: -.01em;
  transition: background-color .2s ease, color .2s ease, transform .16s ease-out;
}
.tgg button.tgg-chip[aria-pressed="true"] { color: var(--tgg-active-text); }
.tgg button.tgg-chip:active { transform: scale(.97); }
.tgg button.tgg-chip:focus-visible { outline: 2px solid var(--tgg-ring); outline-offset: 2px; }
@media (hover: hover) and (pointer: fine) {
  .tgg button.tgg-chip[aria-pressed="false"]:hover {
    background: color-mix(in srgb, var(--tgg-text) 12%, transparent);
    color: color-mix(in srgb, var(--tgg-text) 45%, var(--tgg-active-text));
  }
}
.tgg-count {
  display: inline-flex; align-items: center; justify-content: center; min-width: 1.6em; margin-left: 7px; padding: 2px 6px;
  border-radius: 999px; font-size: .86em; font-variant-numeric: tabular-nums; background: color-mix(in srgb, currentColor 12%, transparent);
}

.tgg-grid { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: var(--tgg-rows); gap: var(--tgg-gap); transition: grid-template-rows .6s ${EASE}; }
.tgg-row { display: grid; grid-template-columns: var(--tgg-cols); grid-template-rows: minmax(0, 1fr); gap: var(--tgg-gap); min-height: 0; transition: grid-template-columns .6s ${EASE}; }
.tgg-cell { min-width: 0; min-height: 0; contain: layout paint; }
.tgg-tile {
  position: relative; display: block; width: 100%; height: 100%; overflow: hidden; isolation: isolate;
  border-radius: var(--tgg-radius); background: var(--tgg-tile); outline: none; -webkit-tap-highlight-color: transparent;
}
.tgg-tile::after { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: inherit; box-shadow: inset 0 0 0 1px var(--tgg-edge); pointer-events: none; }
.tgg-tile[role="button"] { cursor: pointer; }
.tgg-tile:focus-visible { outline: 3px solid var(--tgg-ring); outline-offset: -3px; }
.tgg-zoom { position: absolute; inset: 0; }
.tgg .tgg-zoom .tgg-img {
  position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; margin: 0; padding: 0; border: 0;
  object-fit: cover; object-position: 50% 50%; user-select: none; -webkit-user-drag: none; pointer-events: none;
  transition: opacity .6s ease, scale .7s ${EASE}, filter .2s ease;
}
.tgg-tile:hover .tgg-img, .tgg-tile:focus-visible .tgg-img { scale: 1.02; will-change: scale; }
.tgg-soft[data-focus="grey"] .tgg-cell:not(.tgg-on) .tgg-img { filter: grayscale(1) brightness(.75); scale: 1.03; transition: opacity .6s ease, scale .7s ${EASE}, filter .35s ease; }
.tgg-soft[data-focus="dim"] .tgg-cell:not(.tgg-on) .tgg-img { filter: brightness(.5); scale: 1.03; transition: opacity .6s ease, scale .7s ${EASE}, filter .35s ease; }

.tgg-open {
  position: absolute; z-index: 3; top: 10px; right: 10px; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center;
  border-radius: 999px; background: rgba(16,16,18,.36); color: #fff; -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  opacity: 0; transform: scale(.85); transition: opacity .22s ease, transform .22s ease; pointer-events: none;
}
.tgg-open svg { display: block; width: 14px; height: 14px; }
.tgg-tag {
  position: absolute; z-index: 2; left: 10px; bottom: 10px; max-width: calc(100% - 20px); padding: 5px 11px; border-radius: 999px;
  background: rgba(16,16,18,.55); color: #fff; font-size: 13px; font-weight: 500; line-height: 1.2; letter-spacing: -.01em;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0; transform: translateY(4px);
  transition: opacity .22s ease, transform .22s ease; pointer-events: none;
}
.tgg-tile:hover .tgg-open, .tgg-tile:focus-visible .tgg-open,
.tgg-tile:hover .tgg-tag, .tgg-tile:focus-visible .tgg-tag { opacity: 1; transform: none; }
@media (hover: none) { .tgg-open, .tgg-tag { opacity: 1; transform: none; } }

@keyframes tgg-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
.tgg-enter .tgg-cell { animation: tgg-rise .5s ${EASE} both; animation-delay: calc(var(--i, 0) * 35ms); }
.tgg-enter .tgg-grid, .tgg-enter .tgg-row { transition: none; }
.tgg-note {
  display: flex; align-items: center; justify-content: center; min-height: 220px; padding: 20px; border-radius: var(--tgg-radius);
  border: 1px dashed var(--tgg-edge); color: var(--tgg-text); font-size: 13px; text-align: center;
}

.tgg-viewer {
  position: fixed; inset: 0; z-index: 999999; display: flex; align-items: center; justify-content: center;
  color: #fff; font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; touch-action: none;
  opacity: 0; transition: opacity .25s ease;
}
.tgg-viewer.tgg-v-in { opacity: 1; }
.tgg-viewer [hidden] { display: none !important; }
.tgg-v-backdrop { position: absolute; inset: 0; background: rgba(8,8,10,.92); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); }
.tgg-viewer .tgg-v-stage {
  position: relative; margin: 0; padding: 64px max(76px, 7vw) 36px; display: flex; flex-direction: column; align-items: center; gap: 20px;
  max-width: 100%; pointer-events: none;
}
.tgg-viewer .tgg-v-img {
  display: block; width: auto; height: auto; margin: 0; border-radius: 12px;
  max-width: min(calc(100vw - 2 * max(76px, 7vw)), 1320px); max-height: calc(100vh - 180px); max-height: calc(100svh - 180px);
  opacity: 0; transform: scale(.97); transition: opacity .25s ease, transform .4s ${EASE};
}
.tgg-viewer.tgg-v-nocap .tgg-v-img { max-height: calc(100vh - 112px); max-height: calc(100svh - 112px); }
.tgg-viewer .tgg-v-img.tgg-v-ready { opacity: 1; transform: none; }
.tgg-v-cap { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
.tgg-v-title { font-size: 15px; font-weight: 600; letter-spacing: -.01em; }
.tgg-v-meta { color: rgba(255,255,255,.6); font-size: 13px; font-variant-numeric: tabular-nums; }
.tgg-viewer button.tgg-vbtn {
  all: unset; position: absolute; z-index: 2; box-sizing: border-box; display: flex; align-items: center; justify-content: center;
  border-radius: 999px; color: #fff; cursor: pointer; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2);
  -webkit-backdrop-filter: blur(12px) saturate(140%); backdrop-filter: blur(12px) saturate(140%);
  transition: background-color .2s ease, box-shadow .2s ease, scale .16s ease-out;
}
.tgg-viewer button.tgg-vbtn svg { display: block; width: 18px; height: 18px; }
@media (hover: hover) and (pointer: fine) {
  .tgg-viewer button.tgg-vbtn:hover { background: rgba(255,255,255,.2); box-shadow: inset 0 0 0 1px rgba(255,255,255,.38); }
}
.tgg-viewer button.tgg-vbtn:active { scale: .94; }
.tgg-viewer button.tgg-vbtn:focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
.tgg-viewer button.tgg-v-close { top: 16px; right: 16px; width: 38px; height: 38px; }
.tgg-viewer button.tgg-v-prev, .tgg-viewer button.tgg-v-next { top: 50%; width: 42px; height: 42px; margin-top: -21px; }
.tgg-viewer button.tgg-v-prev { left: 20px; }
.tgg-viewer button.tgg-v-next { right: 20px; }
@media (max-width: 640px) {
  .tgg-viewer .tgg-v-stage { padding: 60px 16px calc(92px + env(safe-area-inset-bottom, 0px)); gap: 16px; }
  .tgg-viewer .tgg-v-img { max-width: calc(100vw - 32px); max-height: calc(100svh - 236px); }
  .tgg-viewer.tgg-v-nocap .tgg-v-img { max-height: calc(100svh - 168px); }
  .tgg-viewer button.tgg-v-prev, .tgg-viewer button.tgg-v-next { top: auto; bottom: calc(20px + env(safe-area-inset-bottom, 0px)); width: 48px; height: 48px; margin: 0; }
  .tgg-viewer button.tgg-v-prev { left: calc(50% - 55px); }
  .tgg-viewer button.tgg-v-next { right: calc(50% - 55px); }
}

@media (prefers-reduced-motion: reduce) {
  .tgg-enter .tgg-cell { animation: none; }
  .tgg-grid, .tgg-row, .tgg .tgg-zoom .tgg-img, .tgg-pill, .tgg-open, .tgg-tag, .tgg button.tgg-chip,
  .tgg-viewer, .tgg-viewer .tgg-v-img, .tgg-viewer button.tgg-vbtn { transition: none; }
  .tgg-tile:hover .tgg-img, .tgg-tile:focus-visible .tgg-img { scale: none; }
}
`;

  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON_EXPAND = svg('M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7');
  const ICON_CLOSE = svg('M18 6 6 18M6 6l12 12');
  const ICON_PREV = svg('M15 18l-6-6 6-6');
  const ICON_NEXT = svg('M9 18l6-6-6-6');

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    const style = doc.createElement('style');
    style.id = STYLE_ID;
    style.textContent = STYLES;
    (doc.head || doc.documentElement).appendChild(style);
  }

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const category = (item) => String(item.category || '').trim();

  function shuffled(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  // Photos in one row: mostly 2 or 3, never two single-photo rows in a row.
  function pickPerRow(max, prev) {
    const weights = { 1: 0.2, 2: 0.45, 3: 0.4, 4: 0.3 };
    let options = [];
    for (let k = 1; k <= max; k++) if (!(k === 1 && prev === 1)) options.push(k);
    if (!options.length) options = [1];
    let r = Math.random() * sum(options.map((k) => weights[k]));
    for (const k of options) {
      r -= weights[k];
      if (r <= 0) return k;
    }
    return options[options.length - 1];
  }

  global.Teora.register('gallery-grid', {
    mount(el, config, env) {
      const doc = el.ownerDocument;
      const win = doc.defaultView || global;
      injectStyles(doc);

      const reduceMotion = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
      // In the block editor and the Elementor editor a click selects the widget; no viewer there.
      const editing = !!(env && env.editor)
        || !!(win.elementorFrontend && win.elementorFrontend.isEditMode && win.elementorFrontend.isEditMode());

      const make = (tag, className) => {
        const node = doc.createElement(tag);
        if (className) node.className = className;
        return node;
      };

      el.textContent = '';
      el.style.width = '100%';
      el.style.height = 'auto';

      const root = make('div', 'tgg');
      const filters = make('div', 'tgg-filters');
      const track = make('div', 'tgg-track');
      track.setAttribute('role', 'group');
      track.setAttribute('aria-label', __('Filter images by category', 'teoraslider'));
      const pill = make('span', 'tgg-pill');
      filters.appendChild(track);
      const grid = make('div', 'tgg-grid');
      root.append(filters, grid);
      el.appendChild(root);

      let cfg = config;
      let o = {};
      let bp = null;
      let items = [];
      let cats = [];
      let active = '';
      let pool = []; // indexes into items for the active filter
      let rows = []; // [{ el, cells: [cell indexes] }]
      let cells = []; // [{ el, tile, zoom, open, tag, idx, rand, changed }]
      let rowRand = [];
      let hovered = -1;
      let pointerInside = false;
      let inView = true;
      let viewer = null;
      let timer = 0;
      let timerKey = '';
      let ticks = 0;
      let busy = false;
      let generation = 0;
      let gridKey = '';
      let dataKey = '';
      let enterTimer = 0;
      let destroyed = false;
      const learned = {}; // url → aspect ratio, for images saved without a size
      let lastShown = new Map(); // item index → tick it was last put on screen

      const aspect = (idx) => {
        const item = items[idx];
        if (!item) return 1.4;
        if (item.w > 0 && item.h > 0) return item.w / item.h;
        return learned[item.url] || 1.4;
      };
      const srcOf = (item) => item.thumb || item.url;

      function learn(img, item) {
        if (item.w > 0 && item.h > 0) return;
        const done = () => {
          if (!img.naturalWidth || learned[item.url]) return;
          learned[item.url] = img.naturalWidth / img.naturalHeight;
          applyLayout();
        };
        if (img.complete) done();
        else img.addEventListener('load', done, { once: true });
      }

      function preload(item) {
        return new Promise((resolve) => {
          const img = new win.Image();
          const finish = () => {
            learn(img, item);
            resolve();
          };
          img.onload = finish;
          img.onerror = resolve;
          // Same srcset/sizes as the tile, so the preload fetches the same file.
          if (item.srcset) global.Teora.setImage(img, item, el);
          else img.src = srcOf(item);
          win.setTimeout(resolve, 5000);
        });
      }

      // ---------- filters ----------

      function buildFilters() {
        track.textContent = '';
        track.appendChild(pill);
        filters.hidden = !o.filters || !cats.length;
        if (filters.hidden) return;

        const chips = [['', o.allLabel || __('All', 'teoraslider'), items.length]]
          .concat(cats.map((c) => [c, c, items.filter((item) => category(item) === c).length]));
        chips.forEach(([value, label, count]) => {
          const chip = make('button', 'tgg-chip');
          chip.type = 'button';
          chip.textContent = label;
          chip.setAttribute('aria-pressed', String(value === active));
          if (o.counts) {
            const n = make('span', 'tgg-count');
            n.textContent = count;
            chip.appendChild(n);
          }
          chip.addEventListener('click', () => setFilter(value, chip));
          track.appendChild(chip);
        });
        placePill(false);
      }

      function placePill(animate) {
        const chip = track.querySelector('[aria-pressed="true"]');
        if (!chip || filters.hidden) return;
        if (!animate) pill.style.transition = 'none';
        pill.style.width = `${chip.offsetWidth}px`;
        pill.style.transform = `translateX(${chip.offsetLeft}px)`;
        if (!animate) {
          void pill.offsetWidth;
          pill.style.transition = '';
        }
      }

      function setFilter(value, chip) {
        if (value === active) return;
        active = value;
        track.querySelectorAll('.tgg-chip').forEach((b) => b.setAttribute('aria-pressed', String(b === chip)));
        placePill(true);
        const left = chip.offsetLeft - filters.scrollLeft;
        if (left < 0 || left + chip.offsetWidth > filters.clientWidth) {
          filters.scrollTo({ left: chip.offsetLeft - 24, behavior: 'smooth' });
        }
        computePool();
        rebuildIfNeeded();
      }

      function computePool() {
        pool = items.map((_, i) => i).filter((i) => !active || category(items[i]) === active);
      }

      // ---------- grid ----------

      function pattern(count) {
        const out = [];
        let left = count;
        for (let r = 0; r < o.rows && left > 0; r++) {
          const k = Math.min(pickPerRow(o.perRow, out[r - 1]), left);
          out.push(k);
          left -= k;
        }
        return out;
      }

      function rebuildIfNeeded() {
        const key = [dataKey, active, o.rows, o.perRow, bp].join('|');
        if (key === gridKey) {
          sizeGrid();
          applyLayout();
          return;
        }
        gridKey = key;
        buildGrid();
      }

      function buildGrid() {
        generation++;
        grid.textContent = '';
        rows = [];
        cells = [];
        hovered = -1;
        root.classList.remove('tgg-soft');

        if (!pool.length) {
          const note = make('div', 'tgg-note');
          note.textContent = items.length ? 'No images in this category.' : 'Add images to the gallery.';
          grid.appendChild(note);
          grid.style.height = '';
          grid.style.removeProperty('--tgg-rows');
          return;
        }

        const shape = pattern(pool.length);
        // Photos shown the longest time ago come first, so a filter change or a resize
        // keeps rotating through everything.
        const chosen = pool.slice()
          .sort((a, b) => (lastShown.has(a) ? lastShown.get(a) : -1) - (lastShown.has(b) ? lastShown.get(b) : -1))
          .slice(0, sum(shape))
          .sort((a, b) => a - b);

        let n = 0;
        rows = shape.map((k) => {
          const rowEl = make('div', 'tgg-row');
          grid.appendChild(rowEl);
          const list = [];
          for (let j = 0; j < k; j++, n++) {
            const cell = makeCell(chosen[n], n);
            rowEl.appendChild(cell.el);
            list.push(cells.push(cell) - 1);
          }
          return { el: rowEl, cells: list };
        });

        randomize();
        sizeGrid();
        applyTiles();
        applyLayout();

        root.classList.add('tgg-enter');
        win.clearTimeout(enterTimer);
        enterTimer = win.setTimeout(() => root.classList.remove('tgg-enter'), 600 + cells.length * 35);
      }

      function makeCell(idx, i) {
        const cellEl = make('div', 'tgg-cell');
        cellEl.style.setProperty('--i', i);
        const tile = make('div', 'tgg-tile');
        const zoom = make('div', 'tgg-zoom');
        const open = make('span', 'tgg-open');
        open.innerHTML = ICON_EXPAND;
        const tag = make('span', 'tgg-tag');
        tile.append(zoom, open, tag);
        cellEl.appendChild(tile);
        const cell = { el: cellEl, tile, zoom, open, tag, idx: -1, rand: 1, changed: ticks };
        setImage(cell, idx, false);
        return cell;
      }

      function setImage(cell, idx, fade) {
        const item = items[idx];
        cell.idx = idx;
        lastShown.set(idx, ticks);

        const img = make('img', 'tgg-img');
        img.alt = item.title || '';
        img.draggable = false;
        img.decoding = 'async';
        if (item.srcset) global.Teora.setImage(img, item, el);
        else img.src = srcOf(item);
        learn(img, item);

        if (fade) {
          const old = Array.from(cell.zoom.children);
          img.style.opacity = '0';
          cell.zoom.appendChild(img);
          void img.offsetWidth;
          img.style.opacity = '';
          win.setTimeout(() => old.forEach((node) => node.remove()), 650);
        } else {
          cell.zoom.textContent = '';
          cell.zoom.appendChild(img);
        }
        labelCell(cell);
      }

      function labelCell(cell) {
        const item = items[cell.idx];
        if (!item) return;
        cell.tag.textContent = item.title || '';
        cell.tag.hidden = !o.showTitle || !item.title;
        cell.open.hidden = !o.viewer || !o.showIcon || editing;
        if (o.viewer && !editing) cell.tile.setAttribute('aria-label', item.title ? /* translators: %s: image title. */ sprintf(__('View %s', 'teoraslider'), item.title) : __('View image', 'teoraslider'));
      }

      function applyTiles() {
        cells.forEach((cell) => {
          if (o.viewer && !editing) {
            cell.tile.setAttribute('role', 'button');
            cell.tile.tabIndex = 0;
          } else {
            cell.tile.removeAttribute('role');
            cell.tile.removeAttribute('tabindex');
            cell.tile.removeAttribute('aria-label');
          }
          labelCell(cell);
        });
      }

      function randomize() {
        rowRand = rows.map(() => (rows.length > 1 ? rnd(0.85, 1.2) : 1));
        cells.forEach((cell) => {
          cell.rand = rnd(0.8, 1.25);
        });
      }

      function gridHeight() {
        return rows.length * o.rowHeight + Math.max(0, rows.length - 1) * o.gap;
      }

      function sizeGrid() {
        if (rows.length) grid.style.height = `${gridHeight()}px`;
      }

      // Track sizes in px (as fr), so the resting layout and the True shape layout
      // interpolate smoothly into each other.
      function applyLayout() {
        if (!rows.length) return;
        const W = grid.clientWidth || el.clientWidth || 1000;
        const H = gridHeight();
        const gap = o.gap;

        const availH = H - gap * (rows.length - 1);
        const rowSum = sum(rowRand);
        const rowPx = rowRand.map((r) => (availH * r) / rowSum);
        const colPx = rows.map((row) => {
          const weights = row.cells.map((ci) => Math.pow(clamp(aspect(cells[ci].idx), 0.5, 2.4), 0.8) * cells[ci].rand);
          const availW = W - gap * (row.cells.length - 1);
          const total = sum(weights);
          return weights.map((w) => (availW * w) / total);
        });

        if (hovered >= 0 && o.trueShape) trueShape(rowPx, colPx, W, availH);

        const fr = (list) => list.map((v) => `${Math.max(1, v).toFixed(2)}fr`).join(' ');
        grid.style.setProperty('--tgg-rows', fr(rowPx));
        rows.forEach((row, ri) => row.el.style.setProperty('--tgg-cols', fr(colPx[ri])));
      }

      // Give the hovered cell the proportions of its photo, as far as the row allows.
      // The grid keeps its height: other rows and cells give up the space.
      // The hovered cell only grows, never shrinks: its edges always move away
      // from the pointer, so the pointer can't end up over a neighbour or a gap.
      function trueShape(rowPx, colPx, W, availH) {
        const ri = rows.findIndex((row) => row.cells.includes(hovered));
        if (ri < 0) return;
        const row = rows[ri];
        const k = row.cells.length;
        const j = row.cells.indexOf(hovered);
        const a = aspect(cells[hovered].idx);
        const availW = W - o.gap * (k - 1);
        const R = rows.length;
        const base = rowPx[ri];

        let h = base;
        if (R > 1) {
          const minOther = (availH / R) * 0.55;
          const want = k === 1 ? availW / a : base * (a < 1 ? 1.35 : 1.12);
          h = clamp(want, base, Math.max(base, Math.min(base * 1.6, availH - (R - 1) * minOther)));
          const rest = availH - h;
          const others = sum(rowPx) - base;
          rowPx.forEach((v, r) => {
            rowPx[r] = r === ri ? h : (v / others) * rest;
          });
        }

        if (k > 1) {
          const minCol = Math.max(40, availW * 0.12);
          const cols = colPx[ri];
          // Always wider than at rest (wider still for landscape photos).
          const w = clamp(Math.max(a * h, cols[j] * 1.3), cols[j], Math.max(cols[j], availW - (k - 1) * minCol));
          const others = sum(cols) - cols[j];
          const rest = availW - w;
          cols.forEach((v, x) => {
            cols[x] = x === j ? w : (v / others) * rest;
          });
        }
      }

      // ---------- rotation ----------

      function paused() {
        return !o.shuffle || reduceMotion.matches || hovered >= 0 || pointerInside || viewer
          || !inView || doc.hidden || busy || !cells.length;
      }

      function restartTimer() {
        const key = `${o.shuffle}|${o.interval}`;
        if (key === timerKey) return;
        timerKey = key;
        win.clearInterval(timer);
        if (o.shuffle) timer = win.setInterval(tick, Math.max(1, o.interval) * 1000);
      }

      function tick() {
        if (paused()) return;
        ticks++;
        const onScreen = new Set(cells.map((cell) => cell.idx));
        const waiting = pool.filter((i) => !onScreen.has(i))
          .sort((a, b) => (lastShown.has(a) ? lastShown.get(a) : -1) - (lastShown.has(b) ? lastShown.get(b) : -1));
        const n = Math.min(Math.round(o.swap), waiting.length, cells.length);

        if (!n) {
          randomize();
          applyLayout();
          return;
        }

        // Swap the cells that changed the longest time ago.
        const targets = shuffled(cells).sort((a, b) => a.changed - b.changed).slice(0, n);
        const incoming = waiting.slice(0, n);
        const gen = generation;
        busy = true;
        Promise.all(incoming.map((idx) => preload(items[idx]))).then(() => {
          busy = false;
          if (destroyed || gen !== generation || hovered >= 0 || viewer) return;
          targets.forEach((cell, t) => {
            setImage(cell, incoming[t], true);
            cell.changed = ticks;
          });
          randomize();
          applyLayout();
        });
      }

      // ---------- hover ----------

      function setHover(i) {
        if (i === hovered) return;
        hovered = i;
        root.classList.toggle('tgg-soft', i >= 0 && o.focus !== 'none');
        cells.forEach((cell, k) => cell.el.classList.toggle('tgg-on', k === i));
        applyLayout();
      }

      const cellIndex = (target) => {
        const cellEl = target && target.closest ? target.closest('.tgg-cell') : null;
        return cellEl ? cells.findIndex((cell) => cell.el === cellEl) : -1;
      };

      // Only real pointer movement changes the hovered cell. While the layout
      // animates, cells slide under a still pointer and the browser reports it
      // over another cell; reacting to that makes neighbours take turns.
      // Gaps keep the current cell.
      let lastX = null;
      let lastY = null;
      const onPointer = (e) => {
        if (e.pointerType === 'touch') return;
        pointerInside = true;
        if (e.clientX === lastX && e.clientY === lastY) return;
        lastX = e.clientX;
        lastY = e.clientY;
        const i = cellIndex(e.target);
        if (i >= 0) setHover(i);
      };
      grid.addEventListener('pointerover', onPointer);
      grid.addEventListener('pointermove', onPointer);
      grid.addEventListener('pointerleave', () => {
        pointerInside = false;
        lastX = lastY = null;
        setHover(-1);
      });
      grid.addEventListener('focusin', (e) => {
        const i = cellIndex(e.target);
        if (i >= 0 && e.target.matches(':focus-visible')) setHover(i);
      });
      grid.addEventListener('focusout', (e) => {
        if (!pointerInside && !grid.contains(e.relatedTarget)) setHover(-1);
      });

      grid.addEventListener('click', (e) => {
        const i = cellIndex(e.target);
        if (i >= 0 && o.viewer && !editing) openViewer(cells[i].idx, cells[i].tile);
      });
      grid.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const i = cellIndex(e.target);
        if (i < 0 || !o.viewer || editing) return;
        e.preventDefault();
        openViewer(cells[i].idx, cells[i].tile);
      });

      // ---------- viewer ----------

      function openViewer(start, from) {
        if (viewer) return;
        const list = pool.slice();
        let pos = Math.max(0, list.indexOf(start));
        let current = null;

        const box = make('div', 'tgg-viewer');
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-label', __('Image viewer', 'teoraslider'));
        if (!o.captions) box.classList.add('tgg-v-nocap');

        const backdrop = make('div', 'tgg-v-backdrop');
        const stage = make('figure', 'tgg-v-stage');
        const img = make('img', 'tgg-v-img');
        img.draggable = false;
        const cap = make('figcaption', 'tgg-v-cap');
        const title = make('span', 'tgg-v-title');
        const meta = make('span', 'tgg-v-meta');
        cap.append(title, meta);
        cap.hidden = !o.captions;
        stage.append(img, cap);

        const button = (className, label, icon, onClick) => {
          const b = make('button', `tgg-vbtn ${className}`);
          b.type = 'button';
          b.setAttribute('aria-label', label);
          b.innerHTML = icon;
          b.addEventListener('click', onClick);
          return b;
        };
        const close = button('tgg-v-close', __('Close', 'teoraslider'), ICON_CLOSE, () => closeViewer());
        const prev = button('tgg-v-prev', __('Previous', 'teoraslider'), ICON_PREV, () => show(pos - 1));
        const next = button('tgg-v-next', __('Next', 'teoraslider'), ICON_NEXT, () => show(pos + 1));
        prev.hidden = next.hidden = list.length < 2;
        box.append(backdrop, stage, close, prev, next);

        function show(p) {
          pos = (p + list.length) % list.length;
          const item = items[list[pos]];
          const token = {};
          current = token;
          img.classList.remove('tgg-v-ready');
          title.textContent = item.title || '';
          title.hidden = !item.title;
          meta.textContent = [category(item), `${pos + 1} / ${list.length}`].filter(Boolean).join(' · ');

          const pre = new win.Image();
          const ready = () => {
            if (current !== token) return;
            img.src = item.url;
            img.alt = item.title || '';
            win.requestAnimationFrame(() => img.classList.add('tgg-v-ready'));
          };
          pre.onload = pre.onerror = ready;
          pre.src = item.url;
          if (pre.complete) ready();
        }

        // Swipe on touch screens; a swipe must not count as a click on the backdrop.
        let downX = null;
        let downY = 0;
        let swiped = false;
        box.addEventListener('pointerdown', (e) => {
          downX = e.clientX;
          downY = e.clientY;
          swiped = false;
        });
        box.addEventListener('pointerup', (e) => {
          if (downX === null) return;
          const dx = e.clientX - downX;
          const dy = e.clientY - downY;
          downX = null;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && list.length > 1) {
            swiped = true;
            show(pos + (dx < 0 ? 1 : -1));
          }
        });
        backdrop.addEventListener('click', () => {
          if (!swiped) closeViewer();
          swiped = false;
        });

        function onKey(e) {
          if (e.key === 'Escape') {
            e.preventDefault();
            closeViewer();
          } else if (e.key === 'ArrowLeft' && list.length > 1) {
            show(pos - 1);
          } else if (e.key === 'ArrowRight' && list.length > 1) {
            show(pos + 1);
          } else if (e.key === 'Tab') {
            // Keep the focus inside the viewer.
            const focusable = [close, prev, next].filter((b) => !b.hidden);
            const at = focusable.indexOf(doc.activeElement);
            e.preventDefault();
            focusable[(at + (e.shiftKey ? -1 : 1) + focusable.length) % focusable.length].focus();
          }
        }

        const html = doc.documentElement;
        const overflow = html.style.overflow;
        html.style.overflow = 'hidden';
        doc.addEventListener('keydown', onKey, true);
        doc.body.appendChild(box);
        show(pos);
        win.requestAnimationFrame(() => box.classList.add('tgg-v-in'));
        close.focus({ preventScroll: true });

        function closeViewer() {
          if (viewer !== handle) return;
          viewer = null;
          current = null;
          doc.removeEventListener('keydown', onKey, true);
          html.style.overflow = overflow;
          box.classList.remove('tgg-v-in');
          win.setTimeout(() => box.remove(), 260);
          if (from && from.isConnected) from.focus({ preventScroll: true });
        }

        const handle = { close: closeViewer };
        viewer = handle;
      }

      // ---------- config ----------

      function apply() {
        bp = global.Teora.breakpointOf(el, env);
        o = global.Teora.resolve(cfg, bp);
        o.rows = Math.max(1, Math.round(o.rows || 1));
        o.perRow = Math.max(1, Math.round(o.perRow || 1));

        items = (Array.isArray(o.images) ? o.images : []).filter((item) => item && item.url);
        const key = JSON.stringify(items.map((item) => [item.url, category(item)]));
        if (key !== dataKey) {
          dataKey = key;
          lastShown = new Map();
        }
        cats = [...new Set(items.map(category).filter(Boolean))];
        if (active && !cats.includes(active)) active = '';
        computePool();

        root.dataset.theme = o.theme === 'dark' ? 'dark' : 'light';
        root.dataset.focus = o.focus;
        root.style.setProperty('--tgg-gap', `${o.gap}px`);
        root.style.setProperty('--tgg-radius', `${o.radius}px`);

        buildFilters();
        rebuildIfNeeded();
        applyTiles();
        restartTimer();
      }

      apply();

      const ro = new win.ResizeObserver(() => {
        if (!el.isConnected) {
          destroy();
          return;
        }
        if (global.Teora.breakpointOf(el, env) !== bp) apply();
        else applyLayout();
        placePill(false);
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
        win.clearTimeout(enterTimer);
        ro.disconnect();
        win.removeEventListener('resize', onWinResize);
        if (io) io.disconnect();
        if (viewer) viewer.close();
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
