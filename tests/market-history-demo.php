<?php
require __DIR__ . '/market-history-plugin.php';
$baselineChecks = $checks;
$series = array('market' => 'Test Market', 'wood_type' => 'Poplar', 'currency' => 'INR', 'unit' => 'Qtl');
$rate = array_merge($series, array('price' => '1,420.125'));
$now = new DateTimeImmutable('2026-09-24T12:00:00Z');
$range = popwood_history_range('6m', $now);
$writesBefore = $wpdb->queries;
verify(popwood_history_demo_enabled() === false, 'Demo mode must be opt-in');
verify(popwood_history_demo_overlay(array(), $series, $rate, $range, false)['points'] === array(), 'Disabled mode returns no fabricated data');
$demo = popwood_history_demo_overlay(array(), $series, $rate, $range, true);
verify(count($demo['points']) === 185, 'Six calendar months contain daily points and actual current rate');
verify($demo['contains_simulated'] && $demo['source'] === 'mixed_demo', 'Demo response marked internally');
verify($demo['simulated_points'] === 184, 'Actual current point not counted as simulated');
verify(end($demo['points'])['price'] === 1420.125, 'Actual rate must remain exact and outside bands if necessary');
verify(end($demo['points'])['source'] === 'current_rate' && !end($demo['points'])['is_demo'], 'Current rate provenance');
verify(end($demo['points'])['timestamp_kind'] === 'observed_at', 'Do not present retrieval time as verified publication time');
verify($demo === popwood_history_demo_overlay(array(), $series, $rate, $range, true), 'Repeated requests must not regenerate random history');
$oneMonth = popwood_history_demo_overlay(array(), $series, $rate, popwood_history_range('1m', $now), true);
verify(array_slice($demo['points'], -count($oneMonth['points'])) === $oneMonth['points'], 'Overlapping periods must show identical observations');
foreach (array('2026-09-24', '2024-03-31', '2024-02-29', '2025-01-01') as $date) {
    $clock = new DateTimeImmutable($date . 'T12:00:00Z');
    foreach (array('1420.125', '1350', '1900') as $currentPrice) {
        $rows = popwood_history_demo_overlay(array(), $series, array_merge($rate, array('price' => $currentPrice)), popwood_history_range('6m', $clock), true)['points'];
        $month1 = popwood_history_demo_month($clock->setTime(0, 0), 1);
        $month3 = popwood_history_demo_month($clock->setTime(0, 0), 3);
        $last = null; $deltas = array();
        foreach ($rows as $row) {
            $stamp = new DateTimeImmutable($row['recorded_at']);
            verify($stamp <= $clock, 'Never create future data');
            if (!$row['is_demo']) { continue; }
            $bounds = $stamp >= $month1 ? array(1300, 1400) : ($stamp >= $month3 ? array(1400, 1500) : array(1500, 1650));
            verify($row['price'] >= $bounds[0] && $row['price'] <= $bounds[1], 'Simulated price outside requested age band');
            verify($row['source'] === 'simulated' && str_starts_with($row['id'], 'demo-v1-'), 'Every simulated observation needs provenance');
            if ($last !== null) { $deltas[] = $row['price'] - $last; }
            $last = $row['price'];
        }
        verify(max(array_map('abs', $deltas)) < 20, 'No unrealistic daily jumps between simulated observations');
        verify(count(array_filter($deltas, fn($d) => $d > 0)) > 10 && count(array_filter($deltas, fn($d) => $d < 0)) > 10, 'Natural fluctuations in both directions');
        verify(end($rows)['price'] === (float) $currentPrice, 'Live rate must never be clamped to a demo band');
    }
}
$verified = array(array('id'=>'real', 'recorded_at'=>'2026-07-22T08:00:00Z', 'price'=>1789.1234, 'source'=>'verified', 'is_demo'=>false, 'timestamp_kind'=>'published_at'));
foreach (array('15d', '1m', '6m', '1y', '5y') as $period) {
    $rangeForPeriod = popwood_history_range($period, $now);
    $input = $period === '15d' || $period === '1m' ? array() : $verified;
    $result = popwood_history_demo_overlay($input, $series, $rate, $rangeForPeriod, true);
    verify(count($result['points']) <= 200, 'Long-range responses remain bounded');
    $bucketKeys = array_map(fn($row) => popwood_history_demo_bucket(new DateTimeImmutable($row['recorded_at']), $rangeForPeriod['resolution']), $result['points']);
    verify(count($bucketKeys) === count(array_unique($bucketKeys)), 'No duplicate daily/weekly/monthly observations');
    if ($input) {
        $found = array_values(array_filter($result['points'], fn($row) => $row['id'] === 'real'));
        verify(count($found) === 1 && $found[0] === $verified[0], 'Real record wins even when outside simulated bands');
    }
    foreach ($result['points'] as $point) {
        verify($point['recorded_at'] >= $result['demo_metadata']['coverage_start_at'] || !$point['is_demo'], 'No invented history beyond six months');
    }
}
$publishedToday = array(array('id'=>'today', 'recorded_at'=>'2026-09-24T08:22:00Z', 'price'=>1420.125, 'source'=>'verified', 'is_demo'=>false, 'timestamp_kind'=>'published_at'));
$result = popwood_history_demo_overlay($publishedToday, $series, $rate, $range, true);
verify(end($result['points']) === $publishedToday[0], 'Retain the real current publication timestamp when available');
verify(popwood_history_demo_overlay($verified, $series, $rate, $range, false)['points'] === $verified, 'Disabling demo immediately returns real-only history');
verify(popwood_history_demo_overlay(array(), array_merge($series, array('market'=>'Other market')), $rate, $range, true)['points'] === array(), 'No leaking current price or demo series between markets');
foreach (array('', '0', 'not-a-price') as $bad) {
    verify(popwood_history_demo_overlay($verified, $series, array_merge($rate, array('price'=>$bad)), $range, true)['points'] === $verified, 'Do not fabricate a missing current rate');
}
verify($wpdb->queries === $writesBefore, 'Demo generation never reads or writes database records');
$GLOBALS['is_admin'] = false;
try { popwood_history_demo_save_settings(); verify(false, 'Anonymous demo setting change'); }
catch (RuntimeException $error) { verify($error->getMessage() === 'Permission denied.', 'Demo switch requires admin capability'); }
$GLOBALS['is_admin'] = true; $GLOBALS['valid_nonce'] = false;
try { popwood_history_demo_save_settings(); verify(false, 'Demo setting missing CSRF protection'); }
catch (RuntimeException $error) { verify($error->getMessage() === 'Bad nonce', 'Demo switch validates nonce'); }
$GLOBALS['valid_nonce'] = true; $_POST = array('demo_enabled'=>'1');
popwood_history_demo_save_settings(); verify(popwood_history_demo_enabled(), 'Admin can enable demo');
$GLOBALS['test_current_data'] = array('primary_rate' => $rate);
$wpdb->rows = array();
$request = new class { public function get_param($name) { return $name === 'period' ? '6m' : null; } };
$response = popwood_history_get($request)->data['data'];
verify(!$response['contains_simulated'] && !$response['demo_enabled'], 'Live endpoint must ignore the legacy demo setting');
verify($response['total_records'] === 0, 'Simulated points must not inflate real database record count');
$_POST = array(); popwood_history_demo_save_settings();
verify(!popwood_history_demo_enabled(), 'Admin can disable demo');
verify(popwood_history_get($request)->data['data']['points'] === array(), 'Public endpoint returns empty real dataset after demo disabled');
echo 'Passed ' . ($checks - $baselineChecks) . " demo checks.\n";
