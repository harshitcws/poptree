# Market Rates and Automatic Daily Carry-Forward

## Database and Source of Truth

Market prices in this project are managed by the **WordPress backend**, not
Firestore. Firebase Authentication and Firestore continue to hold the existing
user and business data. Plugin **2.3.0** keeps one source for market prices;
it does not introduce a second, potentially conflicting Firestore rate collection.

All role dashboards use `useDashboardData` and the shared `/popwood/v1/dashboard`
endpoint. The Market screen uses that same current rate and `/rates/history`.
Both APIs now resolve stored daily rates from the same WordPress table.
The app's layout, chart, cards, navigation and role permissions are unchanged.

## Daily Behavior

1. An authorized admin publishes a positive INR/Qtl price in PopWood API.
   Current-rate saves use the server's current UTC time, not a backdated form date.
2. The original dated observation is retained in `popwood_rate_history`.
3. The daily close is upserted in `popwood_rate_daily`. A second update on the
   same day updates that day's close, without adding a second daily record.
4. Without another publication, each new UTC day copies the exact last saved
   price. No averaging, rounding, interpolation or random price generation occurs.
5. A later manual publication becomes the current price. Subsequent days inherit
   that price, while previous dates remain unchanged.
6. Missing days after delayed cron runs are filled from the relevant historical
   price. A new price must never be applied retroactively to the skipped days.

The `popwood_daily_rates` WordPress event is scheduled for midnight UTC every
day. Dashboard, rates and historical reads also perform idempotent catch-up.
This means a delayed scheduler cannot make the next successful API read stale.

An admin can explicitly correct an older publication using the Historical Market
Rates form. That authorized correction recalculates the affected carried-forward
days until the next manual publication. It does not alter unrelated markets or
earlier dates. Reusing a series and exact timestamp corrects that observation.

### Time Zone and Timestamps

**UTC** is the existing chart and publication convention, retained consistently
throughout this update. Midnight UTC is 05:30 in India. The server's PHP default
time zone, WordPress display time zone, and phone time zone do not change the
day key. Do not change this convention without a deliberate data migration.

- `rate_date`: the day the price applies to, `YYYY-MM-DD` in UTC.
- `recorded_at`: the publication time on a manual day, or midnight on a fallback day.
- `source_recorded_at`: original manual publication timestamp, retained across rollovers.
- `updated_at`: actual time the daily row was inserted or its contents changed.
- Repeated reads do not bump update timestamps or create duplicates.

## Stored Tables

`{prefix}popwood_rate_history` retains the original observation schema:

| Field | Purpose |
| --- | --- |
| id | Observation identifier |
| series_key | SHA-256 of normalized market, wood type, currency and unit |
| market, wood_type | Market/product names |
| currency, unit | INR and Qtl |
| price | Positive decimal(18,4) publication |
| recorded_at | UTC publication time |

Its unique `(series_key, recorded_at)` index preserves separate intraday
publications and prevents duplicate submissions of the same timestamp.

`{prefix}popwood_rate_daily` adds the daily projection:

| Field | Type | Purpose |
| --- | --- | --- |
| series_key | char(64) | Same market/product key as history |
| rate_date | date | UTC effective day |
| price | decimal(18,4) | Exact saved price |
| source | varchar(24) | `manual`, `carried_forward`, or `legacy_saved` |
| source_recorded_at | nullable datetime | Original manual timestamp |
| recorded_at | datetime | Publication/effective/first-observed time |
| updated_at | datetime | Actual last material change |

The primary key is `(series_key, rate_date)`, so duplicate daily records are
impossible. Admin publication and projection updates run in a database
transaction with a per-market MySQL advisory lock. Cron and API repair use the
same lock. Failures roll back and return a retryable error, not a fabricated rate.
Both tables use InnoDB. Installation converts an older non-InnoDB history table;
back up before upgrading and allow CREATE/ALTER permissions on these plugin tables.

## Migration and Demo Removal

Existing verified observations are preserved. Daily records start at the first
known dated publication and fill gaps through today. No dates before that first
publication are invented.

For a legacy installation with only an undated current setting and no history,
the saved price is recorded from the first observation day only. Its initial
source is `legacy_saved`, and `source_recorded_at` stays null because its actual
publication time is unknown. Subsequent days carry that exact price forward.

The live API no longer calls the version 2.2.0 demo overlay, **even if the old
demo setting is still enabled**. The admin demo switch is no longer displayed.
The isolated demo helper/tests remain for compatibility, but do not supply live
market history or daily records. No simulated records were previously stored
by that overlay, so no historical data deletion is needed.

## API Contract

Existing URLs and core response shapes are unchanged:

- `GET /wp-json/popwood/v1/dashboard`
- `GET /wp-json/popwood/v1/rates`
- `GET /wp-json/popwood/v1/rates/history?period=15d`
- `GET /wp-json/popwood/v1/health`

Current `primary_rate` retains its display fields and adds `rate_date`, `source`,
`is_carried_forward`, `recorded_at`, `updated_at`, `last_manual_update_at`, and
`time_zone`. The existing update-label field displays the effective date.

History accepts `15d`, `1m`, `6m`, `1y`, and `5y`, plus optional `market` and
`wood_type`. The default is 15 days. All periods end at the request time.
Daily ranges return one saved daily close per date. One-year/five-year ranges
return the last daily close of each ISO week/calendar month, bounded at 200
points. Longer-range points are not interpolated averages; every daily record
remains stored even when the response aggregates them.

Each point retains `id`, numeric `price`, ISO UTC `recorded_at` and now includes
`rate_date`, `updated_at`, `last_manual_update_at`, `source` (`verified`,
`carried_forward`, `legacy_saved`), `timestamp_kind` (`published_at`,
`effective_at`, `observed_at`) and `is_demo: false`. `total_records` counts stored
daily records in the range. `contains_simulated` and `demo_enabled` are false.

Responses are non-cacheable. Public reads cannot submit rates. Manual writes
still require `manage_options`, a valid WordPress nonce, valid price/unit/currency,
and a non-future timestamp. Firebase client permissions have not been relaxed.

## Installation and Hosting Cron

1. Back up the WordPress database and current plugin.
2. Upload `wordpress/UPLOAD-THIS-popwood-wp-api-2.3.0.zip` in WordPress > Plugins >
   Add New > Upload Plugin. Replace the existing PopWood WP API and keep it active.
3. Open PopWood API once and check the saved market names and current rate.
4. Verify `/wp-json/popwood/v1/health` reports `2.3.0` and `daily_rate_fallback: true`.
5. Compare dashboard/rates with the last point from `/rates/history?period=15d`.
   Pull to refresh the app. Existing Market History APKs can use these responses;
   no APK rebuild is required for the core backend fix.

WP-Cron is request-driven. For execution on days with **no traffic**, configure
a hosting cron once. WordPress documents this in its
[system scheduler guide](https://developer.wordpress.org/plugins/cron/hooking-wp-cron-into-the-system-task-scheduler/).
In cPanel/WHM Cron Jobs, use the following every five minutes (verify the curl
path with your host). This invokes due WordPress jobs; it does not submit a price.

```cron
*/5 * * * * /usr/bin/curl --fail --silent --show-error --max-time 60 'https://ridhisidhiwood.com/wp-cron.php?doing_wp_cron' >/dev/null
```

Check cron mail/logs for failures. Only disable request-triggered WP-Cron after
the hosting job is confirmed working. The plugin still catches up on public API
reads if a scheduled run is missed. Ensure caching/CDN rules do not cache the
PopWood REST endpoints or the cron URL.

## Verification

```powershell
node --test tests/market-history.test.cjs tests/dashboard-refresh.test.cjs
php tests/market-history-plugin.php
php tests/market-history-demo.php
php -d extension=pdo_sqlite tests/market-rate-daily.php
```

The daily-rate suite runs SQL in an isolated in-memory SQLite database, adapting
MySQL upsert syntax and advisory locks. It verifies midnight rollover, skipped
days, same-day updates, original timestamps, deduplication, market isolation,
rollback/error handling, legacy migration, historical corrections, leap/year
boundaries, all chart ranges, cron scheduling and API consistency. Unit tests
also cover every role's dashboard refresh and chart normalization/states.

Real WordPress/MySQL migration, concurrent database sessions, cPanel cron, and
physical-device checks still require deployment verification. Local packaging
does not deploy this update or configure the hosting scheduler automatically.
No secure WordPress deployment credentials were available during this update.
