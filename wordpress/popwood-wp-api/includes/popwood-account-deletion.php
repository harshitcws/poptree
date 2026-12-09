<?php
if (!defined('ABSPATH')) { exit; }

function poptree_account_uploads_locked($uid) {
    return (bool) get_transient('poptree_deleting_' . hash('sha256', $uid));
}

function poptree_account_deletion_permission($request) {
    $secret = defined('POPTREE_DELETION_MEDIA_SECRET')
        ? POPTREE_DELETION_MEDIA_SECRET : getenv('POPTREE_DELETION_MEDIA_SECRET');
    $timestamp = (string) $request->get_header('x-poptree-time');
    $signature = (string) $request->get_header('x-poptree-signature');
    if (!is_string($secret) || strlen($secret) < 32 || !ctype_digit($timestamp)
        || abs(time() - (int) $timestamp) > 300 || !preg_match('/^[a-f0-9]{64}$/', $signature)) {
        return new WP_Error('poptree_deletion_unauthorized', 'Authorized account service required.', array('status' => 403));
    }
    $expected = hash_hmac('sha256', $timestamp . '.' . $request->get_body(), $secret);
    if (!hash_equals($expected, $signature)) {
        return new WP_Error('poptree_deletion_unauthorized', 'Authorized account service required.', array('status' => 403));
    }
    return true;
}

function poptree_delete_account_media($request) {
    $body = $request->get_json_params();
    $uid = isset($body['uid']) ? $body['uid'] : '';
    if (!is_string($uid) || !preg_match('/^[A-Za-z0-9:_-]{1,128}$/', $uid) || strpos($uid, 'demo:') === 0) {
        return new WP_Error('poptree_invalid_uid', 'Invalid account identifier.', array('status' => 400));
    }
    // Existing Firebase ID tokens expire within an hour; block racing uploads too.
    set_transient('poptree_deleting_' . hash('sha256', $uid), true, 2 * HOUR_IN_SECONDS);
    $query = new WP_Query(array(
        'post_type' => 'attachment', 'post_status' => 'any', 'posts_per_page' => 100,
        'fields' => 'ids', 'meta_key' => '_popwood_firebase_uid', 'meta_value' => $uid,
    ));
    foreach ($query->posts as $id) {
        if (!wp_delete_attachment($id, true)) {
            return new WP_Error('poptree_media_cleanup_failed', 'Media cleanup must be retried.', array('status' => 503));
        }
    }
    $response = new WP_REST_Response(array('success' => true, 'remaining' => max(0, (int) $query->found_posts - count($query->posts))), 200);
    $response->header('Cache-Control', 'no-store');
    return $response;
}

add_action('rest_api_init', function () {
    register_rest_route('popwood/v1', '/account-media-delete', array(
        'methods' => WP_REST_Server::CREATABLE,
        'callback' => 'poptree_delete_account_media',
        'permission_callback' => 'poptree_account_deletion_permission',
    ));
});
