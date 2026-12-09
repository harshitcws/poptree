<?php

if (!defined('ABSPATH')) {
    exit;
}

add_action('rest_api_init', 'popwood_msg91_auth_register_route');
add_action('admin_post_popwood_msg91_save_credentials', 'popwood_msg91_save_credentials');

define('POPWOOD_MSG91_CREDENTIALS_OPTION', 'popwood_msg91_credentials_v1');

function popwood_msg91_crypto_key() {
    if (!function_exists('openssl_encrypt') || !function_exists('openssl_decrypt')) return '';
    $salts = wp_salt('auth') . '|' . wp_salt('secure_auth') . '|' . wp_salt('logged_in');
    return hash_hmac('sha256', 'popwood-msg91-server-credentials-v1', $salts, true);
}

function popwood_msg91_encrypt_credentials($credentials) {
    $key = popwood_msg91_crypto_key();
    if (!$key || !function_exists('random_bytes')) return new WP_Error('popwood_msg91_encryption_unavailable', 'Server encryption is unavailable.');
    try { $iv = random_bytes(12); } catch (Exception $error) { return new WP_Error('popwood_msg91_encryption_unavailable', 'Server encryption is unavailable.'); }
    $tag = '';
    $ciphertext = openssl_encrypt(wp_json_encode($credentials), 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag, '', 16);
    if ($ciphertext === false || strlen($tag) !== 16) return new WP_Error('popwood_msg91_encryption_failed', 'Server encryption failed.');
    return array('version' => 1, 'iv' => base64_encode($iv), 'tag' => base64_encode($tag), 'data' => base64_encode($ciphertext));
}

function popwood_msg91_decrypt_credentials($encrypted) {
    if (!is_array($encrypted) || (int) ($encrypted['version'] ?? 0) !== 1) return array();
    $key = popwood_msg91_crypto_key();
    $iv = base64_decode((string) ($encrypted['iv'] ?? ''), true);
    $tag = base64_decode((string) ($encrypted['tag'] ?? ''), true);
    $ciphertext = base64_decode((string) ($encrypted['data'] ?? ''), true);
    if (!$key || $iv === false || strlen($iv) !== 12 || $tag === false || strlen($tag) !== 16 || $ciphertext === false) return array();
    $plaintext = openssl_decrypt($ciphertext, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
    if (!is_string($plaintext)) return array();
    $credentials = json_decode($plaintext, true);
    return is_array($credentials) ? $credentials : array();
}

function popwood_msg91_credentials() {
    $credentials = popwood_msg91_decrypt_credentials(get_option(POPWOOD_MSG91_CREDENTIALS_OPTION, array()));
    if (defined('POPWOOD_MSG91_AUTHKEY')) $credentials['authkey'] = (string) POPWOOD_MSG91_AUTHKEY;
    if (defined('POPWOOD_FIREBASE_SERVICE_ACCOUNT_JSON')) $credentials['service_account_json'] = (string) POPWOOD_FIREBASE_SERVICE_ACCOUNT_JSON;
    return $credentials;
}

function popwood_msg91_valid_service_account($json) {
    if (!is_string($json) || strlen($json) > 65536 || !function_exists('openssl_pkey_get_private')) return false;
    $account = json_decode($json, true);
    if (!is_array($account)
        || ($account['type'] ?? '') !== 'service_account'
        || ($account['project_id'] ?? '') !== POPWOOD_FIREBASE_PROJECT_ID
        || empty($account['client_email'])
        || empty($account['private_key'])
        || !filter_var($account['client_email'], FILTER_VALIDATE_EMAIL)) return false;
    $key = openssl_pkey_get_private($account['private_key']);
    if ($key === false) return false;
    if (is_resource($key)) openssl_pkey_free($key);
    return $account;
}

function popwood_msg91_save_credentials() {
    if (!current_user_can('manage_options')) wp_die('Permission denied.');
    check_admin_referer('popwood_msg91_save_credentials');

    $current = popwood_msg91_credentials();
    $authkey = isset($_POST['msg91_authkey']) ? trim((string) wp_unslash($_POST['msg91_authkey'])) : '';
    if ($authkey !== '') {
        if (strlen($authkey) > 256 || preg_match('/[\x00-\x1F\x7F]/', $authkey)) wp_die('The MSG91 AuthKey format is invalid.');
        $current['authkey'] = $authkey;
    }

    $service_json = '';
    if (isset($_FILES['firebase_service_account']) && is_array($_FILES['firebase_service_account'])
        && (int) ($_FILES['firebase_service_account']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
        $upload = $_FILES['firebase_service_account'];
        if ((int) $upload['error'] !== UPLOAD_ERR_OK || (int) $upload['size'] > 65536 || empty($upload['tmp_name']) || !is_uploaded_file($upload['tmp_name'])) {
            wp_die('The Firebase service-account JSON file could not be read.');
        }
        $service_json = file_get_contents($upload['tmp_name']);
        if (!is_string($service_json)) wp_die('The Firebase service-account JSON file could not be read.');
    } elseif (isset($_POST['firebase_service_account_json'])) {
        $service_json = trim((string) wp_unslash($_POST['firebase_service_account_json']));
    }

    if ($service_json !== '') {
        $account = popwood_msg91_valid_service_account($service_json);
        if (!$account) wp_die('Upload a valid Firebase service-account JSON for project popwood-cws.');
        $current['service_account_json'] = wp_json_encode($account);
    }

    if (empty($current['authkey']) || empty($current['service_account_json'])) {
        wp_die('Enter the MSG91 AuthKey and add the Firebase service-account JSON before saving.');
    }

    $encrypted = popwood_msg91_encrypt_credentials($current);
    if (is_wp_error($encrypted)) wp_die(esc_html($encrypted->get_error_message()));
    update_option(POPWOOD_MSG91_CREDENTIALS_OPTION, $encrypted, false);
    wp_safe_redirect(admin_url('admin.php?page=popwood-wp-api&msg91_saved=1'));
    exit;
}

function popwood_msg91_admin_settings() {
    if (!current_user_can('manage_options')) return;
    $credentials = popwood_msg91_credentials();
    $has_authkey = !empty($credentials['authkey']);
    $account = isset($credentials['service_account_json']) ? popwood_msg91_valid_service_account($credentials['service_account_json']) : false;
    ?>
    <hr />
    <h2>Phone OTP Authentication</h2>
    <p>Enter the MSG91 AuthKey and upload the Firebase service-account JSON for <code>popwood-cws</code>. Secrets are encrypted on this server and never shown again after saving.</p>
    <?php if (isset($_GET['msg91_saved'])) : ?><div class="notice notice-success is-dismissible"><p>Phone OTP credentials saved securely.</p></div><?php endif; ?>
    <p>MSG91 AuthKey: <strong><?php echo $has_authkey ? 'Configured' : 'Not configured'; ?></strong> &nbsp; Firebase service account: <strong><?php echo $account ? 'Configured for popwood-cws' : 'Not configured'; ?></strong></p>
    <form method="post" action="<?php echo esc_url(admin_url('admin-post.php')); ?>" enctype="multipart/form-data" autocomplete="off">
        <?php wp_nonce_field('popwood_msg91_save_credentials'); ?>
        <input type="hidden" name="action" value="popwood_msg91_save_credentials" />
        <p>
            <label for="msg91-authkey" style="display:block;font-weight:600;margin-bottom:4px;">MSG91 AuthKey</label>
            <input id="msg91-authkey" type="password" name="msg91_authkey" value="" class="regular-text" autocomplete="new-password" spellcheck="false" />
            <span class="description">Leave blank to keep the saved AuthKey.</span>
        </p>
        <p>
            <label for="firebase-service-account" style="display:block;font-weight:600;margin-bottom:4px;">Firebase service-account JSON file</label>
            <input id="firebase-service-account" type="file" name="firebase_service_account" accept="application/json,.json" />
            <span class="description">Project must be popwood-cws. File is encrypted and stored on this server.</span>
        </p>
        <p><label for="firebase-service-account-json" style="display:block;font-weight:600;margin-bottom:4px;">Or paste service-account JSON</label>
        <textarea id="firebase-service-account-json" name="firebase_service_account_json" rows="6" class="large-text code" autocomplete="off" spellcheck="false"></textarea></p>
        <?php submit_button('Save OTP Credentials Securely'); ?>
    </form>
    <?php
}

function popwood_msg91_auth_register_route() {
    register_rest_route('popwood/v1', '/auth/msg91', array(
        'methods' => WP_REST_Server::CREATABLE,
        'callback' => 'popwood_msg91_auth_exchange',
        'permission_callback' => '__return_true',
    ));
}

function popwood_msg91_auth_exchange($request) {
    $body = $request->get_json_params();
    $phone = isset($body['phoneNumber']) ? popwood_msg91_normalize_phone($body['phoneNumber']) : '';
    $access_token = isset($body['accessToken']) && is_string($body['accessToken'])
        ? trim($body['accessToken']) : '';

    if (!$phone || strlen($access_token) < 20 || strlen($access_token) > 8192) {
        return new WP_Error('popwood_msg91_invalid_request', 'Phone verification could not be completed.', array('status' => 400));
    }

    $client_ip = isset($_SERVER['REMOTE_ADDR']) ? (string) $_SERVER['REMOTE_ADDR'] : '';
    $rate_key = 'popwood_msg91_' . md5($client_ip);
    $attempts = (int) get_transient($rate_key);
    if ($attempts >= 30) return new WP_Error('popwood_msg91_rate_limited', 'Too many sign-in attempts. Wait a minute and try again.', array('status' => 429));
    set_transient($rate_key, $attempts + 1, MINUTE_IN_SECONDS);

    $credentials = popwood_msg91_credentials();
    $auth_key = isset($credentials['authkey']) ? trim((string) $credentials['authkey']) : '';
    $service_account = popwood_msg91_service_account();
    if (!$auth_key || !$service_account) {
        return new WP_Error('popwood_msg91_not_configured', 'Phone sign-in is not configured on the server.', array('status' => 503));
    }

    $verification = wp_remote_post('https://api.msg91.com/api/v5/widget/verifyAccessToken', array(
        'timeout' => 12,
        'headers' => array('authkey' => $auth_key, 'content-type' => 'application/json'),
        'body' => wp_json_encode(array('access-token' => $access_token)),
    ));
    if (is_wp_error($verification) || (int) wp_remote_retrieve_response_code($verification) !== 200) {
        return new WP_Error('popwood_msg91_verify_failed', 'MSG91 could not verify this OTP session.', array('status' => 401));
    }
    $verified = json_decode(wp_remote_retrieve_body($verification), true);
    $verified_phone = '';
    if (is_array($verified) && isset($verified['message']) && is_string($verified['message'])) {
        $verified_phone = popwood_msg91_normalize_phone($verified['message']);
    } elseif (is_array($verified) && isset($verified['data']['mobile']) && is_string($verified['data']['mobile'])) {
        $verified_phone = popwood_msg91_normalize_phone($verified['data']['mobile']);
    }
    if (!is_array($verified) || ($verified['type'] ?? '') !== 'success' || !$verified_phone || !hash_equals($phone, $verified_phone)) {
        return new WP_Error('popwood_msg91_phone_mismatch', 'The verified phone number does not match.', array('status' => 401));
    }

    $oauth = popwood_msg91_google_access_token($service_account);
    if (is_wp_error($oauth)) return $oauth;
    $uid = popwood_msg91_find_or_create_user($phone, $oauth['access_token']);
    if (is_wp_error($uid)) return $uid;

    $custom_token = popwood_msg91_create_custom_token($uid, $service_account, $phone);
    if (is_wp_error($custom_token)) return $custom_token;

    return new WP_REST_Response(array('customToken' => $custom_token), 200);
}

function popwood_msg91_normalize_phone($value) {
    if (!is_string($value)) return '';
    $digits = preg_replace('/\D+/', '', $value);
    if (strlen($digits) === 10 && preg_match('/^[6-9]/', $digits)) $digits = '91' . $digits;
    if (!preg_match('/^91[6-9][0-9]{9}$/', $digits)) return '';
    return '+' . $digits;
}

function popwood_msg91_service_account() {
    $credentials = popwood_msg91_credentials();
    if (empty($credentials['service_account_json'])) return array();
    $account = popwood_msg91_valid_service_account((string) $credentials['service_account_json']);
    if (!is_array($account) || empty($account['client_email']) || empty($account['private_key']) || empty($account['project_id'])) return array();
    if ($account['project_id'] !== POPWOOD_FIREBASE_PROJECT_ID) return array();
    return $account;
}

function popwood_msg91_google_access_token($account) {
    $now = time();
    $assertion = popwood_msg91_sign_jwt(array(
        'iss' => $account['client_email'], 'scope' => 'https://www.googleapis.com/auth/identitytoolkit',
        'aud' => 'https://oauth2.googleapis.com/token', 'iat' => $now, 'exp' => $now + 300,
    ), $account['private_key']);
    if (is_wp_error($assertion)) return $assertion;
    $response = wp_remote_post('https://oauth2.googleapis.com/token', array(
        'timeout' => 12,
        'headers' => array('content-type' => 'application/x-www-form-urlencoded'),
        'body' => array('grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $assertion),
    ));
    $data = is_wp_error($response) ? array() : json_decode(wp_remote_retrieve_body($response), true);
    if (is_wp_error($response) || empty($data['access_token'])) {
        return new WP_Error('popwood_firebase_credentials_failed', 'Firebase sign-in is temporarily unavailable.', array('status' => 503));
    }
    return $data;
}

function popwood_msg91_find_or_create_user($phone, $access_token) {
    $base = 'https://identitytoolkit.googleapis.com/v1/projects/' . rawurlencode(POPWOOD_FIREBASE_PROJECT_ID) . '/accounts';
    $headers = array('authorization' => 'Bearer ' . $access_token, 'content-type' => 'application/json');
    $lookup = wp_remote_post($base . ':lookup', array(
        'timeout' => 12, 'headers' => $headers, 'body' => wp_json_encode(array('phoneNumber' => array($phone))),
    ));
    if (is_wp_error($lookup)) return new WP_Error('popwood_firebase_lookup_failed', 'Firebase sign-in is temporarily unavailable.', array('status' => 503));
    $lookup_data = json_decode(wp_remote_retrieve_body($lookup), true);
    if ((int) wp_remote_retrieve_response_code($lookup) === 200 && !empty($lookup_data['users'][0]['localId'])) {
        if (!empty($lookup_data['users'][0]['disabled'])) {
            return new WP_Error('popwood_firebase_user_disabled', 'This account is unavailable. Contact PopTree support.', array('status' => 403));
        }
        return (string) $lookup_data['users'][0]['localId'];
    }
    if ((int) wp_remote_retrieve_response_code($lookup) !== 200) {
        return new WP_Error('popwood_firebase_lookup_failed', 'Firebase sign-in is temporarily unavailable.', array('status' => 503));
    }

    $uid = strtolower(str_replace('-', '', wp_generate_uuid4()));
    $created = wp_remote_post($base, array(
        'timeout' => 12, 'headers' => $headers,
        'body' => wp_json_encode(array('localId' => $uid, 'phoneNumber' => $phone)),
    ));
    $created_data = is_wp_error($created) ? array() : json_decode(wp_remote_retrieve_body($created), true);
    if (is_wp_error($created) || (int) wp_remote_retrieve_response_code($created) < 200 || (int) wp_remote_retrieve_response_code($created) >= 300 || empty($created_data['localId'])) {
        // Another verified sign-in may have created this phone user at the same time.
        $retry_lookup = wp_remote_post($base . ':lookup', array(
            'timeout' => 12, 'headers' => $headers, 'body' => wp_json_encode(array('phoneNumber' => array($phone))),
        ));
        $retry_data = is_wp_error($retry_lookup) ? array() : json_decode(wp_remote_retrieve_body($retry_lookup), true);
        if (!empty($retry_data['users'][0]['localId']) && empty($retry_data['users'][0]['disabled'])) {
            return (string) $retry_data['users'][0]['localId'];
        }
        return new WP_Error('popwood_firebase_user_create_failed', 'Firebase could not create this phone account.', array('status' => 503));
    }
    return (string) $created_data['localId'];
}

function popwood_msg91_create_custom_token($uid, $account, $phone) {
    $now = time();
    return popwood_msg91_sign_jwt(array(
        'iss' => $account['client_email'], 'sub' => $account['client_email'],
        'aud' => 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
        'iat' => $now, 'exp' => $now + 300, 'uid' => $uid,
        'claims' => array('phone_auth_provider' => 'msg91'),
    ), $account['private_key']);
}

function popwood_msg91_sign_jwt($claims, $private_key) {
    $header = array('alg' => 'RS256', 'typ' => 'JWT');
    $encode = function ($value) { return rtrim(strtr(base64_encode(wp_json_encode($value)), '+/', '-_'), '='); };
    $input = $encode($header) . '.' . $encode($claims);
    $key = openssl_pkey_get_private($private_key);
    if ($key === false || !openssl_sign($input, $signature, $key, OPENSSL_ALGO_SHA256)) {
        return new WP_Error('popwood_firebase_signing_failed', 'Firebase sign-in is temporarily unavailable.', array('status' => 503));
    }
    return $input . '.' . rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');
}
