/*
 * Teora admin: copy buttons, delete confirmations and the instance editor
 * (controls on the left, live preview on the right). The controls are built
 * from the component's control list; every change goes straight to the
 * preview through the same runtime the site uses.
 */
(function ($) {
  'use strict';

  const { __, _n, sprintf } = wp.i18n;

  function copyText(text, btn) {
    const label = btn.textContent;
    const done = (ok) => {
      btn.textContent = ok ? __('Copied', 'teoraslider') : __('Error', 'teoraslider');
      setTimeout(() => (btn.textContent = label), 1400);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {}
    ta.remove();
    done(ok);
  }

  $(document).on('click', '[data-teora-copy]', function () {
    copyText(this.getAttribute('data-teora-copy'), this);
  });

  $(document).on('click', '[data-teora-confirm]', function (e) {
    if (!window.confirm(this.getAttribute('data-teora-confirm'))) e.preventDefault();
  });

  $(function () {
    const data = window.TeoraAdmin || {};
    if (data.editor && window.Teora) editor(data.editor);
  });

  // ---------- editor ----------

  function editor(ed) {
    const comp = ed.component;
    const BP_LABELS = { desktop: __('Desktop', 'teoraslider'), tablet: __('Tablet', 'teoraslider'), phone: __('Mobile', 'teoraslider') };
    // Controls are split into the tabs Content / Style / Advanced (like
    // Elementor) with titled groups; without tabs the panel is one list.
    const tabbed = Array.isArray(comp.tabs) && comp.tabs.length > 0;
    const sectionInfo = comp.sections || {};
    const tabOf = (c) => c.tab || comp.tabs[0][0];
    const WIDTHS = { desktop: 1280, tablet: 900, phone: 390 };

    const config = $.extend(true, {}, comp.defaults, ed.config);
    // A deep extend merges arrays item by item; saved lists replace the defaults instead.
    Object.keys(ed.config || {}).forEach((k) => {
      if (Array.isArray(ed.config[k])) config[k] = ed.config[k].map((item) => ({ ...item }));
    });
    let id = ed.id;
    let dirty = false;
    let slugTouched = !!ed.slug;
    // The slug the saved instance answers to: a shortcode only works once it is saved under it.
    let savedSlug = ed.id ? ed.slug : '';
    let mode = 'desktop';
    let bp = 'desktop';

    const $name = $('#teora-name').val(ed.name);
    const $slug = $('#teora-slug').val(ed.slug);
    const $code = $('#teora-shortcode');
    const $status = $('#teora-status');
    const $save = $('#teora-save');
    const panel = document.getElementById('teora-rows');
    const area = document.getElementById('teora-preview-area');
    const frame = document.getElementById('teora-frame');
    const stage = document.getElementById('teora-stage');
    const target = document.getElementById('teora-target');
    const info = document.getElementById('teora-preview-info');
    const updaters = [];

    const inst = window.Teora.mount(target, config, { preview: true });

    // ---------- identity / shortcode ----------

    const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

    function shortcode() {
      return `[${comp.shortcode} slug="${$slug.val() || 'slug'}"]`;
    }
    function updateCode() {
      $code.text(shortcode());
      $('#teora-crumb-name').text($name.val() || __('New instance', 'teoraslider'));
    }

    $name.on('input', () => {
      $name.removeClass('is-invalid');
      if (!slugTouched) $slug.val(slugify($name.val()));
      updateCode();
      markDirty();
    });
    $slug.on('input', () => {
      slugTouched = true;
      updateCode();
      markDirty();
    });
    $slug.on('change', () => {
      $slug.val(slugify($slug.val()));
      updateCode();
    });
    $('#teora-copy-code').on('click', function () {
      if (!id || !savedSlug || slugify($slug.val()) !== savedSlug) {
        // The shortcode would show nothing on the site until the instance is saved under this slug.
        if (!$name.val().trim()) requireName();
        else status(__('Save changes first: the shortcode works once the instance is saved.', 'teoraslider'), 'error');
        const btn = this;
        const label = btn.textContent;
        btn.textContent = __('Save first', 'teoraslider');
        setTimeout(() => (btn.textContent = label), 1800);
        return;
      }
      copyText(shortcode(), this);
    });

    // ---------- save ----------

    function status(text, kind) {
      $status.text(text).attr('data-kind', kind || '');
    }
    function markDirty() {
      dirty = true;
      status(__('Unsaved', 'teoraslider'), 'dirty');
    }

    function requireName() {
      $name.addClass('is-invalid').trigger('focus');
      status(__('Enter an internal name before saving.', 'teoraslider'), 'error');
    }

    function save() {
      if (!$name.val().trim()) {
        requireName();
        return;
      }
      $save.prop('disabled', true);
      status(__('Saving…', 'teoraslider'));
      $.post(ed.ajaxUrl, {
        action: 'teora_save',
        nonce: ed.nonce,
        component: comp.slug,
        id,
        name: $name.val(),
        slug: $slug.val(),
        config: JSON.stringify(config),
      })
        .done((res) => {
          if (!res || !res.success) {
            status((res && res.data && res.data.message) || __('Could not save', 'teoraslider'), 'error');
            return;
          }
          id = res.data.id;
          $name.val(res.data.name);
          $slug.val(res.data.slug);
          savedSlug = res.data.slug;
          slugTouched = true;
          updateCode();
          dirty = false;
          status(__('Saved', 'teoraslider'), 'ok');
          window.history.replaceState(null, '', res.data.editUrl);
        })
        .fail(() => status(__('Could not save', 'teoraslider'), 'error'))
        .always(() => $save.prop('disabled', false));
    }

    $save.on('click', save);
    $(document).on('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    });
    $(window).on('beforeunload', () => (dirty ? true : undefined));

    // ---------- controls ----------

    const get = (c) => (c.responsive ? config[c.key][bp] : config[c.key]);

    // Devices a list item is hidden on (its "Hide on" field, e.g. "tablet,phone").
    const hiddenOn = (item) => String((item && item.hide) || '').split(',').filter((d) => d in BP_LABELS);
    function hiddenBadge(item) {
      const on = hiddenOn(item);
      if (!on.length) return null;
      return el('span', 'teora-gallery-hidden', /* translators: %s: list of devices. */ sprintf(__('Hidden on %s', 'teoraslider'), on.map((d) => BP_LABELS[d]).join(', ')));
    }

    function set(c, v) {
      if (c.responsive) config[c.key] = { ...config[c.key], [bp]: v };
      else config[c.key] = v;
      changed();
    }

    function changed() {
      inst.update(config);
      refresh();
      markDirty();
    }

    function refresh() {
      updaters.forEach((fn) => fn());
    }

    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    }

    // Where the next row goes: the panel, or the current group of a tab.
    let host = panel;

    function row(c, stacked) {
      // With tabs every control sits under its label, toggles stay on one line.
      let kind = stacked ? 'teora-row teora-row-stack' : 'teora-row';
      if (tabbed) kind = c.type === 'toggle' ? 'teora-row teora-row-inline' : 'teora-row teora-row-stack';
      const r = el('div', kind);
      const l = el('div', 'teora-row-label');
      const text = el('span', 'teora-row-text', c.label);
      l.append(el('span', 'teora-row-dot'), text);
      // A list whose label repeats its group title does not need it twice.
      if (tabbed && c.type === 'gallery' && c.label === c.section) l.hidden = true;
      if (c.help && !tabbed) l.title = c.help;
      // A group that already names the device does not repeat it on each row.
      const groupShowsDevice = tabbed && (sectionInfo[c.section] || {}).meta === 'device';
      if (c.responsive && !groupShowsDevice) {
        const badge = el('span', 'teora-row-badge');
        l.appendChild(badge);
        updaters.push(() => { badge.textContent = BP_LABELS[bp]; });
      }
      if (c.show_if) {
        const [key, value] = c.show_if;
        updaters.push(() => { r.hidden = config[key] !== value; });
      }
      const ctl = el('div', 'teora-row-control');
      r.append(l, ctl);
      if (tabbed && c.help) r.appendChild(el('div', 'teora-row-help', c.help));
      host.appendChild(r);
      return ctl;
    }

    function segment(container, options, getValue, setValue) {
      const seg = el('div', 'teora-segment');
      const buttons = options.map(([value, text]) => {
        const b = el('button', 'teora-segment-btn', text);
        b.type = 'button';
        b.addEventListener('click', () => setValue(value));
        seg.appendChild(b);
        return [value, b];
      });
      container.appendChild(seg);
      return () => buttons.forEach(([value, b]) => b.classList.toggle('active', getValue() === value));
    }

    const build = {
      segment(c) {
        updaters.push(segment(row(c), c.options, () => get(c), (v) => set(c, v)));
      },

      toggle(c) {
        if (tabbed) {
          const ctl = row(c);
          const sw = el('input', 'teora-switch');
          sw.type = 'checkbox';
          sw.setAttribute('aria-label', c.label);
          sw.addEventListener('change', () => set(c, sw.checked));
          ctl.appendChild(sw);
          // The label text toggles it too.
          ctl.previousElementSibling.addEventListener('click', () => sw.click());
          updaters.push(() => { sw.checked = !!get(c); });
          return;
        }
        updaters.push(segment(row(c), [[true, __('On', 'teoraslider')], [false, __('Off', 'teoraslider')]], () => get(c), (v) => set(c, v)));
      },

      media(c) {
        const ctl = row(c);
        const thumb = el('button', 'teora-thumb');
        thumb.type = 'button';
        thumb.title = __('Choose from the media library', 'teoraslider');
        const clear = el('button', 'teora-btn', __('Remove', 'teoraslider'));
        clear.type = 'button';
        ctl.append(thumb, clear);

        let frameMedia = null;
        thumb.addEventListener('click', () => {
          if (!frameMedia) {
            frameMedia = wp.media({
              title: c.label,
              library: { type: c.media },
              button: { text: __('Use this file', 'teoraslider') },
              multiple: false,
            });
            frameMedia.on('select', () => {
              const file = frameMedia.state().get('selection').first().toJSON();
              set(c, file.url);
            });
          }
          frameMedia.open();
        });
        clear.addEventListener('click', () => set(c, ''));

        let shown = null;
        updaters.push(() => {
          const src = get(c);
          if (src === shown) return;
          shown = src;
          thumb.textContent = '';
          if (!src) {
            thumb.append(el('span', 'teora-thumb-empty', c.media === 'video' ? '+ .mp4' : '+ .jpeg / .png'));
          } else if (c.media === 'video') {
            const v = el('video');
            Object.assign(v, { src, muted: true, loop: true, autoplay: true, playsInline: true });
            thumb.appendChild(v);
          } else {
            const img = el('img');
            img.src = src;
            img.alt = '';
            thumb.appendChild(img);
          }
        });
      },

      range(c) {
        const ctl = row(c);
        const unit = c.unit || '';
        const num = el('input', 'teora-field teora-field-num');
        num.type = 'text';
        num.inputMode = 'decimal';
        const slider = el('input', 'teora-slider');
        Object.assign(slider, { type: 'range', min: c.min, max: c.max, step: c.step });
        ctl.append(num, slider);

        const clampV = (v) => Math.min(c.max, Math.max(c.min, v));
        num.addEventListener('change', () => {
          const v = parseFloat(num.value);
          set(c, Number.isFinite(v) ? clampV(v) : get(c));
        });
        slider.addEventListener('input', () => set(c, parseFloat(slider.value)));
        num.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') num.blur();
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            const step = c.step * (e.shiftKey ? 10 : 1) * (e.key === 'ArrowUp' ? 1 : -1);
            set(c, clampV(+(get(c) + step).toFixed(4)));
          }
        });

        updaters.push(() => {
          const v = get(c);
          if (document.activeElement !== num) num.value = `${+(+v).toFixed(2)}${unit}`;
          slider.value = v;
          const p = ((Math.min(v, c.max) - c.min) / (c.max - c.min)) * 100;
          slider.style.setProperty('--p', `${p}%`);
        });
      },

      color(c) {
        const ctl = row(c);
        const wrap = el('label', 'teora-field teora-field-color');
        const swatch = el('span', 'teora-swatch');
        const picker = el('input');
        picker.type = 'color';
        const hex = el('input', 'teora-hex');
        hex.type = 'text';
        hex.maxLength = 7;
        swatch.appendChild(picker);
        wrap.append(swatch, hex);
        // Controls marked "empty" accept no color (transparent).
        let clear = null;
        if (c.empty) {
          hex.placeholder = __('None', 'teoraslider');
          clear = el('button', 'teora-btn-link teora-color-clear', __('Clear', 'teoraslider'));
          clear.type = 'button';
          clear.addEventListener('click', (e) => {
            e.preventDefault();
            set(c, '');
          });
          wrap.appendChild(clear);
        }
        ctl.appendChild(wrap);

        picker.addEventListener('input', () => set(c, picker.value.toUpperCase()));
        hex.addEventListener('change', () => {
          const raw = hex.value.trim();
          if (!raw && c.empty) return set(c, '');
          const v = raw.replace(/^#?/, '#');
          if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) set(c, v.toUpperCase());
          else refresh();
        });

        updaters.push(() => {
          const v = get(c) || '';
          swatch.classList.toggle('is-empty', !v);
          swatch.style.background = v;
          if (document.activeElement !== hex) hex.value = v.replace('#', '');
          if (v.length === 7) picker.value = v;
          if (clear) clear.hidden = !v;
        });
      },

      text(c, type = 'text') {
        const ctl = row(c);
        const input = el('input', 'teora-field teora-field-text');
        input.type = type;
        input.placeholder = c.placeholder || c.default || (type === 'url' ? 'https://' : '');
        input.addEventListener('input', () => set(c, input.value));
        ctl.appendChild(input);
        updaters.push(() => {
          if (document.activeElement !== input) input.value = get(c);
        });
      },

      url(c) {
        build.text(c, 'url');
      },

      textarea(c) {
        const ctl = row(c, true);
        const input = el('textarea', 'teora-field teora-field-textarea');
        input.rows = 4;
        input.placeholder = c.placeholder || '';
        input.addEventListener('input', () => set(c, input.value));
        ctl.appendChild(input);
        updaters.push(() => {
          if (document.activeElement !== input) input.value = get(c);
        });
      },

      // Grid of images, like the media gallery of other plugins: move and
      // remove on hover, click one to edit its fields (c.fields) below.
      // Typing only updates the value; the grid is rebuilt when items are
      // added, removed or moved.
      gallery(c) {
        const ctl = row(c, true);
        // 'list': one row per image (handle, image, name, Edit), sorted by dragging.
        const list = c.display === 'list';
        const grid = el('div', list ? `teora-gallery-list${c.thumb_fit === 'cover' ? ' is-cover' : ''}` : 'teora-gallery-tiles');
        const edit = el('div', 'teora-gallery-edit');

        const add = el('button', list ? 'teora-gallery-add teora-gallery-add-row' : 'teora-gallery-add');
        add.type = 'button';
        add.title = __('Add images from the media library', 'teoraslider');
        add.append(el('b', null, '+'), el('span', null, list ? (c.add_label || __('Add', 'teoraslider')) : __('Add', 'teoraslider')));
        ctl.classList.add('is-list');
        if (list) ctl.append(grid, add);
        else ctl.append(grid, edit);

        let rendered = null;
        let selected = -1;
        let labels = [];
        let tags = [];
        let dragFrom = -1;
        let focusHandle = -1;
        const items = () => get(c) || [];
        const commit = (next, rebuild) => {
          if (!rebuild) rendered = next;
          set(c, next);
        };

        const fromMedia = (file) => {
          const item = {
            url: file.url,
            thumb: (file.sizes && file.sizes.large && file.sizes.large.url) || '',
            w: file.width || 0,
            h: file.height || 0,
            id: file.id || 0,
          };
          c.fields.forEach((f) => {
            item[f.key] = f.type === 'select' ? (f.default || f.options[0][0]) : '';
          });
          if ('title' in item) item.title = file.title || '';
          return item;
        };
        const fieldNames = c.fields.map((f) => f.label.toLowerCase()).join(', ').replace(/, ([^,]*)$/, (m, last) => ` ${__('and', 'teoraslider')} ${last}`);
        // Name of a list item for labels: its title or "item N".
        /* translators: %d: position of the item in the list. */
        const itemName = (item, i) => item.title || sprintf(__('item %d', 'teoraslider'), i + 1);

        let addFrame = null;
        add.addEventListener('click', () => {
          if (!addFrame) {
            addFrame = wp.media({
              title: c.label,
              library: { type: 'image' },
              button: { text: __('Add to the gallery', 'teoraslider') },
              multiple: 'add',
            });
            addFrame.on('select', () => {
              const picked = addFrame.state().get('selection').toJSON().map(fromMedia);
              commit(items().concat(picked), true);
            });
          }
          addFrame.open();
        });

        function replace(i) {
          const frameMedia = wp.media({
            title: __('Change image', 'teoraslider'),
            library: { type: 'image' },
            button: { text: __('Use this image', 'teoraslider') },
            multiple: false,
          });
          frameMedia.on('select', () => {
            const file = fromMedia(frameMedia.state().get('selection').first().toJSON());
            const next = items().slice();
            next[i] = { ...next[i], url: file.url, thumb: file.thumb, w: file.w, h: file.h };
            commit(next, true);
          });
          frameMedia.open();
        }

        // Moves item `from` in front of the item now at `to` (to = length: last).
        function reorder(from, to) {
          const next = items().slice();
          const keep = selected >= 0 ? next[selected] : null;
          const [item] = next.splice(from, 1);
          next.splice(to > from ? to - 1 : to, 0, item);
          selected = keep ? next.indexOf(keep) : -1;
          commit(next, true);
        }

        function move(i, by) {
          const j = i + by;
          if (j < 0 || j >= items().length) return;
          focusHandle = list ? j : -1;
          reorder(i, by > 0 ? j + 1 : j);
        }

        function remove(i) {
          if (selected === i) selected = -1;
          else if (selected > i) selected--;
          commit(items().filter((_, k) => k !== i), true);
        }

        function select(i) {
          selected = selected === i ? -1 : i;
          render();
          const first = ctl.querySelector('.teora-gallery-edit input, .teora-gallery-edit select, .teora-gallery-edit button');
          if (selected >= 0 && first) first.focus();
        }

        // Image field: a small thumbnail that opens the media library.
        function imageInput(i, f) {
          const wrap = el('div', 'teora-gallery-field');
          const box = el('div', 'teora-gallery-image');
          const thumb = el('button', 'teora-thumb');
          thumb.type = 'button';
          thumb.title = __('Choose from the media library', 'teoraslider');
          const clear = el('button', 'teora-btn', __('Remove', 'teoraslider'));
          clear.type = 'button';
          const show = () => {
            const src = items()[i][f.key] || '';
            thumb.textContent = '';
            if (src) {
              const img = el('img');
              img.src = src;
              img.alt = '';
              thumb.appendChild(img);
            } else {
              thumb.appendChild(el('span', 'teora-thumb-empty', f.placeholder || '+ .jpeg / .png'));
            }
            clear.hidden = !src;
          };
          const setImage = (url) => {
            const next = items().slice();
            next[i] = { ...next[i], [f.key]: url };
            commit(next, false);
            show();
          };
          thumb.addEventListener('click', () => {
            const frameMedia = wp.media({
              title: f.label,
              library: { type: 'image' },
              button: { text: __('Use this image', 'teoraslider') },
              multiple: false,
            });
            frameMedia.on('select', () => {
              const file = frameMedia.state().get('selection').first().toJSON();
              setImage((file.sizes && file.sizes.medium && file.sizes.medium.url) || file.url);
            });
            frameMedia.open();
          });
          clear.addEventListener('click', () => setImage(''));
          show();
          box.append(thumb, clear);
          wrap.append(el('span', null, f.label), box);
          return wrap;
        }

        // Optional color: empty means "use the component's color".
        function colorInput(i, f) {
          const wrap = el('div', 'teora-gallery-field');
          const box = el('label', 'teora-field teora-field-color');
          const swatch = el('span', 'teora-swatch');
          const picker = el('input');
          picker.type = 'color';
          picker.setAttribute('aria-label', f.label);
          const hex = el('input', 'teora-hex');
          hex.type = 'text';
          hex.maxLength = 7;
          hex.placeholder = __('Default', 'teoraslider');
          hex.setAttribute('aria-label', f.label);
          const clear = el('button', 'teora-btn-link teora-color-clear', __('Clear', 'teoraslider'));
          clear.type = 'button';
          swatch.appendChild(picker);
          box.append(swatch, hex, clear);
          const show = (v) => {
            swatch.classList.toggle('is-empty', !v);
            swatch.style.background = v || '';
            if (document.activeElement !== hex) hex.value = v ? v.replace('#', '') : '';
            if (v && v.length === 7) picker.value = v;
            clear.hidden = !v;
          };
          const save = (v) => {
            const next = items().slice();
            next[i] = { ...next[i], [f.key]: v };
            show(v);
            commit(next, false);
          };
          picker.addEventListener('input', () => save(picker.value.toUpperCase()));
          hex.addEventListener('change', () => {
            const raw = hex.value.trim();
            if (!raw) return save('');
            const v = raw.replace(/^#?/, '#');
            if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) save(v.toUpperCase());
            else show(items()[i][f.key] || '');
          });
          clear.addEventListener('click', () => save(''));
          show(items()[i][f.key] || '');
          wrap.append(el('span', null, f.label), box);
          return wrap;
        }

        // "Hide on": one button per device; pressed = hidden there.
        function devicesInput(i, f) {
          const wrap = el('div', 'teora-gallery-field');
          const seg = el('div', 'teora-devices');
          Object.keys(BP_LABELS).forEach((d) => {
            const b = el('button', 'teora-devices-btn', BP_LABELS[d]);
            b.type = 'button';
            const on = hiddenOn(items()[i]).includes(d);
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            b.addEventListener('click', () => {
              const now = hiddenOn(items()[i]);
              const hide = Object.keys(BP_LABELS).filter((k) => (k === d ? !now.includes(k) : now.includes(k)));
              const next = items().slice();
              next[i] = { ...next[i], [f.key]: hide.join(',') };
              commit(next, true);
            });
            seg.appendChild(b);
          });
          wrap.append(el('span', null, f.label), seg);
          return wrap;
        }

        function input(i, f) {
          if (f.type === 'devices') return devicesInput(i, f);
          if (f.type === 'image') return imageInput(i, f);
          if (f.type === 'color') return colorInput(i, f);
          const wrap = el('label', 'teora-gallery-field');
          let field;
          if (f.type === 'select') {
            field = el('select', 'teora-field');
            f.options.forEach(([value, text]) => {
              const opt = el('option', null, text);
              opt.value = value;
              field.appendChild(opt);
            });
            field.value = items()[i][f.key] || f.default || f.options[0][0];
          } else {
            field = el('input', 'teora-field teora-field-text');
            field.type = f.type === 'url' ? 'url' : 'text';
            field.placeholder = f.type === 'url' ? 'https://' : f.label;
            field.value = items()[i][f.key] || '';
          }
          field.addEventListener(f.type === 'select' ? 'change' : 'input', () => {
            const next = items().slice();
            next[i] = { ...next[i], [f.key]: field.value };
            if (f.key === (list ? 'title' : 'category') && labels[i]) {
              labels[i].textContent = field.value || (list ? __('Untitled', 'teoraslider') : '');
            }
            if (list && f.key === 'category' && tags[i]) tags[i].textContent = field.value;
            commit(next, false);
          });
          wrap.append(el('span', null, f.label), field);
          return wrap;
        }

        function iconButton(text, title, onClick, className) {
          const b = el('button', `teora-gallery-act${className ? ` ${className}` : ''}`, text);
          b.type = 'button';
          b.title = title;
          b.addEventListener('click', onClick);
          return b;
        }

        // Fields of the selected image plus its buttons.
        function editor(i) {
          const acts = el('div', 'teora-gallery-edit-acts');
          const change = el('button', 'teora-btn', __('Change image', 'teoraslider'));
          change.type = 'button';
          change.addEventListener('click', () => replace(i));
          acts.appendChild(change);
          if (list) {
            const del = el('button', 'teora-btn teora-btn-danger', __('Delete', 'teoraslider'));
            del.type = 'button';
            del.addEventListener('click', () => remove(i));
            acts.appendChild(del);
          }
          const done = el('button', 'teora-btn', __('Done', 'teoraslider'));
          done.type = 'button';
          done.addEventListener('click', () => select(i));
          acts.appendChild(done);
          return [...c.fields.map((f) => input(i, f)), acts];
        }

        function clearDrop() {
          grid.querySelectorAll('[data-drop]').forEach((n) => delete n.dataset.drop);
        }

        function renderList() {
          grid.textContent = '';
          tags = [];
          const handles = [];
          labels = rendered.map((item, i) => {
            const li = el('div', `teora-gallery-item${i === selected ? ' is-selected' : ''}`);

            // Drag by the handle; with the keyboard, ↑ ↓ on the handle.
            const handle = el('button', 'teora-gallery-handle');
            handle.type = 'button';
            handle.title = __('Drag to reorder (or ↑ ↓)', 'teoraslider');
            /* translators: %s: item name. */
            handle.setAttribute('aria-label', sprintf(__('Move %s', 'teoraslider'), itemName(item, i)));
            handle.addEventListener('pointerdown', () => { li.draggable = true; });
            handle.addEventListener('pointerup', () => { li.draggable = false; });
            handle.addEventListener('keydown', (e) => {
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                move(i, e.key === 'ArrowUp' ? -1 : 1);
              }
            });
            handles.push(handle);

            li.addEventListener('dragstart', (e) => {
              dragFrom = i;
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', String(i));
              li.classList.add('is-dragging');
            });
            li.addEventListener('dragend', () => {
              li.draggable = false;
              li.classList.remove('is-dragging');
              dragFrom = -1;
              clearDrop();
            });
            li.addEventListener('dragover', (e) => {
              if (dragFrom < 0) return;
              e.preventDefault();
              const r = li.getBoundingClientRect();
              const where = e.clientY > r.top + r.height / 2 ? 'after' : 'before';
              if (li.dataset.drop !== where) {
                clearDrop();
                li.dataset.drop = where;
              }
            });
            li.addEventListener('drop', (e) => {
              e.preventDefault();
              const to = i + (li.dataset.drop === 'after' ? 1 : 0);
              const from = dragFrom;
              clearDrop();
              dragFrom = -1;
              if (from >= 0 && to !== from && to !== from + 1) reorder(from, to);
            });

            const pick = el('button', 'teora-gallery-row-pick');
            pick.type = 'button';
            pick.title = __('Edit', 'teoraslider');
            const logo = el('span', 'teora-gallery-logo');
            const img = el('img');
            img.src = item.thumb || item.url;
            img.alt = '';
            img.draggable = false;
            logo.appendChild(img);
            const name = el('span', 'teora-gallery-name', item.title || __('Untitled', 'teoraslider'));
            const text = el('span', 'teora-gallery-text');
            text.appendChild(name);
            // Items with a category (filters, card tags) show it under the name.
            if ('category' in item) {
              tags[i] = el('span', 'teora-gallery-tag', item.category || '');
              text.appendChild(tags[i]);
            }
            const hidden = hiddenBadge(item);
            if (hidden) text.appendChild(hidden);
            pick.append(logo, text);
            pick.addEventListener('click', () => select(i));

            const editBtn = el('button', 'teora-gallery-editbtn', i === selected ? __('Close', 'teoraslider') : __('Edit', 'teoraslider'));
            editBtn.type = 'button';
            editBtn.addEventListener('click', () => select(i));

            // Always visible, so items can be removed without opening them.
            const delBtn = el('button', 'teora-gallery-delbtn');
            delBtn.type = 'button';
            delBtn.title = __('Delete', 'teoraslider');
            /* translators: %s: item name. */
            delBtn.setAttribute('aria-label', sprintf(__('Delete %s', 'teoraslider'), itemName(item, i)));
            delBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
            delBtn.addEventListener('click', () => remove(i));

            li.append(handle, pick, editBtn, delBtn);
            grid.appendChild(li);
            if (i === selected) {
              const box = el('div', 'teora-gallery-edit');
              box.append(...editor(i));
              grid.appendChild(box);
            }
            return name;
          });
          if (!rendered.length) grid.appendChild(el('div', 'teora-gallery-hint', __('No items yet.', 'teoraslider')));
          if (focusHandle >= 0 && handles[focusHandle]) handles[focusHandle].focus();
          focusHandle = -1;
        }

        function render() {
          rendered = items();
          if (selected >= rendered.length) selected = -1;
          if (list) {
            renderList();
            return;
          }
          grid.textContent = '';
          labels = rendered.map((item, i) => {
            const tile = el('div', `teora-gallery-tile${i === selected ? ' is-selected' : ''}`);
            const pick = el('button', 'teora-gallery-pick');
            pick.type = 'button';
            /* translators: %s: item name or the list of its fields. */
            pick.title = sprintf(__('Edit %s', 'teoraslider'), item.title || fieldNames);
            const img = el('img');
            img.src = item.thumb || item.url;
            img.alt = '';
            pick.appendChild(img);
            pick.addEventListener('click', () => select(i));

            const chip = el('span', 'teora-gallery-cat', item.category || '');
            const acts = el('div', 'teora-gallery-acts');
            const up = iconButton('↑', __('Move up', 'teoraslider'), () => move(i, -1));
            const down = iconButton('↓', __('Move down', 'teoraslider'), () => move(i, 1));
            up.disabled = i === 0;
            down.disabled = i === rendered.length - 1;
            acts.append(up, down, iconButton('✕', __('Delete', 'teoraslider'), () => remove(i), 'teora-gallery-act-del'));

            const hidden = hiddenBadge(item);
            if (hidden) tile.classList.add('is-hidden-somewhere');
            tile.append(pick, chip, acts);
            if (hidden) tile.appendChild(hidden);
            grid.appendChild(tile);
            return chip;
          });
          grid.appendChild(add);

          edit.textContent = '';
          if (selected < 0) {
            edit.appendChild(el('div', 'teora-gallery-hint', rendered.length
              ? /* translators: %s: list of the photo's fields. */ sprintf(__('Click a photo to edit its %s.', 'teoraslider'), fieldNames)
              : __('No images yet.', 'teoraslider')));
            return;
          }
          edit.append(...editor(selected));
        }

        updaters.push(() => {
          if (items() !== rendered) render();
        });
      },
    };

    // ---------- tabs and groups ----------

    const tabs = {};
    let activeTab = null;
    const TAB_KEY = `teora-tab-${comp.slug}`;

    function showTab(key) {
      activeTab = key;
      Object.keys(tabs).forEach((k) => {
        const on = k === key;
        tabs[k].btn.classList.toggle('active', on);
        tabs[k].btn.setAttribute('aria-selected', on ? 'true' : 'false');
        tabs[k].btn.tabIndex = on ? 0 : -1;
        tabs[k].pane.hidden = !on;
      });
      try {
        window.sessionStorage.setItem(TAB_KEY, key);
      } catch (_) {}
    }

    if (tabbed) {
      const bar = el('div', 'teora-tabs');
      bar.setAttribute('role', 'tablist');
      comp.tabs.forEach(([key, label]) => {
        const btn = el('button', 'teora-tab', label);
        btn.type = 'button';
        btn.id = `teora-tab-${key}`;
        btn.setAttribute('role', 'tab');
        btn.addEventListener('click', () => showTab(key));
        const pane = el('div', 'teora-tabpane');
        pane.setAttribute('role', 'tabpanel');
        pane.setAttribute('aria-labelledby', btn.id);
        bar.appendChild(btn);
        panel.appendChild(pane);
        tabs[key] = { btn, pane, label };
      });
      // Arrow keys move between tabs.
      bar.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        const keys = comp.tabs.map((t) => t[0]);
        const k = keys[(keys.indexOf(activeTab) + (e.key === 'ArrowRight' ? 1 : keys.length - 1)) % keys.length];
        showTab(k);
        tabs[k].btn.focus();
      });
      panel.parentNode.querySelector('.teora-panel-head').replaceWith(bar);
      panel.classList.add('teora-rows-tabbed');
    }

    // A titled block inside a tab; returns the element its rows go into.
    function group(name, pane, tabLabel) {
      const info = sectionInfo[name] || {};
      const g = el(info.collapsed ? 'details' : 'div', 'teora-group');
      const title = name !== tabLabel || info.collapsed;
      if (title) {
        const head = el(info.collapsed ? 'summary' : 'div', 'teora-group-head');
        head.appendChild(el('span', 'teora-group-title', name));
        if (info.meta) {
          const meta = el('span', 'teora-group-meta');
          head.appendChild(meta);
          if (info.meta === 'device') {
            updaters.push(() => { meta.textContent = BP_LABELS[bp]; });
          } else if (info.meta === 'count') {
            const list = comp.controls.find((x) => x.section === name && x.type === 'gallery');
            updaters.push(() => {
              const n = list ? (get(list) || []).length : 0;
              /* translators: %d: number of items. */
              meta.textContent = sprintf(_n('%d item', '%d items', n, 'teoraslider'), n);
            });
          }
        }
        g.appendChild(head);
      }
      if (info.desc) g.appendChild(el('p', 'teora-group-desc', info.desc));
      const body = el('div', 'teora-group-body');
      g.appendChild(body);
      pane.appendChild(g);
      return body;
    }

    let section = null;
    let tab = null;
    comp.controls.forEach((c) => {
      if (tabbed && tabOf(c) !== tab) {
        tab = tabOf(c);
        section = null;
      }
      if (c.section && c.section !== section) {
        section = c.section;
        if (tabbed) {
          host = group(section, tabs[tab].pane, tabs[tab].label);
        } else {
          panel.appendChild(el('div', 'teora-section', section));
        }
      } else if (tabbed && section === null) {
        host = group('', tabs[tab].pane, '');
      }
      build[c.type](c);
    });

    if (tabbed) {
      let saved = null;
      try {
        saved = window.sessionStorage.getItem(TAB_KEY);
      } catch (_) {}
      showTab(tabs[saved] ? saved : comp.tabs[0][0]);
      $('#teora-reset').text(__('Reset this tab', 'teoraslider')).addClass('teora-btn-link');
    }

    const clone = (v) => JSON.parse(JSON.stringify(v));
    $('#teora-reset').on('click', () => {
      if (tabbed) {
        comp.controls.filter((c) => tabOf(c) === activeTab).forEach((c) => {
          config[c.key] = clone(comp.defaults[c.key]);
        });
      } else {
        Object.keys(config).forEach((k) => delete config[k]);
        $.extend(true, config, comp.defaults);
      }
      changed();
    });

    // ---------- preview ----------
    // The stage keeps the real width of each device and is scaled down to fit,
    // so breakpoints and the mask size look exactly like on the site.

    function layout() {
      const w = WIDTHS[mode];
      const cs = getComputedStyle(area);
      const avail = area.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const scale = Math.min(1, avail / w);
      stage.style.width = `${w}px`;
      stage.style.transform = `scale(${scale})`;
      frame.style.width = `${w * scale}px`;
      frame.style.height = `${stage.offsetHeight * scale}px`;

      const next = window.Teora.breakpoint(target.clientWidth);
      info.textContent = `${BP_LABELS[next]} · ${w}px${scale < 1 ? ` · ${/* translators: %d: zoom percentage. */ sprintf(__('shown at %d%%', 'teoraslider'), Math.round(scale * 100))}` : ''}`;
      if (next !== bp) {
        bp = next;
        refresh();
      }
    }

    updaters.push(segment(
      document.getElementById('teora-preview-mode'),
      [['desktop', BP_LABELS.desktop], ['tablet', BP_LABELS.tablet], ['phone', BP_LABELS.phone]],
      () => mode,
      (v) => {
        mode = v;
        layout();
        refresh();
      }
    ));

    // The preview area grows with the stage, so lay out on the next frame
    // instead of inside the observer (avoids a resize loop).
    const ro = new ResizeObserver(() => window.requestAnimationFrame(layout));
    ro.observe(area);
    ro.observe(stage);

    // Advanced › Visibility: the preview stays visible but says it is hidden on this device.
    const hiddenNote = el('div', 'teora-preview-hidden');
    frame.appendChild(hiddenNote);
    updaters.push(() => {
      const hidden = !!config[`hide${bp.charAt(0).toUpperCase()}${bp.slice(1)}`];
      frame.classList.toggle('is-device-hidden', hidden);
      hiddenNote.textContent = hidden ? /* translators: %s: device name. */ sprintf(__('Hidden on %s · Advanced tab', 'teoraslider'), BP_LABELS[bp]) : '';
    });

    updateCode();
    layout();
    refresh();
    if (!id) status(__('New · unsaved', 'teoraslider'), 'dirty');
  }
})(jQuery);
