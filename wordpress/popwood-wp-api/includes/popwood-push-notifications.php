<?php

if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', 'popwood_push_register_routes');

function popwood_push_register_routes() {
    foreach (array('register', 'tree-listing', 'bid') as $route) {
        register_rest_route('popwood/v1', '/push/' . $route, array(
            'methods' => WP_REST_Server::CREATABLE,
            'callback' => 'register' === $route ? 'popwood_push_register_token' : ('bid' === $route ? 'popwood_push_notify_bid' : 'popwood_push_notify_listing'),
            'permission_callback' => 'popwood_media_require_firebase_user',
        ));
    }
}

function popwood_push_uid($request) {
    return (string) $request->get_param('_popwood_firebase_uid');
}

function popwood_push_register_token($request) {
    $uid = popwood_push_uid($request);
    $body = $request->get_json_params();
    $token = isset($body['token']) && is_string($body['token']) ? trim($body['token']) : '';
    $platform = isset($body['platform']) && is_string($body['platform']) ? $body['platform'] : '';
    $provider = isset($body['provider']) && is_string($body['provider']) ? $body['provider'] : '';
    $valid_android_fcm = 'android' === $platform && 'fcm' === $provider
        && (bool) preg_match('/^[A-Za-z0-9:_-]{20,4096}$/', $token);
    $valid_ios_expo = 'ios' === $platform && 'expo' === $provider
        && (bool) preg_match('/^ExponentPushToken\[[A-Za-z0-9_-]{10,200}\]$/', $token);
    if (!$valid_android_fcm && !$valid_ios_expo) {
        return new WP_Error('popwood_push_invalid_token', 'The push notification token is invalid.', array('status' => 400));
    }

    $option = 'popwood_push_tokens_' . $uid;
    $tokens = get_option($option, array());
    if (!is_array($tokens)) $tokens = array();
    if ('android' === $platform) {
        foreach ($tokens as $registered_token => $metadata) {
            if (0 === strpos((string) $registered_token, 'ExponentPushToken[')) unset($tokens[$registered_token]);
        }
    }
    $tokens[$token] = array('platform' => $platform, 'provider' => $provider, 'updated_at' => time());
    update_option($option, $tokens, false);
    return rest_ensure_response(array('success' => true));
}

function popwood_push_access_token() {
    $cached = get_transient('popwood_push_google_access_token_v2');
    if (is_string($cached) && $cached !== '') return $cached;

    if (!function_exists('popwood_msg91_service_account') || !function_exists('popwood_msg91_sign_jwt')) {
        return new WP_Error('popwood_push_credentials_missing', 'Push notification service is not configured.', array('status' => 503));
    }
    $account = popwood_msg91_service_account();
    if (!$account) return new WP_Error('popwood_push_credentials_missing', 'Push notification service is not configured.', array('status' => 503));

    $now = time();
    $assertion = popwood_msg91_sign_jwt(array(
        'iss' => $account['client_email'],
        'scope' => 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging',
        'aud' => 'https://oauth2.googleapis.com/token',
        'iat' => $now,
        'exp' => $now + 300,
    ), $account['private_key']);
    if (is_wp_error($assertion)) return $assertion;

    $response = wp_remote_post('https://oauth2.googleapis.com/token', array(
        'timeout' => 15,
        'headers' => array('content-type' => 'application/x-www-form-urlencoded'),
        'body' => array('grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $assertion),
    ));
    $data = is_wp_error($response) ? array() : json_decode(wp_remote_retrieve_body($response), true);
    if (is_wp_error($response) || !is_array($data) || empty($data['access_token'])) {
        return new WP_Error('popwood_push_google_auth_failed', 'Push notification service could not connect to Firebase.', array('status' => 503));
    }
    set_transient('popwood_push_google_access_token_v2', $data['access_token'], max(60, min(3300, (int) ($data['expires_in'] ?? 3300) - 60)));
    return $data['access_token'];
}

function popwood_push_decode_value($value) {
    if (!is_array($value)) return null;
    foreach (array('stringValue', 'booleanValue', 'integerValue', 'doubleValue', 'timestampValue', 'referenceValue', 'bytesValue') as $field) {
        if (array_key_exists($field, $value)) return $value[$field];
    }
    if (array_key_exists('nullValue', $value)) return null;
    if (isset($value['mapValue']['fields'])) {
        $decoded = array();
        foreach ($value['mapValue']['fields'] as $key => $field_value) $decoded[$key] = popwood_push_decode_value($field_value);
        return $decoded;
    }
    if (isset($value['arrayValue']['values'])) return array_map('popwood_push_decode_value', $value['arrayValue']['values']);
    return array();
}

function popwood_push_decode_document($document) {
    $decoded = array();
    foreach (($document['fields'] ?? array()) as $key => $value) $decoded[$key] = popwood_push_decode_value($value);
    return $decoded;
}

function popwood_push_firestore_request($method, $path, $body = null) {
    $access_token = popwood_push_access_token();
    if (is_wp_error($access_token)) return $access_token;
    $encoded_path = ':runQuery' === $path ? $path : implode('/', array_map('rawurlencode', explode('/', $path)));
    $url = 'https://firestore.googleapis.com/v1/projects/' . rawurlencode(POPWOOD_FIREBASE_PROJECT_ID)
        . '/databases/(default)/documents/' . $encoded_path;
    $args = array('method' => $method, 'timeout' => 15, 'headers' => array('authorization' => 'Bearer ' . $access_token, 'content-type' => 'application/json'));
    if (null !== $body) $args['body'] = wp_json_encode($body);
    $response = wp_remote_request($url, $args);
    if (is_wp_error($response)) return new WP_Error('popwood_push_firestore_unavailable', 'Push notification service could not verify the update.', array('status' => 503));
    $status = (int) wp_remote_retrieve_response_code($response);
    $data = json_decode(wp_remote_retrieve_body($response), true);
    if ($status < 200 || $status >= 300) {
        return new WP_Error('popwood_push_firestore_unavailable', 'Push notification service could not verify the update.', array('status' => 503));
    }
    return $data;
}

function popwood_push_profile($uid) {
    $document = popwood_push_firestore_request('GET', 'users/' . $uid);
    if (is_wp_error($document)) return $document;
    return popwood_push_decode_document($document);
}

function popwood_push_notify_listing($request) {
    $uid = popwood_push_uid($request);
    $body = $request->get_json_params();
    $listing_id = isset($body['listingId']) && is_string($body['listingId']) ? $body['listingId'] : '';
    if (!preg_match('/^[A-Za-z0-9_-]{1,128}$/', $listing_id)) return new WP_Error('popwood_push_invalid_listing', 'The listing is invalid.', array('status' => 400));

    $profile = popwood_push_profile($uid);
    if (is_wp_error($profile)) return $profile;
    if (($profile['selectedRole'] ?? '') !== 'Farmer' || ($profile['status'] ?? '') !== 'active' || ($profile['profileComplete'] ?? false) !== true) {
        return new WP_Error('popwood_push_forbidden', 'Only an active Farmer can notify Contractors about a listing.', array('status' => 403));
    }
    $listing = popwood_push_firestore_request('GET', 'treeListings/' . $listing_id);
    if (is_wp_error($listing)) return $listing;
    $listing = popwood_push_decode_document($listing);
    if (($listing['ownerId'] ?? '') !== $uid || ($listing['status'] ?? '') !== 'active') {
        return new WP_Error('popwood_push_forbidden', 'This active listing does not belong to your account.', array('status' => 403));
    }
    $sent_key = 'listing_' . $listing_id;
    if (get_transient('popwood_push_sent_' . hash('sha256', $sent_key))) return rest_ensure_response(array('success' => true, 'alreadySent' => true));

    $users = popwood_push_firestore_request('POST', ':runQuery', array('structuredQuery' => array(
        'from' => array(array('collectionId' => 'users')),
        'where' => array('compositeFilter' => array('op' => 'AND', 'filters' => array(
            array('fieldFilter' => array('field' => array('fieldPath' => 'selectedRole'), 'op' => 'EQUAL', 'value' => array('stringValue' => 'Contractor'))),
            array('fieldFilter' => array('field' => array('fieldPath' => 'status'), 'op' => 'EQUAL', 'value' => array('stringValue' => 'active'))),
            array('fieldFilter' => array('field' => array('fieldPath' => 'profileComplete'), 'op' => 'EQUAL', 'value' => array('booleanValue' => true))),
        ))),
        'limit' => 1000,
    )));
    if (is_wp_error($users)) return $users;
    $recipient_uids = array();
    foreach ((array) $users as $result) {
        if (empty($result['document']['name'])) continue;
        $recipient_uid = basename($result['document']['name']);
        if ($recipient_uid !== $uid) $recipient_uids[] = $recipient_uid;
    }
    $title = 'New tree listing';
    $tree_type = sanitize_text_field((string) ($listing['treeType'] ?? 'Tree lot'));
    $location = sanitize_text_field((string) ($listing['location'] ?? ''));
    $message = $tree_type . ' is now available' . ($location !== '' ? ' in ' . $location : '') . '.';
    return popwood_push_send_to_users($recipient_uids, $title, $message, array('type' => 'tree_listing', 'listingId' => $listing_id), $sent_key);
}

function popwood_push_notify_bid($request) {
    $uid = popwood_push_uid($request);
    $body = $request->get_json_params();
    $bid_id = isset($body['bidId']) && is_string($body['bidId']) ? $body['bidId'] : '';
    if (!preg_match('/^[A-Za-z0-9_-]{1,200}$/', $bid_id)) return new WP_Error('popwood_push_invalid_bid', 'The bid is invalid.', array('status' => 400));

    $profile = popwood_push_profile($uid);
    if (is_wp_error($profile)) return $profile;
    if (($profile['selectedRole'] ?? '') !== 'Contractor' || ($profile['status'] ?? '') !== 'active' || ($profile['profileComplete'] ?? false) !== true) {
        return new WP_Error('popwood_push_forbidden', 'Only an active Contractor can notify a Farmer about a bid.', array('status' => 403));
    }
    $bid = popwood_push_firestore_request('GET', 'bids/' . $bid_id);
    if (is_wp_error($bid)) return $bid;
    $bid = popwood_push_decode_document($bid);
    if (($bid['contractorId'] ?? '') !== $uid || ($bid['status'] ?? '') !== 'pending') {
        return new WP_Error('popwood_push_forbidden', 'This pending bid does not belong to your account.', array('status' => 403));
    }
    $listing_id = (string) ($bid['listingId'] ?? '');
    $farmer_id = (string) ($bid['listingOwnerId'] ?? '');
    if (!preg_match('/^[A-Za-z0-9_-]{1,128}$/', $listing_id) || !preg_match('/^[A-Za-z0-9_-]{1,128}$/', $farmer_id)) {
        return new WP_Error('popwood_push_invalid_bid', 'The bid is missing its listing owner.', array('status' => 400));
    }
    $listing = popwood_push_firestore_request('GET', 'treeListings/' . $listing_id);
    if (is_wp_error($listing)) return $listing;
    $listing = popwood_push_decode_document($listing);
    if (($listing['ownerId'] ?? '') !== $farmer_id) return new WP_Error('popwood_push_forbidden', 'The bid owner could not be verified.', array('status' => 403));
    $farmer = popwood_push_profile($farmer_id);
    if (is_wp_error($farmer)) return $farmer;
    if (($farmer['selectedRole'] ?? '') !== 'Farmer' || ($farmer['status'] ?? '') !== 'active') return rest_ensure_response(array('success' => true, 'sent' => 0));
    $sent_key = 'bid_' . $bid_id . '_' . (string) ($bid['updatedAt'] ?? 'created');
    if (get_transient('popwood_push_sent_' . hash('sha256', $sent_key))) return rest_ensure_response(array('success' => true, 'alreadySent' => true));

    $contractor_name = sanitize_text_field((string) ($bid['contractorName'] ?? $profile['organizationName'] ?? $profile['displayName'] ?? 'A Contractor'));
    $tree_type = sanitize_text_field((string) ($listing['treeType'] ?? 'your tree listing'));
    return popwood_push_send_to_users(array($farmer_id), 'New bid received', $contractor_name . ' placed a bid on ' . $tree_type . '.', array(
        'type' => 'tree_bid', 'bidId' => $bid_id, 'listingId' => $listing_id,
    ), $sent_key);
}

function popwood_push_send_to_users($uids, $title, $message, $data, $sent_key) {
    $fcm_tokens = array();
    $expo_tokens = array();
    foreach (array_unique($uids) as $uid) {
        $registered = get_option('popwood_push_tokens_' . $uid, array());
        if (!is_array($registered)) continue;
        foreach ($registered as $token => $metadata) {
            if (!is_string($token) || !is_array($metadata)) continue;
            if ('android' === ($metadata['platform'] ?? '') && 'fcm' === ($metadata['provider'] ?? '')
                && preg_match('/^[A-Za-z0-9:_-]{20,4096}$/', $token)) {
                $fcm_tokens[] = $token;
            } elseif ('ios' === ($metadata['platform'] ?? '') && 'expo' === ($metadata['provider'] ?? '')
                && preg_match('/^ExponentPushToken\[[A-Za-z0-9_-]{10,200}\]$/', $token)) {
                $expo_tokens[] = $token;
            }
        }
    }
    if (!$fcm_tokens && !$expo_tokens) return rest_ensure_response(array('success' => true, 'sent' => 0));

    $sent = 0;
    $failed = false;
    $access_token = $fcm_tokens ? popwood_push_access_token() : null;
    if (is_wp_error($access_token)) return $access_token;
    foreach (array_unique($fcm_tokens) as $token) {
        $fcm_message = array('message' => array(
            'token' => $token,
            'notification' => array('title' => $title, 'body' => $message),
            'data' => array_map('strval', $data),
            'android' => array('priority' => 'HIGH', 'notification' => array('channel_id' => 'default', 'sound' => 'default')),
        ));
        $response = wp_remote_post('https://fcm.googleapis.com/v1/projects/' . rawurlencode(POPWOOD_FIREBASE_PROJECT_ID) . '/messages:send', array(
            'timeout' => 20,
            'headers' => array('authorization' => 'Bearer ' . $access_token, 'content-type' => 'application/json'),
            'body' => wp_json_encode($fcm_message),
        ));
        if (is_wp_error($response) || (int) wp_remote_retrieve_response_code($response) < 200 || (int) wp_remote_retrieve_response_code($response) >= 300) {
            $failed = true;
            continue;
        }
        $sent++;
    }

    foreach (array_chunk(array_unique($expo_tokens), 100) as $batch) {
        $messages = array();
        foreach ($batch as $token) $messages[] = array('to' => $token, 'sound' => 'default', 'priority' => 'high', 'title' => $title, 'body' => $message, 'data' => $data);
        $response = wp_remote_post('https://exp.host/--/api/v2/push/send', array(
            'timeout' => 20,
            'headers' => array('accept' => 'application/json', 'content-type' => 'application/json'),
            'body' => wp_json_encode($messages),
        ));
        if (is_wp_error($response) || (int) wp_remote_retrieve_response_code($response) < 200 || (int) wp_remote_retrieve_response_code($response) >= 300) {
            $failed = true;
            continue;
        }
        $result = json_decode(wp_remote_retrieve_body($response), true);
        foreach ((array) ($result['data'] ?? array()) as $ticket) {
            if (($ticket['status'] ?? '') === 'ok') $sent++;
            else $failed = true;
        }
    }
    if ($sent > 0) set_transient('popwood_push_sent_' . hash('sha256', $sent_key), true, 90 * DAY_IN_SECONDS);
    if ($failed && 0 === $sent) return new WP_Error('popwood_push_delivery_failed', 'The push notification could not be queued. Please retry.', array('status' => 503));
    return rest_ensure_response(array('success' => !$failed, 'sent' => $sent));
}
