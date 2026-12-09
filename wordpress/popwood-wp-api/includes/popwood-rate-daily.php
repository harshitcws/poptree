<?php
if (!defined('ABSPATH')) { exit; }

function popwood_daily_now() {
    return new DateTimeImmutable('now', new DateTimeZone('UTC'));
}

function popwood_daily_table() {
    global $wpdb;
    return $wpdb->prefix . 'popwood_rate_daily';
}

function popwood_daily_install() {
    if (get_option('popwood_rate_daily_schema') === '1') { return true; }
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    $table = popwood_daily_table();
    $collate = $wpdb->get_charset_collate();
    dbDelta("CREATE TABLE $table (
        series_key char(64) NOT NULL,
        rate_date date NOT NULL,
        price decimal(18,4) NOT NULL,
        source varchar(24) NOT NULL,
        source_recorded_at datetime DEFAULT NULL,
        recorded_at datetime NOT NULL,
        updated_at datetime NOT NULL,
        PRIMARY KEY  (series_key,rate_date)
    ) ENGINE=InnoDB $collate;");
    if ($wpdb->last_error) { return false; }
    $history = popwood_history_table();
    $engine = $wpdb->get_var($wpdb->prepare('SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s', $history));
    if ($wpdb->last_error || !$engine) { return false; }
    // Older installations used the host default engine. Both tables must support rollback.
    if (strtolower($engine) !== 'innodb' && $wpdb->query("ALTER TABLE $history ENGINE=InnoDB") === false) { return false; }
    update_option('popwood_rate_daily_schema', '1', false);
    return true;
}

function popwood_daily_error() {
    return new WP_Error('popwood_daily_storage', 'The current market rate could not be synchronized. Please retry.', array('status' => 503));
}

// Serialize cron, API catch-up and admin publication for the same market.
function popwood_daily_locked($series, $callback) {
    global $wpdb;
    if (!popwood_history_install() || !popwood_daily_install()) { return popwood_daily_error(); }
    $name = 'pw-rate-' . substr(hash('sha256', $wpdb->prefix . popwood_history_key($series)), 0, 48);
    if ((string) $wpdb->get_var($wpdb->prepare('SELECT GET_LOCK(%s, 10)', $name)) !== '1') { return popwood_daily_error(); }
    try {
        if ($wpdb->query('START TRANSACTION') === false) { return popwood_daily_error(); }
        $result = $callback();
        if (is_wp_error($result)) { $wpdb->query('ROLLBACK'); return $result; }
        if ($wpdb->query('COMMIT') === false) { $wpdb->query('ROLLBACK'); return popwood_daily_error(); }
        return $result;
    } catch (Throwable $error) {
        $wpdb->query('ROLLBACK');
        return popwood_daily_error();
    } finally {
        $wpdb->get_var($wpdb->prepare('SELECT RELEASE_LOCK(%s)', $name));
    }
}

// No interpolation: a day's closing rate is its last publication, otherwise the previous close.
function popwood_daily_build($observations, $start, $end, $anchor = null) {
    $index = 0;
    $latest = $anchor;
    $utc = new DateTimeZone('UTC');
    $end = $end->setTimezone($utc);
    for ($day = $start->setTimezone($utc)->setTime(0, 0); $day <= $end; $day = $day->modify('+1 day')) {
        $date = $day->format('Y-m-d');
        while (isset($observations[$index]) && $observations[$index]['recorded_at'] <= $end->format('Y-m-d H:i:s') &&
            substr($observations[$index]['recorded_at'], 0, 10) <= $date) {
            $latest = $observations[$index++];
        }
        if (!$latest) { continue; }
        $published = array_key_exists('source_recorded_at', $latest) ? $latest['source_recorded_at'] : $latest['recorded_at'];
        $manual = substr($published ?: '', 0, 10) === $date && ($latest['source'] ?? 'manual') === 'manual';
        $legacy = ($latest['source'] ?? '') === 'legacy_saved' && substr($latest['recorded_at'], 0, 10) === $date;
        yield array('rate_date' => $date, 'price' => $latest['price'],
            'source' => $manual ? 'manual' : ($legacy ? 'legacy_saved' : 'carried_forward'),
            'source_recorded_at' => ($latest['source'] ?? '') === 'legacy_saved' ? null : $published,
            'recorded_at' => $manual || $legacy ? $latest['recorded_at'] : $day->format('Y-m-d H:i:s'));
    }
}

function popwood_daily_sync_locked($series, $now, $from = null, $seed = null) {
    global $wpdb;
    $key = popwood_history_key($series);
    $table = popwood_daily_table();
    $history = popwood_history_table();
    $today = $now->format('Y-m-d');
    $last = $wpdb->get_row($wpdb->prepare("SELECT * FROM $table WHERE series_key = %s AND rate_date <= %s ORDER BY rate_date DESC LIMIT 1", $key, $today), ARRAY_A);
    if ($wpdb->last_error) { return popwood_daily_error(); }
    if ($last && $last['rate_date'] === $today && !$from) { return $last; }
    $start = $from ? substr($from, 0, 10) : ($last ? $last['rate_date'] : null);
    if (!$start) {
        $first = $wpdb->get_var($wpdb->prepare("SELECT MIN(recorded_at) FROM $history WHERE series_key = %s AND recorded_at <= %s", $key, $now->format('Y-m-d H:i:s')));
        if ($wpdb->last_error) { return popwood_daily_error(); }
        $start = $first ? substr($first, 0, 10) : $today;
    }
    $anchor = $wpdb->get_row($wpdb->prepare("SELECT * FROM $history WHERE series_key = %s AND recorded_at < %s ORDER BY recorded_at DESC LIMIT 1", $key, $start . ' 00:00:00'), ARRAY_A);
    if ($wpdb->last_error) { return popwood_daily_error(); }
    $observations = $wpdb->get_results($wpdb->prepare("SELECT price,recorded_at FROM $history WHERE series_key = %s AND recorded_at BETWEEN %s AND %s ORDER BY recorded_at ASC", $key, $start . ' 00:00:00', $now->format('Y-m-d H:i:s')), ARRAY_A);
    if ($wpdb->last_error) { return popwood_daily_error(); }
    if (!$anchor && $last && $last['rate_date'] <= $start) {
        $anchor = $last;
        // Keep the original manual publication, not the rollover timestamp.
        if ($anchor['source_recorded_at']) { $anchor['recorded_at'] = $anchor['source_recorded_at']; $anchor['source'] = 'manual'; }
    }
    if (!$anchor && !$observations && $seed) {
        $valid = popwood_history_validate($seed, $now->format('Y-m-d\TH:i'), $now);
        if (!is_wp_error($valid)) {
            // Legacy settings have no trustworthy publication date. Start today only.
            $anchor = array('price' => $valid['price'], 'recorded_at' => $now->format('Y-m-d H:i:s'), 'source_recorded_at' => null, 'source' => 'legacy_saved');
        }
    }
    $existing = $wpdb->get_results($wpdb->prepare("SELECT * FROM $table WHERE series_key = %s AND rate_date BETWEEN %s AND %s", $key, $start, $today), ARRAY_A);
    if ($wpdb->last_error) { return popwood_daily_error(); }
    $by_date = array_column($existing ?: array(), null, 'rate_date');
    $price_key = function ($value) {
        $parts = explode('.', (string) $value, 2);
        return ltrim($parts[0], '0') . '.' . rtrim($parts[1] ?? '', '0');
    };
    $current = null;
    foreach (popwood_daily_build($observations ?: array(), new DateTimeImmutable($start, new DateTimeZone('UTC')), $now, $anchor) as $row) {
        $old = $by_date[$row['rate_date']] ?? null;
        $changed = !$old || $price_key($old['price']) !== $price_key($row['price']);
        foreach (array('source', 'source_recorded_at', 'recorded_at') as $field) { $changed = $changed || !$old || $old[$field] !== $row[$field]; }
        $row['updated_at'] = $changed ? $now->format('Y-m-d H:i:s') : $old['updated_at'];
        $row['series_key'] = $key;
        if ($changed) {
            $result = $wpdb->query($wpdb->prepare(
                "INSERT INTO $table (series_key,rate_date,price,source,source_recorded_at,recorded_at,updated_at)
                 VALUES (%s,%s,%s,%s,NULLIF(%s,''),%s,%s) ON DUPLICATE KEY UPDATE
                 price=VALUES(price),source=VALUES(source),source_recorded_at=VALUES(source_recorded_at),recorded_at=VALUES(recorded_at),updated_at=VALUES(updated_at)",
                $key, $row['rate_date'], $row['price'], $row['source'], $row['source_recorded_at'] ?: '', $row['recorded_at'], $row['updated_at']
            ));
            if ($result === false) { return popwood_daily_error(); }
        }
        $current = $row;
    }
    return $current;
}

function popwood_daily_sync($series, $now = null, $seed = null) {
    $now = ($now ?: popwood_daily_now())->setTimezone(new DateTimeZone('UTC'));
    return popwood_daily_locked($series, function () use ($series, $now, $seed) {
        return popwood_daily_sync_locked($series, $now, null, $seed);
    });
}

function popwood_daily_publish($record, $now = null) {
    $series = popwood_history_series($record);
    $now = ($now ?: popwood_daily_now())->setTimezone(new DateTimeZone('UTC'));
    return popwood_daily_locked($series, function () use ($record, $series, $now) {
        // Fill missed days with the OLD price before publishing the new one.
        $caught_up = popwood_daily_sync_locked($series, $now);
        if (is_wp_error($caught_up)) { return $caught_up; }
        $saved = popwood_history_store_record($record);
        if (is_wp_error($saved)) { return $saved; }
        $result = popwood_daily_sync_locked($series, $now, $record['recorded_at']);
        return is_wp_error($result) ? $result : true;
    });
}

function popwood_daily_current_rate($rate) {
    $rate = array_merge($rate, popwood_history_series($rate));
    $daily = popwood_daily_sync(popwood_history_series($rate), null, $rate);
    if (is_wp_error($daily)) { return $daily; }
    if (!$daily) { $rate['price'] = ''; $rate['updated_label'] = 'Rate unavailable'; return $rate; }
    $iso = function ($stamp) { return $stamp ? str_replace(' ', 'T', $stamp) . 'Z' : null; };
    $rate['price'] = $daily['price'];
    $rate['rate_date'] = $daily['rate_date'];
    $rate['source'] = $daily['source'];
    $rate['is_carried_forward'] = $daily['source'] === 'carried_forward';
    $rate['recorded_at'] = $iso($daily['recorded_at']);
    $rate['updated_at'] = $iso($daily['updated_at']);
    $rate['last_manual_update_at'] = $iso($daily['source_recorded_at']);
    $rate['time_zone'] = 'UTC';
    $date = new DateTimeImmutable($daily['rate_date'], new DateTimeZone('UTC'));
    $rate['updated_label'] = 'Rate for ' . $date->format('d M Y') . ' (UTC)' . ($rate['is_carried_forward'] ? ' - carried forward' : '');
    return $rate;
}

function popwood_daily_schedule() {
    if (!wp_next_scheduled('popwood_daily_rates')) {
        wp_schedule_event(popwood_daily_now()->modify('tomorrow')->setTime(0, 0)->getTimestamp(), 'daily', 'popwood_daily_rates');
    }
}
add_action('init', 'popwood_daily_schedule');

function popwood_daily_run() {
    global $wpdb;
    if (!popwood_history_install() || !popwood_daily_install()) { return popwood_daily_error(); }
    $history = popwood_history_table();
    $series = $wpdb->get_results("SELECT DISTINCT market,wood_type,currency,unit FROM $history", ARRAY_A);
    if ($wpdb->last_error) { return popwood_daily_error(); }
    $data = popwood_wp_api_get_data();
    $primary = popwood_history_series($data['primary_rate']);
    $unique = array(popwood_history_key($primary) => $primary);
    foreach ($series ?: array() as $item) { $unique[popwood_history_key($item)] = $item; }
    foreach ($unique as $key => $item) {
        $result = popwood_daily_sync($item, null, $key === popwood_history_key($primary) ? $data['primary_rate'] : null);
        if (is_wp_error($result)) { return $result; }
    }
    return true;
}
add_action('popwood_daily_rates', function () {
    if (is_wp_error(popwood_daily_run())) { error_log('PopTree daily rate synchronization failed; the next API read will retry.'); }
});
