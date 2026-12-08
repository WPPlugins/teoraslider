/*
 * Teora runtime. Components register a mount() function; every element with
 * data-teora + data-teora-config is mounted on load (and on Elementor re-renders).
 *
 *   Teora.register('hover-mask', { mount(el, config, env) { return { update(cfg) {}, destroy() {} }; } });
 *
 * Responsive values are { desktop, tablet, phone }, resolved against the window
 * (the component width in the admin preview): see breakpointOf().
 */
(function (global) {
  'use strict';

  if (global.Teora) return;

  const registry = {};

  // Translations for the components (wp.i18n, a dependency of this script).
  // If an optimizer drops wp.i18n, the English text is used.
  const i18n = global.wp && global.wp.i18n ? global.wp.i18n : {
    __: (text) => text,
    sprintf: (format, ...args) => {
      let n = 0;
      return format.replace(/%(?:(\d+)\$)?[sd%]/g, (m, pos) => (m === '%%' ? '%' : String(args[pos ? pos - 1 : n++])));
    },
  };

  const Teora = {
    i18n,

    breakpoint(width) {
      return width >= 1025 ? 'desktop' : width >= 768 ? 'tablet' : 'phone';
    },

    // Breakpoint of a mounted component. On the site (and in the editor
    // canvases, which are iframes as wide as the device) it follows the
    // window, like Elementor and the media queries in core/assets/teora.css,
    // so the reserved height never jumps. The Teora admin preview simulates
    // each device on a scaled stage, so there it is the component's width.
    breakpointOf(el, env) {
      if (env && env.preview) return Teora.breakpoint(el.clientWidth);
      return Teora.breakpoint((el.ownerDocument.defaultView || global).innerWidth);
    },

    // Values of one breakpoint. List items whose "Hide on" (item.hide,
    // e.g. "tablet,phone") names this breakpoint are left out, so every
    // component rebuilds without them.
    resolve(config, bp) {
      const out = {};
      for (const [k, v] of Object.entries(config)) {
        if (Array.isArray(v)) {
          out[k] = v.filter((item) => !(item && typeof item.hide === 'string' && item.hide.split(',').includes(bp)));
        } else {
          out[k] = v && typeof v === 'object' && 'desktop' in v ? v[bp] : v;
        }
      }
      return out;
    },

    // Sets the image of a list item. Library images come with a srcset
    // (added by the server from the attachment), so the browser downloads the
    // smallest file that covers the component's width on this screen. Items
    // without one (demo photos, plain URLs) just use their URL.
    setImage(img, item, root) {
      if (item.srcset) {
        const w = root && root.clientWidth;
        img.sizes = w ? `${Math.ceil(w)}px` : '100vw';
        img.srcset = item.srcset;
      } else {
        img.removeAttribute('srcset');
      }
      img.src = item.url;
    },

    register(name, def) {
      registry[name] = def;
      Teora.scan(document);
    },

    mount(el, config, env) {
      if (el.__teora) return el.__teora;
      const def = registry[el.getAttribute('data-teora')];
      if (!def) return null;
      if (!config) {
        try {
          config = JSON.parse(el.getAttribute('data-teora-config') || '{}');
        } catch (_) {
          config = {};
        }
      }
      el.__teora = def.mount(el, config, env || {});
      return el.__teora;
    },

    unmount(el) {
      if (!el.__teora) return;
      el.__teora.destroy();
      el.__teora = null;
    },

    scan(root) {
      root = root || document;
      Teora.hoistStyles(root);
      root.querySelectorAll('[data-teora][data-teora-config]').forEach((el) => Teora.mount(el));
    },

    // The inline CSS printed with the first component moves to <head>, so it
    // stays when that component is removed (Elementor editor). Copies go away.
    hoistStyles(root) {
      const doc = root.ownerDocument || root;
      if (!doc.head) return;
      root.querySelectorAll('style.teora-css').forEach((style) => {
        if (style.parentNode === doc.head) return;
        const first = doc.getElementById(style.id);
        if (first && first !== style) style.remove();
        else doc.head.appendChild(style);
      });
    },
  };

  global.Teora = Teora;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Teora.scan(document));
  }

  // Elementor renders widgets again on every change in the editor.
  const hookElementor = () => {
    global.elementorFrontend.hooks.addAction('frontend/element_ready/global', ($scope) => Teora.scan($scope[0]));
  };
  if (global.elementorFrontend && global.elementorFrontend.hooks) {
    hookElementor();
  } else if (global.jQuery) {
    global.jQuery(global).on('elementor/frontend/init', hookElementor);
  }
})(window);
