<?php
/**
 * Base Elementor widget: builds native Elementor controls from the component's
 * control list and renders through Teora_Render. A component only needs a
 * subclass that sets $component.
 *
 * "Source" picks between those controls (Custom) and a saved instance
 * (Instance), rendered with its config like the shortcode. The widget only
 * reads instances; they are edited in the Teora admin.
 */

defined( 'ABSPATH' ) || exit;

use Elementor\Controls_Manager;
use Elementor\Plugin;
use Elementor\Repeater;
use Elementor\Widget_Base;

abstract class Teora_Elementor_Widget extends Widget_Base {

	/** Component slug, set by each subclass. */
	protected $component = '';

	private function def() {
		return Teora_Components::get( $this->component );
	}

	public function get_name() {
		return 'teora-' . $this->component;
	}

	public function get_title() {
		return $this->def()['name'];
	}

	public function get_icon() {
		return $this->def()['elementor_icon'] ?? 'eicon-apps';
	}

	public function get_categories() {
		return array( 'teora' );
	}

	public function get_keywords() {
		return array_merge( array( 'teora' ), $this->def()['keywords'] ?? array() );
	}

	public function get_script_depends() {
		return array( 'teora', Teora_Components::handle( $this->component ) );
	}

	public function get_style_depends() {
		return Teora_Render::style_handles( $this->component );
	}

	protected function register_controls() {
		$this->register_source_controls();

		$controls = $this->controls();
		$section  = null;

		foreach ( $controls as $c ) {
			// Section ids include the tab: Content and Style may both have e.g. "Cards".
			$name = ( $c['tab'] ?? 'content' ) . '_' . ( $c['section'] ?? 'Content' );
			if ( $name !== $section ) {
				if ( null !== $section ) {
					$this->end_controls_section();
				}
				$section = $name;
				$this->start_controls_section(
					// md5: translated section names may have no ASCII letters left for sanitize_key().
					'section_' . md5( $name ),
					array(
						'label'     => $c['section'] ?? 'Content',
						'tab'       => $this->elementor_tab( $c['tab'] ?? '' ),
						'condition' => array( 'teora_source' => 'custom' ),
					)
				);
			}
			$this->add_teora_control( $c, $controls );
		}
		if ( null !== $section ) {
			$this->end_controls_section();
		}
	}

	/** Teora tab → Elementor tab. */
	private function elementor_tab( $tab ) {
		if ( 'style' === $tab ) {
			return Controls_Manager::TAB_STYLE;
		}
		return 'advanced' === $tab ? Controls_Manager::TAB_ADVANCED : Controls_Manager::TAB_CONTENT;
	}

	/** The component's controls without those Elementor has natively (Advanced › Responsive, CSS ID / Classes). */
	private function controls() {
		return array_values(
			array_filter(
				$this->def()['controls'],
				function ( $c ) {
					return ! Teora_Components::is_native( $c, 'elementor' );
				}
			)
		);
	}

	/** Source (Custom / Instance) and the instance picker. Widgets saved without it are Custom. */
	private function register_source_controls() {
		$options = array( '' => __( '— Choose an instance —', 'teoraslider' ) );
		foreach ( Teora_Instances::query( $this->component ) as $post ) {
			$options[ $post->post_name ] = $post->post_title;
		}

		$this->start_controls_section( 'section_teora_source', array( 'label' => __( 'Source', 'teoraslider' ) ) );
		$this->add_control(
			'teora_source',
			array(
				'label'   => __( 'Source', 'teoraslider' ),
				'type'    => Controls_Manager::SELECT,
				'default' => 'custom',
				'options' => array(
					'custom'   => __( 'Custom', 'teoraslider' ),
					'instance' => __( 'Instance', 'teoraslider' ),
				),
			)
		);
		// Keyed by slug, the same reference the shortcode uses.
		$this->add_control(
			'teora_instance',
			array(
				'label'     => __( 'Instance', 'teoraslider' ),
				'type'      => Controls_Manager::SELECT,
				'default'   => '',
				'options'   => $options,
				'condition' => array( 'teora_source' => 'instance' ),
			)
		);
		$this->add_control(
			'teora_instance_help',
			array(
				'type'            => Controls_Manager::RAW_HTML,
				'raw'             => sprintf(
					/* translators: %s: URL of the instance list. */
					__( 'Uses the saved settings of the instance. <a href="%s" target="_blank" rel="noopener">Edit instances</a>', 'teoraslider' ),
					esc_url( Teora_Admin::url( array( 'component' => $this->component ) ) )
				),
				'content_classes' => 'elementor-descriptor',
				'condition'       => array( 'teora_source' => 'instance' ),
			)
		);
		$this->end_controls_section();
	}

	private function add_teora_control( $c, $controls ) {
		$args = array( 'label' => $c['label'] );
		if ( ! empty( $c['help'] ) ) {
			$args['description'] = esc_html( $c['help'] );
		}
		if ( ! empty( $c['placeholder'] ) ) {
			$args['placeholder'] = $c['placeholder'];
		}
		if ( ! empty( $c['show_if'] ) ) {
			list( $key, $value ) = $c['show_if'];
			$target              = current( wp_list_filter( $controls, array( 'key' => $key ) ) );
			$args['condition']   = array( $key => ( 'toggle' === $target['type'] ) ? ( $value ? 'yes' : '' ) : $value );
		}

		$slider = 'range' === $c['type'] && 'px' === ( $c['unit'] ?? '' );
		$wrap   = function ( $v ) use ( $c, $slider ) {
			switch ( $c['type'] ) {
				case 'media':
					return array( 'url' => $v );
				case 'toggle':
					return $v ? 'yes' : '';
				case 'range':
					return $slider ? array(
						'size' => $v,
						'unit' => 'px',
					) : $v;
				case 'gallery':
					return array_map(
						function ( $item ) use ( $c ) {
							$row = array( 'image' => array( 'url' => $item['url'] ) );
							foreach ( $c['fields'] as $f ) {
								$v    = $item[ $f['key'] ] ?? '';
								$type = $f['type'] ?? 'text';
								if ( 'image' === $type ) {
									$v = array( 'url' => $v );
								} elseif ( 'devices' === $type ) {
									$v = array_values( array_filter( explode( ',', $v ) ) );
								}
								$row[ $f['key'] ] = $v;
							}
							return $row;
						},
						$v
					);
			}
			return $v;
		};

		switch ( $c['type'] ) {
			case 'segment':
				$args['type']    = Controls_Manager::SELECT;
				$args['options'] = array_combine( array_column( $c['options'], 0 ), array_column( $c['options'], 1 ) );
				break;
			case 'toggle':
				$args['type']         = Controls_Manager::SWITCHER;
				$args['return_value'] = 'yes';
				break;
			case 'media':
				$args['type']        = Controls_Manager::MEDIA;
				$args['media_types'] = array( $c['media'] );
				break;
			case 'range':
				if ( $slider ) {
					$args['type']       = Controls_Manager::SLIDER;
					$args['size_units'] = array( 'px' );
					$args['range']      = array(
						'px' => array(
							'min'  => $c['min'],
							'max'  => $c['max'],
							'step' => $c['step'],
						),
					);
				} else {
					$args['type'] = Controls_Manager::NUMBER;
					$args['min']  = $c['min'];
					$args['max']  = $c['max'];
					$args['step'] = $c['step'];
					if ( ! empty( $c['unit'] ) ) {
						$args['label'] .= ' (' . $c['unit'] . ')';
					}
				}
				break;
			case 'color':
				$args['type']  = Controls_Manager::COLOR;
				$args['alpha'] = false;
				break;
			case 'text':
				$args['type']        = Controls_Manager::TEXT;
				$args['label_block'] = true;
				break;
			case 'url':
				$args['type']        = Controls_Manager::TEXT;
				$args['input_type']  = 'url';
				$args['label_block'] = true;
				$args['placeholder'] = $args['placeholder'] ?? 'https://';
				break;
			case 'textarea':
				$args['type'] = Controls_Manager::TEXTAREA;
				$args['rows'] = 4;
				break;
			case 'gallery':
				$repeater = new Repeater();
				$repeater->add_control(
					'image',
					array(
						'label'       => __( 'Image', 'teoraslider' ),
						'type'        => Controls_Manager::MEDIA,
						'media_types' => array( 'image' ),
					)
				);
				foreach ( $c['fields'] as $f ) {
					$field = array(
						'label'       => $f['label'],
						'type'        => Controls_Manager::TEXT,
						'label_block' => true,
					);
					if ( 'url' === ( $f['type'] ?? 'text' ) ) {
						$field['input_type']  = 'url';
						$field['placeholder'] = 'https://';
					} elseif ( 'image' === ( $f['type'] ?? 'text' ) ) {
						$field['type']        = Controls_Manager::MEDIA;
						$field['media_types'] = array( 'image' );
						$field['default']     = array( 'url' => '' );
						unset( $field['label_block'] );
					} elseif ( 'color' === ( $f['type'] ?? 'text' ) ) {
						$field['type']  = Controls_Manager::COLOR;
						$field['alpha'] = false;
						unset( $field['label_block'] );
					} elseif ( 'devices' === ( $f['type'] ?? 'text' ) ) {
						$field['type']     = Controls_Manager::SELECT2;
						$field['multiple'] = true;
						$field['options']  = Teora_Components::devices();
						$field['default']  = array();
					} elseif ( 'select' === ( $f['type'] ?? 'text' ) ) {
						$field['type']    = Controls_Manager::SELECT;
						$field['options'] = array_combine( array_column( $f['options'], 0 ), array_column( $f['options'], 1 ) );
						$field['default'] = $f['default'] ?? $f['options'][0][0];
					}
					$repeater->add_control( $f['key'], $field );
				}
				$keys                = array_column( $c['fields'], 'key' );
				$label_keys          = array_values( array_intersect( array( 'title', 'category' ), $keys ) );
				$args['type']        = Controls_Manager::REPEATER;
				$args['fields']      = $repeater->get_controls();
				$args['title_field'] = '{{{ ' . implode( ' || ', $label_keys ? $label_keys : array( $keys[0] ) ) . ' }}}';
				break;
		}

		if ( ! empty( $c['responsive'] ) ) {
			$args['default']        = $wrap( $c['default']['desktop'] );
			$args['tablet_default'] = $wrap( $c['default']['tablet'] );
			$args['mobile_default'] = $wrap( $c['default']['phone'] );
			$this->add_responsive_control( $c['key'], $args );
		} else {
			$args['default'] = $wrap( $c['default'] );
			$this->add_control( $c['key'], $args );
		}
	}

	/** Elementor settings → Teora config (same shape the shortcode and block use). */
	private function to_config( $settings ) {
		$config = array();
		foreach ( $this->controls() as $c ) {
			$key = $c['key'];
			if ( empty( $c['responsive'] ) ) {
				$config[ $key ] = $this->unwrap( $c, $settings[ $key ] ?? null );
				continue;
			}
			// A tablet/phone value the user never set falls back to the control's own
			// tablet/phone default: that is what the Elementor panel shows, but the
			// editor never sends those defaults to PHP.
			$desktop        = $this->unwrap( $c, $settings[ $key ] ?? null );
			$tablet         = $this->unwrap( $c, $settings[ $key . '_tablet' ] ?? null ) ?? $c['default']['tablet'];
			$phone          = $this->unwrap( $c, $settings[ $key . '_mobile' ] ?? null ) ?? $c['default']['phone'];
			$config[ $key ] = array(
				'desktop' => $desktop,
				'tablet'  => $tablet,
				'phone'   => $phone,
			);
		}
		return $config;
	}

	private function unwrap( $c, $v ) {
		switch ( $c['type'] ) {
			case 'media':
				return is_array( $v ) ? ( $v['url'] ?? '' ) : '';
			case 'toggle':
				return 'yes' === $v;
			case 'range':
				$v = is_array( $v ) ? ( $v['size'] ?? '' ) : $v;
				return ( '' === $v || null === $v ) ? null : $v;
			case 'gallery':
				if ( ! is_array( $v ) ) {
					return null;
				}
				return array_map(
					function ( $row ) use ( $c ) {
						return $this->gallery_item( $row, $c['fields'] );
					},
					$v
				);
		}
		return $v;
	}

	/** Repeater row → gallery item. Library images also give their size and a lighter "large" URL. */
	private function gallery_item( $row, $fields ) {
		$image = $row['image'] ?? array();
		$item  = array(
			'url'   => $image['url'] ?? '',
			'thumb' => '',
			'w'     => 0,
			'h'     => 0,
		);
		foreach ( $fields as $f ) {
			$v = $row[ $f['key'] ] ?? '';
			if ( 'devices' === ( $f['type'] ?? 'text' ) ) {
				$v = implode( ',', (array) $v );
			} elseif ( is_array( $v ) ) {
				$v = $v['url'] ?? '';
			}
			$item[ $f['key'] ] = $v;
		}
		$id         = absint( $image['id'] ?? 0 );
		$item['id'] = $id;
		if ( $id ) {
			$full  = wp_get_attachment_image_src( $id, 'full' );
			$large = wp_get_attachment_image_src( $id, 'large' );
			if ( $full ) {
				list( $item['url'], $item['w'], $item['h'] ) = $full;
			}
			if ( $large ) {
				$item['thumb'] = $large[0];
			}
		}
		return $item;
	}

	protected function render() {
		$settings = $this->get_settings_for_display();

		if ( 'instance' === ( $settings['teora_source'] ?? 'custom' ) ) {
			$slug = sanitize_title( (string) ( $settings['teora_instance'] ?? '' ) );
			$post = Teora_Instances::find_by_slug( $this->component, $slug );
			if ( ! $post ) {
				// Editor only: on the site a missing instance prints nothing.
				if ( $this->is_editor() ) {
					printf(
						'<div class="elementor-alert elementor-alert-warning">%s</div>',
						esc_html(
							'' === $slug
									? __( 'TeoraSlider: choose an instance.', 'teoraslider' )
									/* translators: %s: instance slug. */
									: sprintf( __( 'TeoraSlider: the instance "%s" no longer exists. Choose another one.', 'teoraslider' ), $slug )
						)
					);
				}
				return;
			}
			echo Teora_Render::render( $this->component, Teora_Instances::config( $post ) ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in Teora_Render.
			return;
		}

		$config = Teora_Components::sanitize( $this->component, $this->to_config( $settings ) );
		echo Teora_Render::render( $this->component, $config ); // phpcs:ignore WordPress.Security.EscapeOutput -- escaped in Teora_Render.
	}

	private function is_editor() {
		$elementor = Plugin::$instance;
		return ( $elementor->editor && $elementor->editor->is_edit_mode() ) || ( $elementor->preview && $elementor->preview->is_preview_mode() );
	}
}
