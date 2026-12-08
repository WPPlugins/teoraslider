=== TeoraSlider – Sliders, Carousels & Galleries ===
Contributors: slbarriosdev
Tags: slider, carousel, gallery, before after, elementor
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.13.2
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Animated sliders, carousels and galleries you can place with a shortcode, a Gutenberg block or an Elementor widget.

== Description ==

TeoraSlider is a gallery of ready-made visual components: sliders, carousels, image galleries and interactive effects. Pick a component, adjust it in a live editor and place it anywhere on your site.

Every component works in three ways:

* **Shortcode** – save an instance in the TeoraSlider editor and paste its shortcode, e.g. `[teora_hero_slideshow slug="home"]`.
* **Gutenberg block** – every component is a block in the "TeoraSlider" category, with its settings in the block sidebar.
* **Elementor widget** – every component is a widget in the "TeoraSlider" category, with native Content, Style and Advanced tabs. A widget can also show a saved instance.

#### Components

* **Before / After** – compare two images by dragging a divider. Horizontal or vertical, with labels and keyboard control.
* **Card Slider** – one large card in the centre with its neighbours peeking in.
* **Depth Carousel** – 3D carousel with momentum: drag, swipe or scroll it.
* **Expand Cards** – the selected card grows wide and reveals its headline, text and button. A vertical accordion on phones.
* **Full Width Slider** – edge-to-edge content slider with slide or fade transitions, parallax, arrows, bullets and swipe.
* **Gallery Grid** – bento gallery that reshapes itself, filters by category and opens each photo in a full-screen viewer.
* **Hero Slideshow** – hero banner with Ken Burns motion, soft crossfades and a corner progress indicator.
* **Hover Mask** – reveals an image or video through a soft mask that follows the cursor.
* **Logo Carousel** – endless row of logos that follows the page scroll and pauses on hover.
* **Showcase Slider** – cover-flow slider with the centre slide's text and dimmed side slides.
* **Thumb Gallery** – large photo with a scrolling column of thumbnails and autoplay.
* **Vertical Slider** – a big title next to a stack of photos, with letter-by-letter titles and per-slide colors.

#### Features

* Live preview for desktop, tablet and mobile while you edit.
* Responsive values per device (heights, sizes, spacing).
* Hide the whole component, or a single slide, on chosen devices.
* Custom CSS ID and classes.
* Export and import instances between sites.
* Scripts and styles load only on pages that show a component.
* SEO friendly: images (with alt text), texts and links are in the page source, not only built by JavaScript.
* Works with caching plugins that delay JavaScript (WP Rocket, LiteSpeed Cache, Perfmatters).
* Respects the visitor's "reduced motion" setting; keyboard support where it applies.
* Demo content included, so every component looks finished before you add your own images.

== Installation ==

1. In your dashboard go to **Plugins › Add New**, search for "TeoraSlider" and click **Install Now**, or upload the plugin zip from **Plugins › Add New › Upload Plugin**.
2. Activate TeoraSlider.
3. Open the **TeoraSlider** menu, choose a component and click **Add new**.
4. Adjust it, click **Save changes** and copy the shortcode into any post or page.

You can also skip the shortcode: in the block editor add a block from the "TeoraSlider" category, or in Elementor drag a widget from the "TeoraSlider" category.

== Frequently Asked Questions ==

= How do I add a component to a page? =

Use its shortcode, its Gutenberg block or its Elementor widget. Shortcodes come from instances saved in the TeoraSlider menu; blocks and widgets can be configured right where you place them.

= Can I use a component in a theme template? =

Yes: `<?php echo do_shortcode( '[teora_hero_slideshow slug="home"]' ); ?>`

= Can I show several components on one page? =

Yes, as many as you like, including several of the same component.

= Is TeoraSlider translated? =

TeoraSlider is in English and ships a Spanish translation, used automatically when the site language is any Spanish variant. Translations from translate.wordpress.org take priority when available.

= Do I need Elementor? =

No. Elementor is optional; shortcodes and Gutenberg blocks work without it.

= Can I move instances to another site? =

Yes. In the instance list use **Export** (one instance, or several with the bulk action) to download a JSON file, then **Import** it on the other site. Images keep their URLs.

= What happens to my content if I deactivate or delete the plugin? =

Deactivating keeps everything; pages that use a TeoraSlider shortcode, block or widget show nothing until the plugin is active again. Deleting the plugin from **Plugins** also removes the saved instances, so export them first if you want to keep a copy. Blocks and Elementor widgets keep their own settings in the page.

== Screenshots ==

1. The component gallery.
2. Every component is an Elementor widget, in its own TeoraSlider category.
3. Expand Cards: the open card shows its text and button, the others collapse into vertical labels.
4. Depth Carousel: 3D coverflow with blurred side cards.
5. Before / After: drag the handle to compare two photos.
6. Showcase Slider: a large centre slide with turned side slides that fade into the page.
7. Hero Slideshow: full-width photos that cross-fade behind a headline and two buttons.
8. Card Slider: a large centre card with its neighbours peeking in, and a compact counter.
9. Gallery Grid: a justified photo grid with category filters.

== Changelog ==

= 1.13.2 =
* Changed: the core and component stylesheets are enqueued with wp_enqueue_style() instead of being printed inline; the no-JavaScript fallback rule moved into the stylesheet.
* Added: the component stylesheets are declared as Elementor style dependencies.

= 1.13.1 =
* Changed: Hero Slideshow keeps its text at the bottom left by default, as before 1.13.0.
* Changed: Showcase Slider has its own icon in the Elementor panel (it shared one with Card Slider).
* Changed: the component gallery is titled "TeoraSlider".
* Fixed: an Elementor widget that fails to load is only logged when WP_DEBUG is on.

= 1.13.0 =
* Changed: Full Width Slider and Showcase Slider place their text centred and in the middle by default.
* Changed: Full Width Slider eyebrow: the "Line" style is removed (old instances show it plain).
* Changed: Showcase Slider has no background by default, so the page shows through and the side slides fade into it; arrows and bullets are dark by default. The Background color can be cleared.
* Fixed: the slide shadow in Depth Carousel and Showcase Slider was cut off in a straight line; it now fades out inside the component.
* Fixed: an instance can no longer be saved without a name, and copying the shortcode before saving now warns instead of copying a shortcode that shows nothing.
* Added: color settings that allow "no color" get a Clear button in the editor and in the Gutenberg block.
* Changed: new component previews.

= 1.12.0 =
* Fixed: bulk delete in the instance list failed with "The link you followed has expired".
* Changed: instance settings are saved with plain URLs, so domain migration tools can update them.
* Added: readme.txt and license.txt.
* Added: the whole plugin is translatable (admin, editor, Gutenberg blocks, Elementor widgets and screen-reader labels). Template in languages/teoraslider.pot.
* Changed: demo images and previews are WebP and shared between components; the plugin is about 5x smaller.
* Added: images, texts and links of every component are printed in the page source (search engines, feeds, visitors without JavaScript); full-width sliders show their first photo while the scripts load.
* Added: compatibility with "delay JavaScript" in WP Rocket, LiteSpeed Cache and Perfmatters, so components no longer wait for the first click or scroll.
* Added: responsive images: photos from the media library get a srcset, so phones download smaller files. Existing instances pick it up when saved again.
* Added: export and import of instances (JSON), a "Components" link in the plugin list, and clean uninstall (deleting the plugin removes its saved instances).
* Added: Spanish translation (used by every Spanish locale: es_ES, es_MX, es_AR, es_CO…). English stays the default.

== Upgrade Notice ==

= 1.13.2 =
Stylesheets are now loaded the standard WordPress way.

= 1.13.1 =
Hero Slideshow keeps its text at the bottom left by default; small fixes.

= 1.13.0 =
Centred text by default in Full Width Slider and Showcase Slider, cleaner shadows, and a required name when saving an instance.

= 1.12.0 =
Fixes bulk delete of instances and makes the plugin translatable.

== Copyright ==

TeoraSlider is free software, distributed under the terms of the GNU General Public License v2 or later.

The demo photos and demo logos included with the plugin were created for TeoraSlider and are distributed under the same license.
