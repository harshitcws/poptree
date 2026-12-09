<?php
// Isolated SQL integration tests. SQLite executes the queries with MySQL upsert/lock adapters.
// Run with PHP's pdo_sqlite extension enabled; no live WordPress/Firebase data is touched.
define('ABSPATH', __DIR__ . '/');
define('ARRAY_A', 'ARRAY_A');
class WP_Error {
    public function __construct(public $code, public $message, public $data = null) {}
    public function get_error_message() { return $this->message; }
}
function is_wp_error($value) { return $value instanceof WP_Error; }
function sanitize_text_field($value) { return trim(strip_tags((string) $value)); }
function wp_json_encode($value) { return json_encode($value); }
function get_option($name, $default = false) {
    return in_array($name, array('popwood_rate_history_schema', 'popwood_rate_daily_schema'), true) ? '1' : ($GLOBALS['options'][$name] ?? $default);
}
function update_option($name, $value, $autoload = null) { $GLOBALS['options'][$name] = $value; return true; }
function add_action($name, $callback) { $GLOBALS['actions'][$name][] = $callback; }
function register_activation_hook($file, $callback) { $GLOBALS['activate'] = $callback; }
function register_deactivation_hook($file, $callback) { $GLOBALS['deactivate'] = $callback; }
function plugin_dir_path($file) { return dirname($file) . '/'; }
function current_user_can($capability) { return $GLOBALS['is_admin'] ?? false; }
function wp_die($message, ...$args) { throw new RuntimeException($message); }
function check_admin_referer($action) { if (empty($GLOBALS['valid_nonce'])) { wp_die('Bad nonce'); } }
function current_time($format) { return gmdate('Y-m-d H:i:s'); }
function wp_next_scheduled($hook) { return $GLOBALS['scheduled'][$hook][0] ?? false; }
function wp_schedule_event($time, $period, $hook) { $GLOBALS['schedule_calls'][] = $hook; $GLOBALS['scheduled'][$hook] = array($time, $period); }
function wp_clear_scheduled_hook($hook) { unset($GLOBALS['scheduled'][$hook]); }
function rest_ensure_response($data) { return new class($data) {
    public $headers = array();
    public function __construct(public $data) {}
    public function header($key, $value) { $this->headers[$key] = $value; }
}; }

class TestRateDatabase {
    public $prefix = 'test_'; public $last_error = ''; public $deny_lock = false;
    public $fail_daily = false; public $fail_reads = false; public $locks = 0; public $pdo;
    public function __construct() {
        $this->pdo = new PDO('sqlite::memory:');
        $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $this->pdo->sqliteCreateFunction('YEARWEEK', function ($date, $mode) { return (new DateTimeImmutable($date))->format('oW'); }, 2);
        $this->pdo->exec('CREATE TABLE test_popwood_rate_history (id INTEGER PRIMARY KEY AUTOINCREMENT, series_key TEXT, market TEXT, wood_type TEXT, currency TEXT, unit TEXT, price TEXT, recorded_at TEXT, UNIQUE(series_key,recorded_at))');
        $this->pdo->exec('CREATE TABLE test_popwood_rate_daily (series_key TEXT, rate_date TEXT, price TEXT, source TEXT, source_recorded_at TEXT, recorded_at TEXT, updated_at TEXT, PRIMARY KEY(series_key,rate_date))');
    }
    public function prepare($sql, ...$args) {
        $i = 0;
        return preg_replace_callback('/%[%sd]/', function ($match) use ($args, &$i) {
            return $match[0] === '%%' ? '%' : $this->pdo->quote((string) $args[$i++]);
        }, $sql);
    }
    public function query($sql) {
        $this->last_error = '';
        if ($this->fail_daily && str_starts_with($sql, 'INSERT INTO test_popwood_rate_daily')) { $this->last_error = 'Injected daily write failure'; return false; }
        if ($sql === 'START TRANSACTION') { $sql = 'BEGIN TRANSACTION'; }
        if (str_contains($sql, 'ON DUPLICATE KEY UPDATE')) {
            $key = str_contains($sql, 'INSERT INTO test_popwood_rate_daily') ? 'series_key,rate_date' : 'series_key,recorded_at';
            $sql = str_replace('ON DUPLICATE KEY UPDATE', "ON CONFLICT($key) DO UPDATE SET", $sql);
            $sql = preg_replace('/VALUES\((\w+)\)/i', 'excluded.$1', $sql);
        }
        try { return $this->pdo->exec($sql); }
        catch (Throwable $error) { $this->last_error = $error->getMessage(); return false; }
    }
    public function get_results($sql, $type = null) {
        $this->last_error = '';
        if ($this->fail_reads) { $this->last_error = 'Injected read failure'; return null; }
        $sql = str_replace("DATE_FORMAT(rate_date,'%Y-%m')", "strftime('%Y-%m',rate_date)", $sql);
        try { return $this->pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC); }
        catch (Throwable $error) { $this->last_error = $error->getMessage(); return null; }
    }
    public function get_row($sql, $type) { return ($this->get_results($sql) ?: array())[0] ?? null; }
    public function get_var($sql) {
        $this->last_error = '';
        if (str_starts_with($sql, 'SELECT GET_LOCK')) { if ($this->deny_lock) { return 0; } $this->locks++; return 1; }
        if (str_starts_with($sql, 'SELECT RELEASE_LOCK')) { $this->locks--; return 1; }
        $row = $this->get_row($sql, ARRAY_A);
        return $row ? array_values($row)[0] : null;
    }
}
$wpdb = new TestRateDatabase();
require __DIR__ . '/../wordpress/popwood-wp-api/popwood-wp-api.php';
$checks = 0;
function verify($condition, $message) { global $checks; $checks++; if (!$condition) { throw new RuntimeException($message); } }
function stamp($value) { return new DateTimeImmutable($value, new DateTimeZone('UTC')); }
function rows($series) {
    global $wpdb;
    return $wpdb->get_results($wpdb->prepare('SELECT * FROM test_popwood_rate_daily WHERE series_key = %s ORDER BY rate_date', popwood_history_key($series)), ARRAY_A);
}
function publish($series, $price, $date, $now = null) {
    $clock = stamp($now ?: $date);
    $record = popwood_history_validate(array_merge($series, array('price' => $price)), stamp($date)->format('Y-m-d\TH:i'), $clock);
    return is_wp_error($record) ? $record : popwood_daily_publish($record, $clock);
}
$series = array('market'=>'Daily Test', 'wood_type'=>'Poplar', 'currency'=>'INR', 'unit'=>'Qtl');
verify(publish($series, '1425.1234', '2026-01-01T09:30:00Z') === true, 'First authorized publication saves');
$first = rows($series)[0];
verify($first['source'] === 'manual' && $first['rate_date'] === '2026-01-01', 'Manual day stored with date');
$next = popwood_daily_sync($series, stamp('2026-01-02T00:00:00Z'));
verify($next['price'] === '1425.1234' && $next['source'] === 'carried_forward', 'Midnight uses exact previous price');
verify($next['source_recorded_at'] === '2026-01-01 09:30:00' && $next['recorded_at'] === '2026-01-02 00:00:00', 'Effective and manual timestamps are distinct');
verify(rows($series)[0] === $first, 'Fallback does not overwrite previous dates');
popwood_daily_sync($series, stamp('2026-01-02T21:00:00Z'));
verify(count(rows($series)) === 2 && rows($series)[1]['updated_at'] === '2026-01-02 00:00:00', 'Retries preserve row count and write timestamp');
verify(publish($series, '1500.5678', '2026-01-06T13:05:00Z') === true, 'Manual update after skipped cron days');
$daily = rows($series);
verify(count($daily) === 6, 'All skipped days catch up before manual price change');
foreach (array_slice($daily, 1, 4) as $day) { verify($day['price'] === '1425.1234', 'Gap days must not inherit the new price'); }
verify($daily[5]['price'] === '1500.5678' && $daily[5]['source'] === 'manual', 'Today immediately switches to the new price');
verify(publish($series, '1510', '2026-01-06T14:00:00Z') === true, 'Second same-day publication');
verify(count(rows($series)) === 6 && rows($series)[5]['price'] === '1510', 'One daily row, latest manual price');
verify((int)$wpdb->get_var('SELECT COUNT(*) FROM test_popwood_rate_history') === 3, 'Intraday manual publications are retained');
verify(popwood_daily_sync($series, stamp('2026-01-07T02:00:00Z'))['price'] === '1510', 'Next day carries newly published price');
$snapshot = rows($series);
for ($i=0; $i<20; $i++) { popwood_daily_sync($series, stamp('2026-01-07T02:00:00Z')); }
verify(rows($series) === $snapshot && $wpdb->locks === 0, 'Repeated cron/API reads are idempotent and release locks');
$wpdb->deny_lock = true;
verify(is_wp_error(publish($series, '9999', '2026-01-07T03:00:00Z')), 'Competing writer cannot bypass the lock');
$wpdb->deny_lock = false;
verify(rows($series) === $snapshot, 'Denied writer does not change saved data');
$wpdb->fail_daily = true;
verify(is_wp_error(publish($series, '9999', '2026-01-07T03:00:00Z')), 'Storage errors reject publication');
$wpdb->fail_daily = false;
verify(rows($series) === $snapshot && (int)$wpdb->get_var('SELECT COUNT(*) FROM test_popwood_rate_history') === 3, 'Failed publication rolls back history and daily changes');
$wpdb->fail_reads = true;
verify(is_wp_error(popwood_daily_sync($series, stamp('2026-01-08T00:00:00Z'))), 'Read error is not reported as empty history');
$wpdb->fail_reads = false;
verify($wpdb->locks === 0, 'Error paths release the market lock');

$other = array_merge($series, array('market'=>'Other Market'));
verify(popwood_daily_sync($other, stamp('2026-01-07T00:00:00Z')) === null, 'No saved rate means no invented default');
publish($other, '777', '2026-01-05T09:00:00Z');
verify(popwood_daily_sync($other, stamp('2026-01-07T00:00:00Z'))['price'] === '777', 'Market series remain isolated');
verify(rows($series) === $snapshot, 'Another market cannot change the original series');
verify(publish($series,'1430','2026-01-02T10:00:00Z','2026-01-07T03:00:00Z') === true, 'Authorized historical correction is applied');
$corrected = rows($series);
verify($corrected[0] === $snapshot[0], 'Historical correction leaves earlier days unchanged');
verify($corrected[2]['price'] === '1430' && $corrected[4]['price'] === '1430', 'Correction updates subsequent carry-forward dates');
verify($corrected[5] === $snapshot[5] && $corrected[6] === $snapshot[6], 'Later manual publication stops correction propagation');

$legacy = array_merge($series, array('market'=>'Legacy'));
$seed = array_merge($legacy, array('price'=>'1320.25'));
$one = popwood_daily_sync($legacy, stamp('2026-02-01T09:00:00Z'), $seed);
verify($one['source'] === 'legacy_saved' && $one['source_recorded_at'] === null, 'Undated saved setting does not invent a publication timestamp');
popwood_daily_sync($legacy, stamp('2026-02-02T00:00:00Z'), $seed);
$legacyBefore = rows($legacy);
popwood_daily_sync($legacy, stamp('2026-02-04T00:00:00Z'), $seed);
verify(array_slice(rows($legacy),0,2) === $legacyBefore, 'Legacy carry-forward preserves prior dates and timestamps');
verify(count(rows($legacy)) === 4 && rows($legacy)[3]['price'] === '1320.25', 'Legacy saved rate carries forward without pre-dating its first observation');

$leap = array_merge($series, array('market'=>'Leap'));
publish($leap,'1400','2024-02-28T23:59:00Z');
popwood_daily_sync($leap, stamp('2024-03-01T05:30:00+05:30'));
verify(array_column(rows($leap), 'rate_date') === array('2024-02-28','2024-02-29','2024-03-01'), 'Leap day and offset clocks use UTC boundaries');
$year = array_merge($series, array('market'=>'Year'));
publish($year,'1400','2025-12-31T23:59:00Z');
popwood_daily_sync($year,stamp('2026-01-01T00:01:00Z'));
verify(rows($year)[1]['rate_date'] === '2026-01-01', 'Year boundary carries forward');
verify(is_wp_error(publish($year,'-1','2026-01-01T10:00:00Z')), 'Invalid price is rejected');
verify(is_wp_error(publish($year,'1400','2026-01-02T10:00:00Z','2026-01-01T10:00:00Z')), 'Future publications rejected');

// Actual endpoint responses, using dates relative to the test clock so tests never expire.
$apiSeries = array_merge($series,array('market'=>'API Market'));
$today = popwood_daily_now();
$yesterday = $today->modify('-1 day')->setTime(9,30);
publish($apiSeries,'1425.1234',$yesterday->format('c'));
$GLOBALS['options'][POPWOOD_WP_API_OPTION] = array('primary_rate'=>array_merge($apiSeries,array('price'=>'1425.1234')));
$GLOBALS['options']['popwood_rate_history_demo'] = '1';
$dashboard = popwood_wp_api_dashboard();
$rates = popwood_wp_api_rates();
verify($dashboard->data['data']['primary_rate'] === $rates->data['data']['primary_rate'], 'Role dashboards and Market API share the same record');
$current = $rates->data['data']['primary_rate'];
verify($current['price'] === '1425.1234' && $current['rate_date'] === $today->format('Y-m-d') && $current['is_carried_forward'], 'Today shows yesterday price as carried forward');
verify(str_contains($dashboard->headers['Cache-Control'],'no-store'), 'Current rate responses bypass caches');
$request = new class { public $period = '15d'; public function get_param($key) { return $key === 'period' ? $this->period : null; } };
$response = popwood_history_get($request)->data['data'];
verify(count($response['points']) === 2 && end($response['points'])['price'] === (float)$current['price'], 'Chart daily close matches current rate');
verify(end($response['points'])['source'] === 'carried_forward' && !$response['contains_simulated'], 'Chart never generates demo points even when legacy switch is on');
verify($response['total_records'] === 2, 'Historical record count includes carried-forward dates');
verify(popwood_history_save_rate(array_merge($apiSeries,array('price'=>'1500')), $today->format('Y-m-d\TH:i')) === true, 'Admin publication updates stored daily rate');
$updated = popwood_wp_api_dashboard()->data['data']['primary_rate'];
verify($updated['price'] === '1500' && !$updated['is_carried_forward'], 'New manual publication immediately takes precedence over yesterday');
$response = popwood_history_get($request)->data['data'];
verify(count($response['points']) === 2 && end($response['points'])['price'] === 1500.0, 'Manual update replaces today close, not the prior day');

$long = array_merge($series,array('market'=>'Long History'));
$start = $today->modify('-5 years')->setTime(0,0);
publish($long,'1450',$start->format('c'));
popwood_daily_sync($long,$today);
$GLOBALS['options'][POPWOOD_WP_API_OPTION] = array('primary_rate'=>array_merge($long,array('price'=>'1450')));
foreach (array('15d'=>15,'1m'=>32,'6m'=>185,'1y'=>54,'5y'=>61) as $period=>$max) {
    $request->period=$period; $history = popwood_history_get($request)->data['data'];
    verify(count($history['points']) <= $max && count($history['points']) > 0, 'Bounded real daily history for ' . $period);
    foreach ($history['points'] as $point) { verify($point['price'] === 1450.0 && !$point['is_demo'], 'Long ranges keep the saved price'); }
}
$count = count(rows($long));
verify(popwood_daily_run() === true, 'Scheduled job catches up every stored market');
verify(count(rows($long)) === $count, 'Cron and API cannot duplicate daily records');
popwood_daily_schedule(); popwood_daily_schedule();
verify(count($GLOBALS['schedule_calls']) === 1, 'Only one scheduled daily job');
$schedule = $GLOBALS['scheduled']['popwood_daily_rates'];
verify($schedule[1] === 'daily' && gmdate('H:i:s',$schedule[0]) === '00:00:00', 'Cron scheduled for UTC midnight');
$GLOBALS['deactivate']();
verify(!wp_next_scheduled('popwood_daily_rates'), 'Deactivation clears the schedule');
try { popwood_wp_api_save(); verify(false,'Anonymous current-rate write allowed'); }
catch (RuntimeException $error) { verify($error->getMessage() === 'Permission denied.','Current-rate changes require admin'); }
$GLOBALS['is_admin']=true;
try { popwood_wp_api_save(); verify(false,'Missing nonce accepted'); }
catch (RuntimeException $error) { verify($error->getMessage() === 'Bad nonce','Current-rate changes require nonce'); }
echo "Passed $checks daily-rate SQL checks.\n";
