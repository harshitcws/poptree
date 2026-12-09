<?php

if (!defined('ABSPATH')) {
    exit;
}

if (!defined('POPWOOD_FIREBASE_PROJECT_ID')) {
    define('POPWOOD_FIREBASE_PROJECT_ID', 'popwood-cws');
}

define('POPWOOD_MEDIA_MAX_IMAGE_BYTES', 10 * 1024 * 1024);
define('POPWOOD_MEDIA_MAX_VIDEO_BYTES', 100 * 1024 * 1024);

add_action('rest_api_init', 'popwood_media_register_routes');

function popwood_media_register_routes() {
    register_rest_route('popwood/v1', '/media', array(
        'methods' => WP_REST_Server::CREATABLE,
        'callback' => 'popwood_media_upload',
        'permission_callback' => 'popwood_media_require_firebase_user',
    ));

    register_rest_route('popwood/v1', '/media/(?P<attachment_id>[1-9][0-9]*)', array(
        'methods' => WP_REST_Server::DELETABLE,
        'callback' => 'popwood_media_delete',
        'permission_callback' => 'popwood_media_require_firebase_user',
        'args' => array(
            'attachment_id' => array(
                'required' => true,
                'sanitize_callback' => 'absint',
            ),
        ),
    ));

    register_rest_route('popwood/v1', '/media/status', array(
        'methods' => WP_REST_Server::READABLE,
        'callback' => 'popwood_media_status',
        'permission_callback' => '__return_true',
    ));
}

function popwood_media_require_firebase_user($request) {
    $authorization = trim((string) $request->get_header('authorization'));

    if (stripos($authorization, 'Bearer ') !== 0) {
        return new WP_Error(
            'popwood_missing_token',
            'A Firebase ID token is required.',
            array('status' => 401)
        );
    }

    $token = trim(substr($authorization, 7));
    $user = popwood_media_verify_firebase_id_token($token);

    if (is_wp_error($user)) {
        return $user;
    }

    if (poptree_account_uploads_locked($user['uid'])) {
        return new WP_Error('poptree_account_deleting', 'This account is being deleted.', array('status' => 403));
    }

    $request->set_param('_popwood_firebase_uid', $user['uid']);
    return true;
}

function popwood_media_verify_firebase_id_token($token) {
    $parts = explode('.', $token);

    if (count($parts) !== 3) {
        return new WP_Error(
            'popwood_invalid_token',
            'The Firebase ID token is invalid.',
            array('status' => 401)
        );
    }

    $header = json_decode(popwood_media_base64url_decode($parts[0]), true);
    $payload = json_decode(popwood_media_base64url_decode($parts[1]), true);
    $signature = popwood_media_base64url_decode($parts[2]);

    if (!is_array($header) || !is_array($payload) || $signature === false) {
        return new WP_Error(
            'popwood_invalid_token',
            'The Firebase ID token could not be decoded.',
            array('status' => 401)
        );
    }

    if (
        !isset($header['alg'], $header['kid'])
        || $header['alg'] !== 'RS256'
        || !is_string($header['kid'])
    ) {
        return new WP_Error(
            'popwood_invalid_token',
            'The Firebase ID token header is invalid.',
            array('status' => 401)
        );
    }

    $certificates = popwood_media_get_firebase_certificates();

    if (is_wp_error($certificates)) {
        return $certificates;
    }

    if (!isset($certificates[$header['kid']])) {
        delete_transient('popwood_firebase_public_certificates');
        $certificates = popwood_media_get_firebase_certificates();

        if (
            is_wp_error($certificates)
            || !isset($certificates[$header['kid']])
        ) {
            return new WP_Error(
                'popwood_unknown_token_key',
                'The Firebase token signing key is unavailable.',
                array('status' => 401)
            );
        }
    }

    $public_key = openssl_pkey_get_public($certificates[$header['kid']]);

    if ($public_key === false) {
        return new WP_Error(
            'popwood_invalid_certificate',
            'The Firebase signing certificate is invalid.',
            array('status' => 500)
        );
    }

    $verified = openssl_verify(
        $parts[0] . '.' . $parts[1],
        $signature,
        $public_key,
        OPENSSL_ALGO_SHA256
    );

    if ($verified !== 1) {
        return new WP_Error(
            'popwood_invalid_token_signature',
            'The Firebase ID token signature is invalid.',
            array('status' => 401)
        );
    }

    $now = time();
    $expected_issuer =
        'https://securetoken.google.com/' . POPWOOD_FIREBASE_PROJECT_ID;

    if (
        !isset(
            $payload['aud'],
            $payload['iss'],
            $payload['sub'],
            $payload['exp'],
            $payload['iat'],
            $payload['auth_time']
        )
        || !hash_equals(
            POPWOOD_FIREBASE_PROJECT_ID,
            (string) $payload['aud']
        )
        || !hash_equals($expected_issuer, (string) $payload['iss'])
        || (int) $payload['exp'] <= $now
        || (int) $payload['iat'] > $now + 300
        || (int) $payload['auth_time'] > $now + 300
        || !is_string($payload['sub'])
        || strlen($payload['sub']) < 1
        || strlen($payload['sub']) > 128
    ) {
        return new WP_Error(
            'popwood_invalid_token_claims',
            'The Firebase ID token claims are invalid or expired.',
            array('status' => 401)
        );
    }

    $provider = isset($payload['firebase']['sign_in_provider'])
        ? (string) $payload['firebase']['sign_in_provider']
        : '';

    $msg91_custom_auth = $provider === 'custom'
        && isset($payload['phone_auth_provider'])
        && $payload['phone_auth_provider'] === 'msg91';

    if ($provider !== 'phone' && !$msg91_custom_auth) {
        return new WP_Error(
            'popwood_invalid_auth_provider',
            'Phone verification is required.',
            array('status' => 403)
        );
    }

    return array(
        'uid' => $payload['sub'],
        'phone_number' => isset($payload['phone_number'])
            ? (string) $payload['phone_number']
            : '',
    );
}

function popwood_media_base64url_decode($value) {
    $value = strtr((string) $value, '-_', '+/');
    $padding = strlen($value) % 4;

    if ($padding > 0) {
        $value .= str_repeat('=', 4 - $padding);
    }

    return base64_decode($value, true);
}

function popwood_media_get_firebase_certificates() {
    $cached = get_transient('popwood_firebase_public_certificates');

    if (is_array($cached) && !empty($cached)) {
        return $cached;
    }

    $response = wp_remote_get(
        'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
        array(
            'timeout' => 10,
            'redirection' => 2,
        )
    );

    if (
        is_wp_error($response)
        || (int) wp_remote_retrieve_response_code($response) !== 200
    ) {
        return new WP_Error(
            'popwood_certificate_fetch_failed',
            'Firebase token verification is temporarily unavailable.',
            array('status' => 503)
        );
    }

    $certificates = json_decode(wp_remote_retrieve_body($response), true);

    if (!is_array($certificates) || empty($certificates)) {
        return new WP_Error(
            'popwood_certificate_fetch_failed',
            'Firebase token certificates were invalid.',
            array('status' => 503)
        );
    }

    $cache_seconds = HOUR_IN_SECONDS;
    $cache_control = wp_remote_retrieve_header($response, 'cache-control');

    if (
        is_string($cache_control)
        && preg_match('/max-age=([0-9]+)/', $cache_control, $matches)
    ) {
        $cache_seconds = max(
            300,
            min(DAY_IN_SECONDS, (int) $matches[1])
        );
    }

    set_transient(
        'popwood_firebase_public_certificates',
        $certificates,
        $cache_seconds
    );

    return $certificates;
}

function popwood_media_allowed_folders() {
    return array('treeListings', 'nurseryListings');
}

function popwood_media_allowed_mimes() {
    return array(
        'jpg|jpeg|jpe' => 'image/jpeg',
        'png' => 'image/png',
        'webp' => 'image/webp',
        'mp4|m4v' => 'video/mp4',
        'mov|qt' => 'video/quicktime',
        'webm' => 'video/webm',
    );
}

function popwood_media_type_from_filename($filename) {
    $extension = strtolower((string) pathinfo($filename, PATHINFO_EXTENSION));

    if (in_array($extension, array('jpg', 'jpeg', 'jpe', 'png', 'webp'), true)) {
        return 'image';
    }

    if (in_array($extension, array('mp4', 'm4v', 'mov', 'qt', 'webm'), true)) {
        return 'video';
    }

    return '';
}

function popwood_media_effective_max_bytes($media_type) {
    $application_limit = $media_type === 'video'
        ? POPWOOD_MEDIA_MAX_VIDEO_BYTES
        : POPWOOD_MEDIA_MAX_IMAGE_BYTES;
    $wordpress_limit = (int) wp_max_upload_size();

    if ($wordpress_limit < 1) {
        return $application_limit;
    }

    return min($application_limit, $wordpress_limit);
}

function popwood_media_upload_error_message($error_code) {
    $messages = array(
        UPLOAD_ERR_INI_SIZE => 'The file exceeds the PHP upload limit.',
        UPLOAD_ERR_FORM_SIZE => 'The file exceeds the allowed form size.',
        UPLOAD_ERR_PARTIAL => 'The file was only partially uploaded.',
        UPLOAD_ERR_NO_FILE => 'No media file was received.',
        UPLOAD_ERR_NO_TMP_DIR => 'The server upload temporary folder is missing.',
        UPLOAD_ERR_CANT_WRITE => 'The server could not write the uploaded file.',
        UPLOAD_ERR_EXTENSION => 'A server extension stopped the upload.',
    );

    return isset($messages[$error_code])
        ? $messages[$error_code]
        : 'The media upload failed.';
}

function popwood_media_upload($request) {
    $uid = (string) $request->get_param('_popwood_firebase_uid');
    $folder = trim((string) $request->get_param('folder'));
    $document_id = trim((string) $request->get_param('document_id'));
    $files = $request->get_file_params();

    if (!in_array($folder, popwood_media_allowed_folders(), true)) {
        return new WP_Error(
            'popwood_invalid_media_folder',
            'The media folder is invalid.',
            array('status' => 400)
        );
    }

    if (!preg_match('/^[A-Za-z0-9_-]{1,128}$/', $document_id)) {
        return new WP_Error(
            'popwood_invalid_document_id',
            'The listing document ID is invalid.',
            array('status' => 400)
        );
    }

    if (!isset($files['file']) || !is_array($files['file'])) {
        return new WP_Error(
            'popwood_missing_media',
            'No media file was received.',
            array('status' => 400)
        );
    }

    $file = $files['file'];
    $upload_error = isset($file['error']) ? (int) $file['error'] : UPLOAD_ERR_OK;

    if ($upload_error !== UPLOAD_ERR_OK) {
        return new WP_Error(
            'popwood_media_upload_failed',
            popwood_media_upload_error_message($upload_error),
            array('status' => $upload_error === UPLOAD_ERR_INI_SIZE ? 413 : 400)
        );
    }

    $media_type = popwood_media_type_from_filename($file['name']);

    if ($media_type === '') {
        return new WP_Error(
            'popwood_invalid_media_type',
            'Upload a JPG, PNG, WebP, MP4, MOV, or WebM file.',
            array('status' => 415)
        );
    }

    $max_bytes = popwood_media_effective_max_bytes($media_type);
    $file_size = isset($file['size']) ? (int) $file['size'] : 0;

    if ($file_size < 1) {
        return new WP_Error(
            'popwood_empty_media',
            'The selected media file is empty.',
            array('status' => 400)
        );
    }

    if ($file_size > $max_bytes) {
        return new WP_Error(
            'popwood_media_too_large',
            sprintf(
                'The selected %s exceeds the server limit of %s.',
                $media_type,
                size_format($max_bytes)
            ),
            array('status' => 413, 'max_bytes' => $max_bytes)
        );
    }

    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/media.php';
    require_once ABSPATH . 'wp-admin/includes/image.php';

    $field_name = 'popwood_media_file';
    $had_existing_file = isset($_FILES[$field_name]);
    $existing_file = $had_existing_file ? $_FILES[$field_name] : null;
    $_FILES[$field_name] = $file;

    $attachment_id = media_handle_upload(
        $field_name,
        0,
        array(
            'post_title' => sprintf(
                'PopTree %s %s',
                $folder,
                $document_id
            ),
            'post_status' => 'inherit',
        ),
        array(
            'test_form' => false,
            'mimes' => popwood_media_allowed_mimes(),
        )
    );

    if ($had_existing_file) {
        $_FILES[$field_name] = $existing_file;
    } else {
        unset($_FILES[$field_name]);
    }

    if (is_wp_error($attachment_id)) {
        return new WP_Error(
            'popwood_media_upload_failed',
            $attachment_id->get_error_message(),
            array('status' => 400)
        );
    }

    $content_type = (string) get_post_mime_type($attachment_id);
    $stored_media_type = strpos($content_type, 'video/') === 0
        ? 'video'
        : 'image';
    $media_url = wp_get_attachment_url($attachment_id);

    if (!$media_url || $stored_media_type !== $media_type) {
        wp_delete_attachment($attachment_id, true);

        return new WP_Error(
            'popwood_invalid_stored_media',
            'WordPress could not validate the uploaded media.',
            array('status' => 500)
        );
    }

    update_post_meta($attachment_id, '_popwood_firebase_uid', $uid);
    update_post_meta($attachment_id, '_popwood_listing_folder', $folder);
    update_post_meta($attachment_id, '_popwood_document_id', $document_id);
    update_post_meta($attachment_id, '_popwood_uploaded_from_app', '1');

    if (poptree_account_uploads_locked($uid)) {
        wp_delete_attachment($attachment_id, true);
        return new WP_Error('poptree_account_deleting', 'This account is being deleted.', array('status' => 403));
    }

    return new WP_REST_Response(
        array(
            'success' => true,
            'data' => array(
                'attachment_id' => (int) $attachment_id,
                'media_url' => esc_url_raw($media_url),
                'media_type' => $stored_media_type,
                'content_type' => $content_type,
                'max_bytes' => $max_bytes,
            ),
        ),
        201
    );
}

function popwood_media_delete($request) {
    $uid = (string) $request->get_param('_popwood_firebase_uid');
    $attachment_id = absint($request['attachment_id']);
    $attachment = get_post($attachment_id);

    if (!$attachment || $attachment->post_type !== 'attachment') {
        return new WP_Error(
            'popwood_media_not_found',
            'The WordPress media item was not found.',
            array('status' => 404)
        );
    }

    $owner_uid = (string) get_post_meta(
        $attachment_id,
        '_popwood_firebase_uid',
        true
    );

    if ($owner_uid === '' || !hash_equals($owner_uid, $uid)) {
        return new WP_Error(
            'popwood_media_forbidden',
            'You can only delete media uploaded by your account.',
            array('status' => 403)
        );
    }

    if (!wp_delete_attachment($attachment_id, true)) {
        return new WP_Error(
            'popwood_media_delete_failed',
            'WordPress could not delete the media item.',
            array('status' => 500)
        );
    }

    return rest_ensure_response(array(
        'success' => true,
        'data' => array(
            'attachment_id' => $attachment_id,
            'deleted' => true,
        ),
    ));
}

function popwood_media_status() {
    $uploads = wp_upload_dir();

    return rest_ensure_response(array(
        'success' => true,
        'data' => array(
            'storage' => 'wordpress_media_library',
            'uploads_url' => isset($uploads['baseurl'])
                ? esc_url_raw($uploads['baseurl'])
                : '',
            'max_image_bytes' => popwood_media_effective_max_bytes('image'),
            'max_video_bytes' => popwood_media_effective_max_bytes('video'),
            'allowed_types' => array_values(popwood_media_allowed_mimes()),
            'upload_endpoint' => rest_url('popwood/v1/media'),
        ),
    ));
}

function popwood_media_admin_summary() {
    $uploads = wp_upload_dir();
    ?>
    <h2>WordPress Media Storage</h2>
    <table class="widefat striped" style="max-width:900px;">
        <tbody>
            <tr>
                <th style="width:220px;">Storage</th>
                <td>WordPress Media Library</td>
            </tr>
            <tr>
                <th>Upload directory</th>
                <td><code><?php echo esc_html($uploads['basedir']); ?></code></td>
            </tr>
            <tr>
                <th>Public upload URL</th>
                <td><code><?php echo esc_html($uploads['baseurl']); ?></code></td>
            </tr>
            <tr>
                <th>Image limit</th>
                <td><?php echo esc_html(size_format(popwood_media_effective_max_bytes('image'))); ?></td>
            </tr>
            <tr>
                <th>Video limit</th>
                <td><?php echo esc_html(size_format(popwood_media_effective_max_bytes('video'))); ?></td>
            </tr>
            <tr>
                <th>Authenticated upload API</th>
                <td><code><?php echo esc_html(rest_url('popwood/v1/media')); ?></code></td>
            </tr>
        </tbody>
    </table>
    <p>
        App uploads are verified with Firebase phone-auth ID tokens and appear in
        Media Library. WordPress administrators can manage the files normally.
    </p>
    <?php
}
