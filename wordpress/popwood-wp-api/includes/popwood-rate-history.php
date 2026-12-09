<?php
if (!defined('ABSPATH')) { exit; }
require_once __DIR__ . '/popwood-rate-demo.php';
require_once __DIR__ . '/popwood-rate-daily.php';

function popwood_history_table() {
    global $wpdb;
    return $wpdb->prefix . 'popwood_rate_history';
}

function popwood_history_install() {
    if (get_option('popwood_rate_history_schema') === '1') { return true; }
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $table = popwood_history_table();
    $collate = $wpdb->get_charset_collate();
    dbDelta("CREATE TABLE $table (
        id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
        series_key char(64) NOT NULL,
        market varchar(191) NOT NULL,
        wood_type varchar(191) NOT NULL,
        currency varchar(12) NOT NULL,
        unit varchar(24) NOT NULL,
        price decimal(18,4) NOT NULL,
        recorded_at datetime NOT NULL,
        PRIMARY KEY  (id),
        UNIQUE KEY series_time (series_key,recorded_at)
    ) ENGINE=InnoDB $collate;");
    if ($wpdb->last_error) { return false; }
    update_option('popwood_rate_history_schema', '1', false);
    return true;
}
add_action('init', 'popwood_history_install');

function popwood_history_series($rate) {
    $series = array();
    foreach (array('market', 'wood_type', 'currency', 'unit') as $key) {
        $series[$key] = trim(sanitize_text_field(isset($rate[$key]) && is_scalar($rate[$key]) ? $rate[$key] : ''));
    }
    $series['currency'] = strtoupper($series['currency']);
    if (strtolower($series['unit']) === 'qtl') { $series['unit'] = 'Qtl'; }
    return $series;
}

function popwood_history_key($series) {
    return hash('sha256', wp_json_encode(array_values($series)));
}

function popwood_history_validate($rate, $date, $now = null) {
    $series = popwood_history_series($rate);
    $raw_price = isset($rate['price']) && is_scalar($rate['price']) ? str_replace(',', '', trim((string) $rate['price'])) : '';
    if (!$series['market'] || !$series['wood_type'] || strlen($series['market']) > 191 || strlen($series['wood_type']) > 191 ||
        $series['currency'] !== 'INR' || $series['unit'] !== 'Qtl' ||
        !preg_match('/^\d{1,14}(\.\d{1,4})?$/', $raw_price) || (float) $raw_price <= 0) {
        return new WP_Error('popwood_invalid_rate', 'Enter a positive INR/Qtl rate, market, and wood type. Up to four decimal places are supported.', array('status' => 400));
    }
    $utc = new DateTimeZone('UTC');
    $stamp = is_string($date) ? DateTimeImmutable::createFromFormat('!Y-m-d\TH:i', $date, $utc) : false;
    if (!$stamp || $stamp->format('Y-m-d\TH:i') !== $date || $stamp > ($now ?: new DateTimeImmutable('now', $utc))) {
        return new WP_Error('popwood_invalid_rate_date', 'Enter a valid publication date/time in UTC, not in the future.', array('status' => 400));
    }
    return array_merge($series, array('series_key' => popwood_history_key($series), 'price' => $raw_price, 'recorded_at' => $stamp->format('Y-m-d H:i:s')));
}

function popwood_history_save_rate($rate, $date) {
    $record = popwood_history_validate($rate, $date);
    if (is_wp_error($record)) { return $record; }
    if (!popwood_history_install()) {
        return new WP_Error('popwood_history_storage', 'Market history storage could not be created. Check database permissions.', array('status' => 503));
    }
    return popwood_daily_publish($record);
}

function popwood_history_store_record($record) {
    global $wpdb;
    $table = popwood_history_table();
    // Publishing the same series and timestamp corrects that observation, not a duplicate.
    $result = $wpdb->query($wpdb->prepare(
        "INSERT INTO $table (series_key,market,wood_type,currency,unit,price,recorded_at)
         VALUES (%s,%s,%s,%s,%s,%s,%s) ON DUPLICATE KEY UPDATE price = VALUES(price)",
        $record['series_key'], $record['market'], $record['wood_type'], $record['currency'], $record['unit'], $record['price'], $record['recorded_at']
    ));
    return $result === false ? new WP_Error('popwood_history_storage', 'The rate could not be saved. Please try again.', array('status' => 503)) : true;
}

function popwood_history_range($period, $now = null) {
    $end = $now ?: new DateTimeImmutable('now', new DateTimeZone('UTC'));
    $end = $end->setTimezone(new DateTimeZone('UTC'));
    $today = $end->setTime(0, 0);
    if ($period === '15d') {
        $start = $today->modify('-14 days');
    } else {
        $months = array('1m' => 1, '6m' => 6, '1y' => 12, '5y' => 60);
        if (!isset($months[$period])) { return new WP_Error('popwood_invalid_period', 'Choose a supported history period.', array('status' => 400)); }
        // Clamp month ends (e.g. March 31 -> February 28), including leap years.
        $month = $today->modify('first day of this month')->modify('-' . $months[$period] . ' months');
        $start = $month->setDate((int) $month->format('Y'), (int) $month->format('m'), min((int) $today->format('d'), (int) $month->format('t')));
    }
    return array('start' => $start, 'end' => $end, 'resolution' => $period === '5y' ? 'month' : ($period === '1y' ? 'week' : 'day'));
}

add_action('rest_api_init', function () {
    register_rest_route('popwood/v1', '/rates/history', array(
        'methods' => 'GET', 'callback' => 'popwood_history_get', 'permission_callback' => '__return_true',
        'args' => array(
            'period' => array('default' => '15d', 'type' => 'string', 'enum' => array('15d', '1m', '6m', '1y', '5y')),
            'market' => array('type' => 'string', 'maxLength' => 191, 'sanitize_callback' => 'sanitize_text_field'),
            'wood_type' => array('type' => 'string', 'maxLength' => 191, 'sanitize_callback' => 'sanitize_text_field'),
        ),
    ));
});

function popwood_history_get($request) {
    $period = $request->get_param('period') ?: '15d';
    $range = popwood_history_range($period);
    if (is_wp_error($range)) { return $range; }
    if (!popwood_history_install()) { return new WP_Error('popwood_history_storage', 'Market history is temporarily unavailable.', array('status' => 503)); }
    $current = popwood_wp_api_get_data();
    $series = popwood_history_series(array(
        'market' => $request->get_param('market') !== null ? $request->get_param('market') : $current['primary_rate']['market'],
        'wood_type' => $request->get_param('wood_type') !== null ? $request->get_param('wood_type') : $current['primary_rate']['wood_type'],
        'currency' => 'INR', 'unit' => 'Qtl',
    ));
    $seed = popwood_history_key($series) === popwood_history_key(popwood_history_series($current['primary_rate'])) ? $current['primary_rate'] : null;
    $daily = popwood_daily_sync($series, $range['end'], $seed);
    if (is_wp_error($daily)) { return $daily; }
    global $wpdb;
    $table = popwood_daily_table();
    $key = popwood_history_key($series);
    $from = $range['start']->format('Y-m-d');
    $to = $range['end']->format('Y-m-d');
    $buckets = array('day' => 'rate_date', 'week' => 'YEARWEEK(rate_date,3)', 'month' => "DATE_FORMAT(rate_date,'%%Y-%%m')");
    $bucket = $buckets[$range['resolution']];
    $total = $wpdb->get_var($wpdb->prepare("SELECT COUNT(*) FROM $table WHERE series_key = %s AND rate_date BETWEEN %s AND %s", $key, $from, $to));
    if ($wpdb->last_error) { return new WP_Error('popwood_history_query', 'Market history could not be loaded.', array('status' => 503)); }
    // Select a stored daily close per bucket, including exact carried-forward prices.
    $from_date = $range['start']->format('Y-m-d');
    $to_date = $range['end']->format('Y-m-d');
    $rows = $wpdb->get_results($wpdb->prepare(
        "SELECT r.rate_date,r.price,r.recorded_at,r.source,r.source_recorded_at,r.updated_at FROM $table r INNER JOIN (
            SELECT MAX(rate_date) AS last_date FROM $table
            WHERE series_key = %s AND rate_date BETWEEN %s AND %s GROUP BY $bucket
         ) closing ON r.rate_date = closing.last_date WHERE r.series_key = %s ORDER BY r.rate_date ASC LIMIT 200",
        $key, $from_date, $to_date, $key
    ), ARRAY_A);
    if ($wpdb->last_error) { return new WP_Error('popwood_history_query', 'Market history could not be loaded.', array('status' => 503)); }
    $points = array_map(function ($row) use ($key) {
        return array('id' => $key . ':' . $row['rate_date'], 'rate_date' => $row['rate_date'],
            'recorded_at' => str_replace(' ', 'T', $row['recorded_at']) . 'Z', 'price' => (float) $row['price'],
            'updated_at' => str_replace(' ', 'T', $row['updated_at']) . 'Z',
            'last_manual_update_at' => $row['source_recorded_at'] ? str_replace(' ', 'T', $row['source_recorded_at']) . 'Z' : null,
            'source' => $row['source'] === 'manual' ? 'verified' : $row['source'], 'is_demo' => false,
            'timestamp_kind' => $row['source'] === 'manual' ? 'published_at' : ($row['source'] === 'legacy_saved' ? 'observed_at' : 'effective_at'));
    }, $rows ?: array());
    // Live history never uses the old simulated overlay, even if its legacy option is enabled.
    $history = array('points' => $points, 'demo_enabled' => false, 'contains_simulated' => false, 'simulated_points' => 0, 'source' => 'daily_saved');
    $response = rest_ensure_response(array('success' => true, 'data' => array_merge(array(
        'period' => $period, 'series' => $series, 'resolution' => $range['resolution'], 'time_zone' => 'UTC',
        'start_at' => $range['start']->format('Y-m-d\TH:i:s\Z'), 'end_at' => $range['end']->format('Y-m-d\TH:i:s\Z'),
        'total_records' => (int) $total,
    ), $history)));
    $response->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    return $response;
}

add_action('admin_post_popwood_history_save', function () {
    if (!current_user_can('manage_options')) { wp_die('Permission denied.'); }
    check_admin_referer('popwood_history_save');
    $input = isset($_POST['history']) && is_array($_POST['history']) ? wp_unslash($_POST['history']) : array();
    $result = popwood_history_save_rate($input, isset($input['recorded_at']) ? $input['recorded_at'] : '');
    if (is_wp_error($result)) { wp_die(esc_html($result->get_error_message()), 'Rate not saved', array('back_link' => true)); }
    wp_safe_redirect(admin_url('admin.php?page=popwood-wp-api&history_saved=1'));
    exit;
});

function popwood_history_admin($rate) {
    ?>
    <h2>Historical Market Rates</h2>
    <h3>Verified Historical Rates</h3>
    <p>Daily rates carry forward the last saved rate until a new rate is published. Dates and chart buckets use UTC. Simulated history is disabled in the live API. Add genuine past observations below; corrections recalculate carried-forward days until the next manual publication. Reusing a market, wood type, and timestamp corrects that observation.</p>
    <?php if (isset($_GET['history_saved'])) : ?><div class="notice notice-success"><p>Historical rate saved.</p></div><?php endif; ?>
    <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
        <?php wp_nonce_field('popwood_history_save'); ?>
        <input type="hidden" name="action" value="popwood_history_save" />
        <input type="hidden" name="history[currency]" value="INR" />
        <input type="hidden" name="history[unit]" value="Qtl" />
        <?php popwood_wp_api_text_input('history[market]', 'Market', $rate['market']); ?>
        <?php popwood_wp_api_text_input('history[wood_type]', 'Wood Type', $rate['wood_type']); ?>
        <?php popwood_wp_api_text_input('history[price]', 'Published rate (Rs/Qtl)', ''); ?>
        <p><label>Publication date/time (UTC)<br /><input type="datetime-local" name="history[recorded_at]" required /></label></p>
        <?php submit_button('Save Historical Rate', 'secondary'); ?>
    </form>
    <p><code><?php echo esc_html(rest_url('popwood/v1/rates/history?period=15d')); ?></code></p>
    <?php
}
