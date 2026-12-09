<?php
/*
Plugin Name: PopTree WP API
Description: Simple REST API and admin settings for the PopTree mobile app.
Version: 2.7.1
Author: PopTree
Text Domain: popwood-wp-api
*/

if (!defined('ABSPATH')) {
    exit;
}

define('POPWOOD_WP_API_OPTION', 'popwood_wp_api_data');
define('POPWOOD_WP_API_VERSION', '2.7.1');

require_once plugin_dir_path(__FILE__) . 'includes/popwood-auth-msg91.php';
require_once plugin_dir_path(__FILE__) . 'includes/popwood-media.php';
require_once plugin_dir_path(__FILE__) . 'includes/popwood-account-deletion.php';
require_once plugin_dir_path(__FILE__) . 'includes/popwood-rate-history.php';
require_once plugin_dir_path(__FILE__) . 'includes/popwood-push-notifications.php';

register_activation_hook(__FILE__, 'popwood_wp_api_activate');
register_deactivation_hook(__FILE__, function () { wp_clear_scheduled_hook('popwood_daily_rates'); });

function popwood_wp_api_activate() {
    popwood_history_install();
    popwood_daily_install();
    popwood_daily_schedule();
    if (get_option(POPWOOD_WP_API_OPTION) === false) {
        add_option(POPWOOD_WP_API_OPTION, popwood_wp_api_default_data());
    }
}

add_action('admin_menu', 'popwood_wp_api_admin_menu');

function popwood_wp_api_admin_menu() {
    add_menu_page(
        'PopTree API',
        'PopTree API',
        'manage_options',
        'popwood-wp-api',
        'popwood_wp_api_admin_page',
        'dashicons-rest-api',
        58
    );
}

add_action('admin_post_popwood_wp_api_save', 'popwood_wp_api_save');

function popwood_wp_api_save() {
    if (!current_user_can('manage_options')) {
        wp_die('Permission denied.');
    }

    check_admin_referer('popwood_wp_api_save');

    $input = isset($_POST['popwood_api']) && is_array($_POST['popwood_api'])
        ? wp_unslash($_POST['popwood_api'])
        : array();

    $data = popwood_wp_api_sanitize($input);
    // Current-rate changes take effect now. Backdated corrections use the history form.
    $date = popwood_daily_now()->format('Y-m-d\TH:i');
    $previous = popwood_wp_api_get_data();
    $result = popwood_daily_sync(popwood_history_series($previous['primary_rate']), null, $previous['primary_rate']);
    if (is_wp_error($result)) { wp_die(esc_html($result->get_error_message()), 'Rate not saved', array('back_link' => true)); }
    $result = popwood_history_save_rate($data['primary_rate'], $date);
    if (is_wp_error($result)) {
        wp_die(esc_html($result->get_error_message()), 'Rate not saved', array('back_link' => true));
    }
    update_option(POPWOOD_WP_API_OPTION, $data, false);

    wp_safe_redirect(admin_url('admin.php?page=popwood-wp-api&saved=1'));
    exit;
}

add_action('rest_api_init', 'popwood_wp_api_register_routes');

function popwood_wp_api_register_routes() {
    register_rest_route('popwood/v1', '/health', array(
        'methods' => 'GET',
        'callback' => 'popwood_wp_api_health',
        'permission_callback' => '__return_true',
    ));

    register_rest_route('popwood/v1', '/dashboard', array(
        'methods' => 'GET',
        'callback' => 'popwood_wp_api_dashboard',
        'permission_callback' => '__return_true',
    ));

    register_rest_route('popwood/v1', '/rates', array(
        'methods' => 'GET',
        'callback' => 'popwood_wp_api_rates',
        'permission_callback' => '__return_true',
    ));

    register_rest_route('popwood/v1', '/roles', array(
        'methods' => 'GET',
        'callback' => 'popwood_wp_api_roles',
        'permission_callback' => '__return_true',
    ));

    register_rest_route('popwood/v1', '/help-about', array(
        'methods' => 'GET',
        'callback' => 'popwood_wp_api_help_about',
        'permission_callback' => '__return_true',
    ));

    register_rest_route('popwood/v1', '/support', array(
        'methods' => 'GET',
        'callback' => 'popwood_wp_api_support',
        'permission_callback' => '__return_true',
    ));
}

function popwood_wp_api_health() {
    return rest_ensure_response(array(
        'success' => true,
        'data' => array(
            'plugin' => 'popwood-wp-api',
            'version' => POPWOOD_WP_API_VERSION,
            'status' => 'ok',
            'storage' => 'wordpress_media_library',
            'rate_storage' => 'wordpress_daily_rates',
            'rate_time_zone' => 'UTC',
            'daily_rate_fallback' => true,
        ),
    ));
}

function popwood_wp_api_dashboard() {
    $data = popwood_wp_api_get_data();
    $data['primary_rate'] = popwood_daily_current_rate($data['primary_rate']);
    if (is_wp_error($data['primary_rate'])) { return $data['primary_rate']; }

    $response = rest_ensure_response(array(
        'success' => true,
        'data' => array(
            'primary_rate' => popwood_wp_api_format_rate($data['primary_rate']),
            'weather' => $data['weather'],
            'roles' => $data['roles'],
            'help_about' => $data['help_about'],
            'support' => $data['support'],
            'announcements' => $data['announcements'],
            'updated_at' => current_time('mysql'),
        ),
    ));
    $response->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    return $response;
}

function popwood_wp_api_rates() {
    $data = popwood_wp_api_get_data();
    $data['primary_rate'] = popwood_daily_current_rate($data['primary_rate']);
    if (is_wp_error($data['primary_rate'])) { return $data['primary_rate']; }

    $response = rest_ensure_response(array(
        'success' => true,
        'data' => array(
            'primary_rate' => popwood_wp_api_format_rate($data['primary_rate']),
        ),
    ));
    $response->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    return $response;
}

function popwood_wp_api_roles() {
    $data = popwood_wp_api_get_data();

    return rest_ensure_response(array(
        'success' => true,
        'data' => $data['roles'],
    ));
}

function popwood_wp_api_help_about() {
    $data = popwood_wp_api_get_data();

    return rest_ensure_response(array(
        'success' => true,
        'data' => $data['help_about'],
    ));
}

function popwood_wp_api_support() {
    $data = popwood_wp_api_get_data();

    return rest_ensure_response(array(
        'success' => true,
        'data' => $data['support'],
    ));
}

function popwood_wp_api_admin_page() {
    if (!current_user_can('manage_options')) {
        return;
    }

    $data = popwood_wp_api_get_data();
    $effective_rate = popwood_daily_current_rate($data['primary_rate']);
    if (!is_wp_error($effective_rate)) { $data['primary_rate'] = $effective_rate; }
    ?>
    <div class="wrap">
        <h1>PopTree API</h1>
        <p>Update the data used by the PopTree mobile app dashboard.</p>
        <?php if (is_wp_error($effective_rate)) : ?><div class="notice notice-error"><p><?php echo esc_html($effective_rate->get_error_message()); ?></p></div><?php endif; ?>

        <?php if (isset($_GET['saved'])) : ?>
            <div class="notice notice-success is-dismissible">
                <p>Saved successfully.</p>
            </div>
        <?php endif; ?>

        <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
            <?php wp_nonce_field('popwood_wp_api_save'); ?>
            <input type="hidden" name="action" value="popwood_wp_api_save" />

            <h2>Today's Rates</h2>
            <?php popwood_wp_api_text_input('popwood_api[primary_rate][title]', 'Title', $data['primary_rate']['title']); ?>
            <?php popwood_wp_api_text_input('popwood_api[primary_rate][market]', 'Market', $data['primary_rate']['market']); ?>
            <?php popwood_wp_api_text_input('popwood_api[primary_rate][wood_type]', 'Wood Type', $data['primary_rate']['wood_type']); ?>
            <?php popwood_wp_api_text_input('popwood_api[primary_rate][price]', 'Price', $data['primary_rate']['price']); ?>
            <?php popwood_wp_api_text_input('popwood_api[primary_rate][currency]', 'Currency', $data['primary_rate']['currency']); ?>
            <?php popwood_wp_api_text_input('popwood_api[primary_rate][unit]', 'Unit', $data['primary_rate']['unit']); ?>
            <?php popwood_wp_api_text_input('popwood_api[primary_rate][updated_label]', 'Updated Label', $data['primary_rate']['updated_label']); ?>
            <p>Saving publishes the entered INR/Qtl rate immediately using the server's UTC timestamp. Without a new update, the last saved rate automatically carries forward each day.</p>

            <h2>Weather</h2>
            <?php popwood_wp_api_text_input('popwood_api[weather][title]', 'Title', $data['weather']['title']); ?>
            <?php popwood_wp_api_text_input('popwood_api[weather][temperature]', 'Temperature', $data['weather']['temperature']); ?>
            <?php popwood_wp_api_textarea('popwood_api[weather][description]', 'Description', $data['weather']['description']); ?>

            <h2>Help & About</h2>
            <?php popwood_wp_api_text_input('popwood_api[help_about][intro][title]', 'Intro Title', $data['help_about']['intro']['title']); ?>
            <?php popwood_wp_api_textarea('popwood_api[help_about][intro][body]', 'Intro Body', $data['help_about']['intro']['body']); ?>

            <h2>Support</h2>
            <?php popwood_wp_api_text_input('popwood_api[support][phone]', 'Phone', $data['support']['phone']); ?>
            <?php popwood_wp_api_text_input('popwood_api[support][whatsapp]', 'WhatsApp', $data['support']['whatsapp']); ?>
            <?php popwood_wp_api_text_input('popwood_api[support][email]', 'Email', $data['support']['email']); ?>
            <?php popwood_wp_api_text_input('popwood_api[support][hours]', 'Hours', $data['support']['hours']); ?>

            <?php submit_button('Save PopTree API Data'); ?>
        </form>

        <?php popwood_history_admin($data['primary_rate']); ?>

        <?php popwood_msg91_admin_settings(); ?>

        <h2>API URLs</h2>
        <p><code><?php echo esc_html(rest_url('popwood/v1/health')); ?></code></p>
        <p><code><?php echo esc_html(rest_url('popwood/v1/dashboard')); ?></code></p>
        <p><code><?php echo esc_html(rest_url('popwood/v1/rates')); ?></code></p>
        <p><code><?php echo esc_html(rest_url('popwood/v1/roles')); ?></code></p>
        <p><code><?php echo esc_html(rest_url('popwood/v1/help-about')); ?></code></p>
        <p><code><?php echo esc_html(rest_url('popwood/v1/support')); ?></code></p>
        <p><code><?php echo esc_html(rest_url('popwood/v1/media/status')); ?></code></p>

        <?php popwood_media_admin_summary(); ?>
    </div>
    <?php
}

function popwood_wp_api_text_input($name, $label, $value) {
    ?>
    <p>
        <label style="display:block;font-weight:600;margin-bottom:4px;"><?php echo esc_html($label); ?></label>
        <input type="text" name="<?php echo esc_attr($name); ?>" value="<?php echo esc_attr($value); ?>" class="regular-text" />
    </p>
    <?php
}

function popwood_wp_api_textarea($name, $label, $value) {
    ?>
    <p>
        <label style="display:block;font-weight:600;margin-bottom:4px;"><?php echo esc_html($label); ?></label>
        <textarea name="<?php echo esc_attr($name); ?>" rows="4" class="large-text"><?php echo esc_textarea($value); ?></textarea>
    </p>
    <?php
}

function popwood_wp_api_get_data() {
    $saved = get_option(POPWOOD_WP_API_OPTION, array());

    if (!is_array($saved)) {
        $saved = array();
    }

    return array_replace_recursive(popwood_wp_api_default_data(), $saved);
}

function popwood_wp_api_default_data() {
    return array(
        'primary_rate' => array(
            'title' => "Today's Rates",
            'market' => 'Poplar Market',
            'wood_type' => 'Poplar',
            'price' => '',
            'currency' => 'INR',
            'unit' => 'Qtl',
            'updated_label' => 'Rate unavailable',
        ),
        'weather' => array(
            'title' => "Today's Weather",
            'temperature' => '32 C',
            'description' => 'Good day for tree cutting',
        ),
        'roles' => array(
            array('id' => 1, 'name' => 'Farmer', 'screen' => 'FarmerHome'),
            array('id' => 2, 'name' => 'Aadti', 'screen' => 'AadtiProfile'),
            array('id' => 3, 'name' => 'Contractor', 'screen' => 'ContractorHome'),
            array('id' => 4, 'name' => 'Nursery', 'screen' => 'NurseryHome'),
            array('id' => 5, 'name' => 'Transporter', 'screen' => 'TransporterHome'),
        ),
        'help_about' => array(
            'intro' => array(
                'title' => 'PopTree wood ecosystem',
                'body' => 'PopTree connects farmers, aadti, contractors, nurseries, and transporters so wood trading work can move faster and stay organized.',
            ),
            'cards' => array(
                array(
                    'id' => 'features',
                    'icon' => 'grid-outline',
                    'title' => 'Key features',
                    'body' => 'Check rates, manage listings, bids, bills, trips, messages, and role-specific dashboards from one place.',
                ),
                array(
                    'id' => 'start',
                    'icon' => 'play-circle-outline',
                    'title' => 'Get started',
                    'body' => 'Choose your role, log in with your mobile number, then continue to the tools built for your work.',
                ),
                array(
                    'id' => 'support',
                    'icon' => 'headset-outline',
                    'title' => 'Quick support',
                    'body' => 'Contact the PopTree support team for account assistance.',
                ),
            ),
        ),
        'support' => array(
            'phone' => '',
            'whatsapp' => '',
            'email' => '',
            'hours' => 'Mon-Sat, 9:00 AM - 6:00 PM',
        ),
        'announcements' => array(
            array(
                'id' => 'welcome',
                'title' => 'Welcome to PopTree',
                'body' => 'Select your role to get started.',
            ),
        ),
    );
}

function popwood_wp_api_sanitize($input) {
    $default = popwood_wp_api_default_data();
    $input = array_replace_recursive($default, $input);

    $data = $default;

    $data['primary_rate'] = array(
        'title' => sanitize_text_field($input['primary_rate']['title']),
        'market' => sanitize_text_field($input['primary_rate']['market']),
        'wood_type' => sanitize_text_field($input['primary_rate']['wood_type']),
        'price' => sanitize_text_field($input['primary_rate']['price']),
        'currency' => sanitize_text_field($input['primary_rate']['currency']),
        'unit' => sanitize_text_field($input['primary_rate']['unit']),
        'updated_label' => sanitize_text_field($input['primary_rate']['updated_label']),
    );

    $data['weather'] = array(
        'title' => sanitize_text_field($input['weather']['title']),
        'temperature' => sanitize_text_field($input['weather']['temperature']),
        'description' => sanitize_textarea_field($input['weather']['description']),
    );

    $data['help_about']['intro'] = array(
        'title' => sanitize_text_field($input['help_about']['intro']['title']),
        'body' => sanitize_textarea_field($input['help_about']['intro']['body']),
    );

    $data['support'] = array(
        'phone' => sanitize_text_field($input['support']['phone']),
        'whatsapp' => sanitize_text_field($input['support']['whatsapp']),
        'email' => sanitize_email($input['support']['email']),
        'hours' => sanitize_text_field($input['support']['hours']),
    );

    return $data;
}

function popwood_wp_api_format_rate($rate) {
    if (!is_numeric(str_replace(',', '', (string) $rate['price'])) || (float) str_replace(',', '', (string) $rate['price']) <= 0) {
        $rate['display_price'] = 'Rate unavailable';
        return $rate;
    }
    $rate['display_price'] = 'Rs ' . number_format((float) str_replace(',', '', (string) $rate['price'])) . ' / ' . $rate['unit'];
    return $rate;
}
