<?php
// Browser fixtures exercise the actual PHP generator, with an isolated test current rate.
ob_start();
require __DIR__ . '/market-history-plugin.php';
ob_end_clean();
$series = array('market'=>'Poplar Market', 'wood_type'=>'Poplar', 'currency'=>'INR', 'unit'=>'Qtl');
$rate = array_merge($series, array('price'=>'1420.125'));
$fixtures = array();
foreach (array('15d','1m','6m','1y','5y') as $period) {
    $range = popwood_history_range($period, new DateTimeImmutable('2026-09-24T12:00:00Z'));
    $fixtures[$period] = array('success'=>true, 'data'=>array_merge(array(
        'period'=>$period, 'series'=>$series, 'resolution'=>$range['resolution'], 'time_zone'=>'UTC',
        'start_at'=>$range['start']->format('Y-m-d\TH:i:s\Z'), 'end_at'=>$range['end']->format('Y-m-d\TH:i:s\Z'), 'total_records'=>0,
    ), popwood_history_demo_overlay(array(), $series, $rate, $range, true)));
}
echo json_encode($fixtures);
