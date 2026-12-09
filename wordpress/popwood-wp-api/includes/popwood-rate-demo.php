<?php
if (!defined('ABSPATH')) { exit; }

function popwood_history_demo_enabled() {
    return get_option('popwood_rate_history_demo', '0') === '1';
}

function popwood_history_demo_bucket($stamp, $resolution) {
    return $stamp->format($resolution === 'month' ? 'Y-m' : ($resolution === 'week' ? 'o-W' : 'Y-m-d'));
}

function popwood_history_demo_month($today, $months) {
    $month = $today->modify('first day of this month')->modify('-' . $months . ' months');
    return $month->setDate((int) $month->format('Y'), (int) $month->format('m'), min((int) $today->format('d'), (int) $month->format('t')));
}

function popwood_history_demo_overlay($verified, $series, $rate, $range, $enabled) {
    $result = array('points' => $verified, 'demo_enabled' => (bool) $enabled,
        'contains_simulated' => false, 'simulated_points' => 0, 'source' => 'verified');
    if (!$enabled || popwood_history_key($series) !== popwood_history_key(popwood_history_series($rate))) { return $result; }
    $now = $range['end'];
    $current = popwood_history_validate($rate, $now->format('Y-m-d\TH:i'), $now);
    if (is_wp_error($current)) { return $result; }
    $price = (float) $current['price'];
    $today = $now->setTime(0, 0);
    $month1 = popwood_history_demo_month($today, 1);
    $month3 = popwood_history_demo_month($today, 3);
    $month6 = popwood_history_demo_month($today, 6);
    $days1 = (int) $month1->diff($today)->days;
    $days3 = (int) $month3->diff($today)->days;
    $days6 = (int) $month6->diff($today)->days;
    $key = popwood_history_key($series);
    $phase = hexdec(substr($key, 0, 6)) / 16777215 * 2 * M_PI;
    $buckets = array();

    // Repeatable, bounded demo observations only. Nothing in this function writes to storage.
    for ($day = $month6; $day < $today; $day = $day->modify('+1 day')) {
        $stamp = $day->setTime(9, 30);
        if ($stamp < $range['start'] || $stamp > $now) { continue; }
        $age = (int) $day->diff($today)->days;
        if ($age <= $days1) {
            $low = 1300; $high = 1400; $t = $age / $days1;
            $recent = max($low, min($high, $price));
            $baseline = $recent + ($high - $recent) * ($t * $t * (3 - 2 * $t)) - 22 * sin(M_PI * $t);
        } elseif ($age <= $days3) {
            $low = 1400; $high = 1500; $t = ($age - $days1) / ($days3 - $days1);
            $baseline = $low + ($high - $low) * ($t * $t * (3 - 2 * $t));
        } else {
            $low = 1500; $high = 1650; $t = ($age - $days3) / ($days6 - $days3);
            $baseline = $low + ($high - $low) * ($t * $t * (3 - 2 * $t));
        }
        $epochDay = (int) floor($stamp->getTimestamp() / 86400);
        $noise = hexdec(substr(hash('sha256', $key . ':' . $day->format('Y-m-d')), 0, 8)) / 4294967295 * 2 - 1;
        $wave = 9 * sin($epochDay * 0.77 + $phase) + 5 * sin($epochDay * 0.31 + $phase) + 2 * $noise;
        $demoPrice = round(max($low, min($high, $baseline + $wave * sin(M_PI * $t))), 2);
        $buckets[popwood_history_demo_bucket($stamp, $range['resolution'])] = array(
            'id' => 'demo-v1-' . substr($key, 0, 12) . '-' . $day->format('Y-m-d'),
            'recorded_at' => $stamp->format('Y-m-d\TH:i:s\Z'), 'price' => $demoPrice,
            'source' => 'simulated', 'is_demo' => true, 'timestamp_kind' => 'simulated',
        );
    }
    // A verified close always wins its day/week/month, even if a demo date is later.
    $currentPoint = null;
    foreach ($verified as $point) {
        $stamp = new DateTimeImmutable($point['recorded_at'], new DateTimeZone('UTC'));
        $buckets[popwood_history_demo_bucket($stamp, $range['resolution'])] = $point;
        if ($stamp->format('Y-m-d') === $today->format('Y-m-d') && (float) $point['price'] === $price) { $currentPoint = $point; }
    }
    // Keep today's stored price exact, even when it is outside the simulated bands.
    if (!$currentPoint) {
        $currentPoint = array('id' => 'current-' . substr($key, 0, 12), 'price' => $price,
            'recorded_at' => $now->format('Y-m-d\TH:i:s\Z'), 'source' => 'current_rate',
            'is_demo' => false, 'timestamp_kind' => 'observed_at');
    }
    $buckets[popwood_history_demo_bucket($now, $range['resolution'])] = $currentPoint;
    $points = array_values($buckets);
    usort($points, function ($a, $b) { return strcmp($a['recorded_at'], $b['recorded_at']); });
    $simulated = count(array_filter($points, function ($point) { return !empty($point['is_demo']); }));
    return array('points' => $points, 'demo_enabled' => true, 'contains_simulated' => $simulated > 0,
        'simulated_points' => $simulated, 'source' => $simulated ? 'mixed_demo' : 'verified',
        'demo_metadata' => array('generator' => 'popwood-demo-v1', 'coverage_start_at' => $month6->format('Y-m-d\TH:i:s\Z'),
            'purpose' => 'Chart testing only; simulated observations are not verified market prices.',
            'bands' => array('last_1_month' => array(1300, 1400), 'months_1_to_3' => array(1400, 1500), 'months_3_to_6' => array(1500, 1650))),
    );
}

function popwood_history_demo_save_settings() {
    if (!current_user_can('manage_options')) { wp_die('Permission denied.'); }
    check_admin_referer('popwood_history_demo_save');
    $enabled = isset($_POST['demo_enabled']) && $_POST['demo_enabled'] === '1';
    update_option('popwood_rate_history_demo', $enabled ? '1' : '0', false);
}

add_action('admin_post_popwood_history_demo_save', function () {
    popwood_history_demo_save_settings();
    wp_safe_redirect(admin_url('admin.php?page=popwood-wp-api&demo_saved=1'));
    exit;
});

function popwood_history_demo_admin() {
    ?>
    <h3>Demo History (Testing Only)</h3>
    <?php if (isset($_GET['demo_saved'])) : ?><div class="notice notice-success"><p>Demo history setting saved.</p></div><?php endif; ?>
    <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>">
        <?php wp_nonce_field('popwood_history_demo_save'); ?>
        <input type="hidden" name="action" value="popwood_history_demo_save" />
        <p><label><input type="checkbox" name="demo_enabled" value="1" <?php checked(popwood_history_demo_enabled()); ?> /> Enable simulated history for the primary market</label></p>
        <p>Fills missing historical periods for the last six months. Last month: Rs 1,300-1,400/Qtl; months 1-3: Rs 1,400-1,500/Qtl; months 3-6: Rs 1,500-1,650/Qtl. Today's rate stays real. Verified observations take priority.</p>
        <p>No simulated records are saved to the database. This affects the public API used by all app users, including older apps that may not display a demo label. Disable after testing to return to verified history only.</p>
        <?php submit_button('Save Demo Setting', 'secondary'); ?>
    </form>
    <?php
}
