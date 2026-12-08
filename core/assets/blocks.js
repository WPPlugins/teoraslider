/*
 * Gutenberg blocks: one "teora/<slug>" block per component, with its controls
 * in the sidebar and a live preview in the canvas. Written with
 * wp.element.createElement so the plugin needs no build step.
 */
(function (wp, data, Teora) {
  'use strict';

  if (!wp || !data || !Teora) return;

  const { __, sprintf } = wp.i18n;

  const { createElement: h, Fragment, useRef, useEffect } = wp.element;
  const { registerBlockType } = wp.blocks;
  const { InspectorControls, InspectorAdvancedControls, MediaUpload, MediaUploadCheck, useBlockProps } = wp.blockEditor;
  const { PanelBody, RangeControl, SelectControl, ToggleControl, TextControl, TextareaControl, ColorPicker, BaseControl, Button } = wp.components;

  const BREAKPOINTS = [['desktop', __('Desktop', 'teoraslider')], ['tablet', __('Tablet', 'teoraslider')], ['phone', __('Mobile', 'teoraslider')]];

  // "Hide on" of a list item: one pressed button per device it is hidden on.
  function devicesField(f, value, onChange) {
    const on = String(value || '').split(',').filter(Boolean);
    return h(BaseControl, { key: f.key, label: f.label, id: `teora-${f.key}`, __nextHasNoMarginBottom: true },
      h('div', { className: 'teora-block-devices' },
        BREAKPOINTS.map(([bp, label]) => h(Button, {
          key: bp,
          size: 'small',
          variant: 'secondary',
          isPressed: on.includes(bp),
          onClick: () => onChange(BREAKPOINTS.map(([k]) => k)
            .filter((k) => (k === bp ? !on.includes(k) : on.includes(k))).join(',')),
        }, label))));
  }

  function Preview({ slug, config }) {
    const ref = useRef(null);
    const inst = useRef(null);

    useEffect(() => {
      const el = ref.current;
      inst.current = Teora.mount(el, config, { editor: true });
      return () => {
        Teora.unmount(el);
        inst.current = null;
      };
    }, []);

    useEffect(() => {
      if (inst.current) inst.current.update(config);
    }, [config]);

    return h('div', { ref, className: `teora-component teora-${slug}`, 'data-teora': slug });
  }

  function field(c, label, value, onChange) {
    switch (c.type) {
      case 'segment':
        return h(SelectControl, {
          label,
          value,
          options: c.options.map(([v, l]) => ({ value: v, label: l })),
          onChange,
        });

      case 'toggle':
        return h(ToggleControl, { label, checked: !!value, onChange });

      case 'range':
        return h(RangeControl, {
          label: c.unit ? `${label} (${c.unit})` : label,
          help: c.help,
          value,
          min: c.min,
          max: c.max,
          step: c.step,
          onChange: (v) => onChange(v === undefined || v === null ? c.min : v),
        });

      case 'color':
        return h(BaseControl, { label, id: `teora-${c.key}` },
          h(ColorPicker, {
            color: value,
            enableAlpha: false,
            onChange: (v) => onChange(String(typeof v === 'string' ? v : v.hex).toUpperCase()),
          }),
          // Controls marked "empty" accept no color (transparent).
          c.empty && value ? h(Button, { variant: 'link', isDestructive: true, onClick: () => onChange('') }, __('Clear', 'teoraslider')) : null);

      case 'text':
        return h(TextControl, { label, help: c.help, placeholder: c.placeholder, value, onChange });

      case 'url':
        return h(TextControl, { label, help: c.help, type: 'url', placeholder: c.placeholder || 'https://', value, onChange });

      case 'textarea':
        return h(TextareaControl, { label, help: c.help, placeholder: c.placeholder, value, onChange });

      case 'media':
        return h(BaseControl, { label, id: `teora-${c.key}` },
          h(MediaUploadCheck, null,
            h(MediaUpload, {
              allowedTypes: [c.media],
              onSelect: (m) => onChange(m.url),
              render: ({ open }) => h('div', { className: 'teora-block-media' },
                value ? (c.media === 'video'
                  ? h('video', { src: value, muted: true, loop: true, autoPlay: true, playsInline: true })
                  : h('img', { src: value, alt: '' })) : null,
                h('div', { className: 'teora-block-media-actions' },
                  h(Button, { variant: 'secondary', onClick: open }, value ? __('Change', 'teoraslider') : __('Select', 'teoraslider')),
                  value ? h(Button, { variant: 'link', isDestructive: true, onClick: () => onChange('') }, __('Remove', 'teoraslider')) : null)),
            })));

      case 'gallery':
        return h(BaseControl, { label, id: `teora-${c.key}` }, galleryField(c, value || [], onChange));
    }
    return null;
  }

  function fromMedia(c, m) {
    const item = {
      url: m.url,
      thumb: (m.sizes && m.sizes.large && m.sizes.large.url) || '',
      w: m.width || 0,
      h: m.height || 0,
      id: m.id || 0,
    };
    c.fields.forEach((f) => {
      item[f.key] = f.type === 'select' ? (f.default || f.options[0][0]) : '';
    });
    if ('title' in item) item.title = m.title || '';
    return item;
  }

  // List of images, each with the fields of the control (c.fields).
  function galleryField(c, items, onChange) {
    const edit = (i, patch) => onChange(items.map((item, k) => (k === i ? { ...item, ...patch } : item)));
    const move = (i, by) => {
      const next = items.slice();
      [next[i], next[i + by]] = [next[i + by], next[i]];
      onChange(next);
    };

    return h('div', { className: 'teora-block-gallery' },
      items.map((item, i) => h('div', { key: `${i}-${item.url}`, className: 'teora-block-gallery-item' },
        h('img', { src: item.thumb || item.url, alt: '' }),
        h('div', { className: 'teora-block-gallery-fields' },
          c.fields.map((f) => {
            if (f.type === 'image') {
              return h(MediaUploadCheck, { key: f.key },
                h(MediaUpload, {
                  allowedTypes: ['image'],
                  onSelect: (m) => edit(i, { [f.key]: (m.sizes && m.sizes.medium && m.sizes.medium.url) || m.url }),
                  render: ({ open }) => h('div', { className: 'teora-block-media-actions' },
                    item[f.key] ? h('img', { src: item[f.key], alt: '', className: 'teora-block-gallery-ref' }) : null,
                    h(Button, { size: 'small', variant: 'secondary', onClick: open }, item[f.key] ? /* translators: %s: field name. */ sprintf(__('Change %s', 'teoraslider'), f.label.toLowerCase()) : f.label),
                    item[f.key] ? h(Button, { size: 'small', variant: 'link', isDestructive: true, onClick: () => edit(i, { [f.key]: '' }) }, __('Remove', 'teoraslider')) : null),
                }));
            }
            if (f.type === 'devices') {
              return devicesField(f, item[f.key], (v) => edit(i, { [f.key]: v }));
            }
            if (f.type === 'color') {
              return h(TextControl, {
                key: f.key,
                label: f.label,
                placeholder: '#RRGGBB',
                value: item[f.key] || '',
                onChange: (v) => edit(i, { [f.key]: v.trim() }),
                __nextHasNoMarginBottom: true,
              });
            }
            return f.type === 'select'
            ? h(SelectControl, {
              key: f.key,
              label: f.label,
              value: item[f.key] || f.default || f.options[0][0],
              options: f.options.map(([v, l]) => ({ value: v, label: l })),
              onChange: (v) => edit(i, { [f.key]: v }),
              __nextHasNoMarginBottom: true,
            })
            : h(TextControl, {
              key: f.key,
              type: f.type === 'url' ? 'url' : 'text',
              placeholder: f.type === 'url' ? `${f.label} (https://)` : f.label,
              value: item[f.key] || '',
              onChange: (v) => edit(i, { [f.key]: v }),
              __nextHasNoMarginBottom: true,
            });
          }),
          h('div', { className: 'teora-block-media-actions' },
            h(Button, { size: 'small', variant: 'tertiary', disabled: i === 0, onClick: () => move(i, -1) }, '↑'),
            h(Button, { size: 'small', variant: 'tertiary', disabled: i === items.length - 1, onClick: () => move(i, 1) }, '↓'),
            h(Button, { size: 'small', variant: 'link', isDestructive: true, onClick: () => onChange(items.filter((_, k) => k !== i)) }, __('Remove', 'teoraslider')))))),
      h(MediaUploadCheck, null,
        h(MediaUpload, {
          allowedTypes: ['image'],
          multiple: true,
          onSelect: (list) => onChange(items.concat((Array.isArray(list) ? list : [list]).map((m) => fromMedia(c, m)))),
          render: ({ open }) => h(Button, { variant: 'secondary', onClick: open }, __('Add images', 'teoraslider')),
        })));
  }

  // Panels of one tab. Gutenberg has its own CSS class and anchor, so the
  // controls marked native for it are left out.
  function controls(comp, config, set, tab) {
    const sections = [];
    comp.controls.forEach((c) => {
      if ((c.tab || 'content') !== tab) return;
      if ((c.native || []).includes('gutenberg')) return;
      if (c.show_if && config[c.show_if[0]] !== c.show_if[1]) return;
      const name = c.section || __('Content', 'teoraslider');
      let section = sections.find((s) => s.name === name);
      if (!section) sections.push((section = { name, items: [] }));

      if (c.responsive) {
        // One value per breakpoint, like the admin editor.
        BREAKPOINTS.forEach(([bp, bpLabel]) => {
          section.items.push(h(Fragment, { key: `${c.key}-${bp}` },
            field(c, `${c.label} · ${bpLabel}`, config[c.key][bp], (v) => set(c.key, { ...config[c.key], [bp]: v }))));
        });
      } else {
        section.items.push(h(Fragment, { key: c.key }, field(c, c.label, config[c.key], (v) => set(c.key, v))));
      }
    });
    return sections.map((s, i) => h(PanelBody, { key: s.name, title: s.name, initialOpen: i === 0 }, s.items));
  }

  // The Advanced tab goes into Gutenberg's own Advanced panel, without sub-panels.
  function advanced(comp, config, set) {
    return controls(comp, config, set, 'advanced').flatMap((panel) => panel.props.children);
  }

  data.components.forEach((comp) => {
    registerBlockType(`teora/${comp.slug}`, {
      apiVersion: 3,
      title: comp.name,
      description: comp.description,
      category: 'teora',
      icon: comp.icon,
      keywords: ['teora'],
      supports: { align: ['wide', 'full'], html: false },
      attributes: {
        config: { type: 'object', default: comp.defaults },
      },

      edit({ attributes, setAttributes }) {
        const config = { ...comp.defaults, ...(attributes.config || {}) };
        const set = (key, value) => setAttributes({ config: { ...config, [key]: value } });
        const blockProps = useBlockProps();

        return h(Fragment, null,
          h(InspectorControls, null, controls(comp, config, set, 'content')),
          // Style: Gutenberg's Styles tab (WordPress 6.2+), else below Content.
          h(InspectorControls, data.stylesGroup ? { group: 'styles' } : null, controls(comp, config, set, 'style')),
          h(InspectorAdvancedControls, null, advanced(comp, config, set)),
          h('div', blockProps, h(Preview, { slug: comp.slug, config })));
      },

      save: () => null,
    });
  });
})(window.wp, window.TeoraBlocks, window.Teora);
