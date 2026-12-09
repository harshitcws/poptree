<?php
// Isolated plugin tests. No WordPress installation or production database is used.
define('ABSPATH', __DIR__ . '/');
define('ARRAY_A', 'ARRAY_A');
class WP_Error {
    public function __construct(public $code, public $message, public $data = null) {}
    public function get_error_message() { return $this->message; }
}
function is_wp_error($value) { return $value instanceof WP_Error; }
function sanitize_text_field($value) { return trim(strip_tags((string) $value)); }
function wp_json_encode($value) { return json_encode($value); }
function get_option($name, $default = false) { return in_array($name, array('popwood_rate_history_schema', 'popwood_rate_daily_schema'), true) ? '1' : ($GLOBALS['test_options'][$name] ?? $default); }
function update_option($name, $value, $autoload = null) { $GLOBALS['test_options'][$name] = $value; $GLOBALS['option_writes'][] = $name; return true; }
function add_action($name, $callback) { $GLOBALS['actions'][$name][] = $callback; }
function current_user_can($capability) { return $GLOBALS['is_admin']; }
function wp_die($message) { throw new RuntimeException($message); }
function check_admin_referer($action) { $GLOBALS['nonce_checked'] = $action; if (!$GLOBALS['valid_nonce']) { wp_die('Bad nonce'); } }
function wp_unslash($input) { return $input; }
function esc_html($input) { return $input; }
function rest_ensure_response($data) { return new class($data) {
    public $headers = array();
    public function __construct(public $data) {}
    public function header($name, $value) { $this->headers[$name] = $value; }
}; }
function popwood_wp_api_get_data() { return $GLOBALS['test_current_data'] ?? array('primary_rate' => array('market' => 'Test Market', 'wood_type' => 'Poplar')); }
function register_rest_route($namespace, $route, $args) { $GLOBALS['registered'] = array($namespace, $route, $args); }
$wpdb = new class {
    public $prefix = 'test_'; public $last_error = ''; public $queries = array(); public $rows = array(); public $fail = false;
    public function prepare($sql, ...$args) { $this->queries[] = array($sql, $args); return $sql; }
    public function query($sql) { return $this->fail ? false : 1; }
    public function get_var($sql) { return str_contains($sql, 'GET_LOCK') || str_contains($sql, 'RELEASE_LOCK') ? 1 : count($this->rows); }
    public function get_row($sql, $type) { return $this->rows ? array_merge($this->rows[0], array('rate_date'=>gmdate('Y-m-d'))) : null; }
    public function get_results($sql, $type) { return $this->rows; }
};
require __DIR__ . '/../wordpress/popwood-wp-api/includes/popwood-rate-history.php';
$checks = 0;
function verify($condition, $message) { global $checks; $checks++; if (!$condition) { throw new RuntimeException($message); } }
$now = new DateTimeImmutable('2026-09-24T12:00:00Z');
$expected = array('15d'=>'2026-09-10', '1m'=>'2026-08-24', '6m'=>'2026-03-24', '1y'=>'2025-09-24', '5y'=>'2021-09-24');
foreach ($expected as $period => $start) {
    $range = popwood_history_range($period, $now);
    verify($range['start']->format('Y-m-d') === $start, 'Incorrect period: ' . $period);
    verify($range['end'] == $now, 'End must be the latest request time');
}
verify(popwood_history_range('1m', new DateTimeImmutable('2024-03-31T12:00:00Z'))['start']->format('Y-m-d') === '2024-02-29', 'Leap month clamping');
verify(popwood_history_range('1y', new DateTimeImmutable('2024-02-29T12:00:00Z'))['start']->format('Y-m-d') === '2023-02-28', 'Leap year clamping');
verify(popwood_history_range('1y', $now)['resolution'] === 'week', 'Annual query bounded by week');
verify(popwood_history_range('5y', $now)['resolution'] === 'month', 'Five years bounded by month');
verify(is_wp_error(popwood_history_range('99y', $now)), 'Unknown ranges denied');
$rate = array('market'=>'Test Market', 'wood_type'=>'Poplar', 'currency'=>'INR', 'unit'=>'Qtl', 'price'=>'1,450.1234');
$record = popwood_history_validate($rate, '2026-09-23T09:30', $now);
verify(!is_wp_error($record) && $record['price'] === '1450.1234', 'Exact decimal rate preserved');
verify($record['recorded_at'] === '2026-09-23 09:30:00', 'Explicit UTC timestamp preserved');
foreach (array('', '0', '-1', 'abc', 'NaN', '1e6', '1.23456') as $price) {
    verify(is_wp_error(popwood_history_validate(array_merge($rate, array('price'=>$price)), '2026-09-23T09:30', $now)), 'Invalid price: ' . $price);
}
foreach (array('not-a-date', '2026-02-30T09:00', '2027-09-23T09:30', '') as $date) {
    verify(is_wp_error(popwood_history_validate($rate, $date, $now)), 'Invalid or future date: ' . $date);
}
verify(is_wp_error(popwood_history_validate(array_merge($rate,array('unit'=>'Ton')), '2026-09-23T09:30',$now)), 'Do not invent unit conversion');
verify(is_wp_error(popwood_history_validate(array_merge($rate,array('currency'=>'USD')), '2026-09-23T09:30',$now)), 'Do not invent currency conversion');
verify(popwood_history_store_record(popwood_history_validate($rate, '2020-09-23T09:30')) === true, 'Valid observation saves');
$write = end($wpdb->queries);
verify(str_contains($write[0], 'ON DUPLICATE KEY UPDATE price'), 'Corrections must not duplicate observations');
verify(count($write[1]) === 7, 'All values bound as query parameters');
$wpdb->fail = true;
verify(is_wp_error(popwood_history_store_record(popwood_history_validate($rate, '2020-09-23T09:30'))), 'Storage failure reported');
$wpdb->fail = false;
foreach (array('15d','1y','5y') as $period) {
    $wpdb->rows = array(array('rate_date'=>'2026-09-23', 'price'=>'1450.1234', 'recorded_at'=>'2026-09-23 09:30:00',
        'source'=>'manual', 'source_recorded_at'=>'2026-09-23 09:30:00', 'updated_at'=>'2026-09-23 09:30:00'));
    $request = new class($period) { public function __construct(public $period) {} public function get_param($name) {return $name === 'period' ? $this->period : null;} };
    $response = popwood_history_get($request);
    verify($response->data['data']['points'][0]['price'] === 1450.1234, 'Exact stored price returned');
    verify($response->data['data']['points'][0]['recorded_at'] === '2026-09-23T09:30:00Z', 'Unambiguous response timezone');
    verify(str_contains($response->headers['Cache-Control'],'no-store'), 'History must not use stale HTTP cache');
    $read = end($wpdb->queries);
    verify(str_contains($read[0], 'LIMIT 200') && str_contains($read[0], 'MAX(rate_date)') && str_contains($read[0], 'BETWEEN %s AND %s'), 'Bounded daily closing query');
    verify($read[1][0] === $read[1][3], 'Inner and outer queries restricted to same market/wood series');
}
$wpdb->rows = array();
verify(popwood_history_get($request)->data['data']['points'] === array(), 'Empty history stays empty; no fabricated backfill');
$GLOBALS['actions']['rest_api_init'][0]();
verify($GLOBALS['registered'][2]['methods'] === 'GET', 'Public endpoint must be read-only');
$GLOBALS['is_admin'] = false; $GLOBALS['valid_nonce'] = false; $GLOBALS['nonce_checked'] = null;
try { $GLOBALS['actions']['admin_post_popwood_history_save'][0](); verify(false, 'Unauthorized admin write allowed'); }
catch (RuntimeException $error) { verify($error->getMessage() === 'Permission denied.', 'Admin capability enforced'); }
$GLOBALS['is_admin'] = true;
try { $GLOBALS['actions']['admin_post_popwood_history_save'][0](); verify(false, 'Invalid nonce accepted'); }
catch (RuntimeException $error) { verify($error->getMessage() === 'Bad nonce', 'CSRF nonce enforced'); }
echo "Passed $checks plugin checks.\n";
