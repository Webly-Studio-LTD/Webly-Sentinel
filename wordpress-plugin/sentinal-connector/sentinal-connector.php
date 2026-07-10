<?php
/**
 * Plugin Name: Sentinal Connector
 * Description: Pull-model connector for Webly Sentinal. Polls Sentinal for APPROVED changes only (SEO titles, meta descriptions, internal links, article drafts) and applies them. Sentinal never receives credentials for this site; this plugin only ever applies the whitelisted change kinds below.
 * Version: 0.1.0
 * Author: Webly
 * License: GPL-2.0-or-later
 */

if (!defined('ABSPATH')) {
    exit;
}

class Sentinal_Connector
{
    const OPTION_URL   = 'sentinal_base_url';
    const OPTION_TOKEN = 'sentinal_site_token';
    const CRON_HOOK    = 'sentinal_poll_event';
    // The complete set of change kinds this plugin will ever apply.
    const ALLOWED_KINDS = array('title', 'meta', 'link', 'content');

    public static function init()
    {
        add_action('admin_menu', array(__CLASS__, 'admin_menu'));
        add_action('admin_init', array(__CLASS__, 'register_settings'));
        add_action(self::CRON_HOOK, array(__CLASS__, 'poll'));
        add_filter('cron_schedules', array(__CLASS__, 'add_schedule'));

        register_activation_hook(__FILE__, array(__CLASS__, 'activate'));
        register_deactivation_hook(__FILE__, array(__CLASS__, 'deactivate'));
    }

    public static function add_schedule($schedules)
    {
        $schedules['sentinal_five_minutes'] = array(
            'interval' => 300,
            'display'  => 'Every 5 minutes (Sentinal)',
        );
        return $schedules;
    }

    public static function activate()
    {
        if (!wp_next_scheduled(self::CRON_HOOK)) {
            wp_schedule_event(time() + 60, 'sentinal_five_minutes', self::CRON_HOOK);
        }
    }

    public static function deactivate()
    {
        wp_clear_scheduled_hook(self::CRON_HOOK);
    }

    // ── Settings UI ─────────────────────────────────────────────────────

    public static function admin_menu()
    {
        add_options_page('Sentinal', 'Sentinal', 'manage_options', 'sentinal', array(__CLASS__, 'settings_page'));
    }

    public static function register_settings()
    {
        register_setting('sentinal', self::OPTION_URL, array('sanitize_callback' => 'esc_url_raw'));
        register_setting('sentinal', self::OPTION_TOKEN, array('sanitize_callback' => 'sanitize_text_field'));
    }

    public static function settings_page()
    {
        ?>
        <div class="wrap">
            <h1>Sentinal Connector</h1>
            <p>Paste the values from Sentinal &rarr; your site &rarr; Settings &rarr; WordPress plugin.</p>
            <form method="post" action="options.php">
                <?php settings_fields('sentinal'); ?>
                <table class="form-table">
                    <tr>
                        <th><label for="sentinal_base_url">Sentinal URL</label></th>
                        <td><input type="url" id="sentinal_base_url" name="<?php echo esc_attr(self::OPTION_URL); ?>"
                                   value="<?php echo esc_attr(get_option(self::OPTION_URL, '')); ?>"
                                   class="regular-text" placeholder="https://webly-sentinal.vercel.app"></td>
                    </tr>
                    <tr>
                        <th><label for="sentinal_site_token">Site token</label></th>
                        <td><input type="text" id="sentinal_site_token" name="<?php echo esc_attr(self::OPTION_TOKEN); ?>"
                                   value="<?php echo esc_attr(get_option(self::OPTION_TOKEN, '')); ?>"
                                   class="regular-text" autocomplete="off"></td>
                    </tr>
                </table>
                <?php submit_button(); ?>
            </form>
            <p><em>Last poll:</em> <?php echo esc_html(get_option('sentinal_last_poll', 'never')); ?></p>
        </div>
        <?php
    }

    // ── The poll → apply → report loop ──────────────────────────────────

    public static function poll()
    {
        $base  = rtrim(get_option(self::OPTION_URL, ''), '/');
        $token = get_option(self::OPTION_TOKEN, '');
        if (!$base || !$token) {
            return;
        }

        $res = wp_remote_get($base . '/api/plugin/poll?token=' . rawurlencode($token), array('timeout' => 20));
        update_option('sentinal_last_poll', gmdate('Y-m-d H:i:s') . ' UTC');
        if (is_wp_error($res) || wp_remote_retrieve_response_code($res) !== 200) {
            return;
        }

        $body = json_decode(wp_remote_retrieve_body($res), true);
        if (!is_array($body)) {
            return;
        }

        $results = array();

        foreach ((array) ($body['changes'] ?? array()) as $change) {
            $results[] = self::apply_change($change, /* revert */ false);
        }
        foreach ((array) ($body['reverts'] ?? array()) as $change) {
            $results[] = self::apply_change($change, /* revert */ true);
        }

        $results = array_values(array_filter($results));
        if (!$results) {
            return;
        }

        wp_remote_post($base . '/api/plugin/applied', array(
            'timeout' => 20,
            'headers' => array('content-type' => 'application/json'),
            'body'    => wp_json_encode(array('token' => $token, 'results' => $results)),
        ));
    }

    /**
     * Apply one change. Only ALLOWED_KINDS; anything else is rejected.
     * $change: { id, kind, target, after|before: { value | ... } }
     */
    private static function apply_change($change, $revert)
    {
        $id   = isset($change['id']) ? (string) $change['id'] : '';
        $kind = isset($change['kind']) ? (string) $change['kind'] : '';
        if (!$id || !in_array($kind, self::ALLOWED_KINDS, true)) {
            return null;
        }

        $payload = $revert ? ($change['before'] ?? array()) : ($change['after'] ?? array());
        $applied = $revert ? 'reverted' : 'published';

        try {
            switch ($kind) {
                case 'title':
                case 'meta':
                    $ok = self::apply_seo_field($change['target'] ?? '/', $kind, (string) ($payload['value'] ?? ''));
                    break;
                case 'link':
                    $ok = self::apply_link_insertion($change, $revert);
                    break;
                case 'content':
                    $ok = $revert ? self::trash_draft($payload) : self::create_draft($payload);
                    break;
                default:
                    $ok = false;
            }
            return array('id' => $id, 'ok' => (bool) $ok, 'applied' => $applied,
                'error' => $ok ? null : 'not applied');
        } catch (Exception $e) {
            return array('id' => $id, 'ok' => false, 'applied' => $applied, 'error' => $e->getMessage());
        }
    }

    /** Resolve a target path ("/" or "/about/") to a post/page ID. */
    private static function resolve_target($target)
    {
        if ($target === '/' || $target === '' || $target === null) {
            $front = (int) get_option('page_on_front');
            return $front ?: null;
        }
        $post_id = url_to_postid(home_url($target));
        return $post_id ?: null;
    }

    /** Write a title/meta value into whichever SEO plugin is active (or core title). */
    private static function apply_seo_field($target, $kind, $value)
    {
        $post_id = self::resolve_target($target);
        if (!$post_id || $value === '') {
            return false;
        }

        if ($kind === 'meta') {
            if (defined('WPSEO_VERSION')) {                       // Yoast
                update_post_meta($post_id, '_yoast_wpseo_metadesc', $value);
            } elseif (class_exists('RankMath')) {                  // Rank Math
                update_post_meta($post_id, 'rank_math_description', $value);
            } elseif (function_exists('aioseo')) {                 // AIOSEO
                update_post_meta($post_id, '_aioseo_description', $value);
            } else {
                return false; // no SEO plugin — nowhere safe to write a meta description
            }
            return true;
        }

        // kind === 'title' → SEO title field when available, else the post title
        if (defined('WPSEO_VERSION')) {
            update_post_meta($post_id, '_yoast_wpseo_title', $value);
        } elseif (class_exists('RankMath')) {
            update_post_meta($post_id, 'rank_math_title', $value);
        } elseif (function_exists('aioseo')) {
            update_post_meta($post_id, '_aioseo_title', $value);
        } else {
            wp_update_post(array('ID' => $post_id, 'post_title' => $value));
        }
        return true;
    }

    /** Insert (or remove) a proposed internal link: exact sentence swap in post content. */
    private static function apply_link_insertion($change, $revert)
    {
        $post_id = self::resolve_target($change['target'] ?? '');
        if (!$post_id) {
            return false;
        }
        $post = get_post($post_id);
        if (!$post) {
            return false;
        }
        $payload = $revert ? ($change['before'] ?? array()) : ($change['after'] ?? array());
        $find    = (string) ($revert ? ($payload['with_link'] ?? '') : ($payload['original'] ?? ''));
        $replace = (string) ($revert ? ($payload['original'] ?? '') : ($payload['with_link'] ?? ''));
        if ($find === '' || $replace === '' || strpos($post->post_content, $find) === false) {
            return false;
        }
        $content = self::str_replace_once($find, $replace, $post->post_content);
        wp_update_post(array('ID' => $post_id, 'post_content' => $content));
        return true;
    }

    private static function str_replace_once($find, $replace, $subject)
    {
        $pos = strpos($subject, $find);
        if ($pos === false) {
            return $subject;
        }
        return substr_replace($subject, $replace, $pos, strlen($find));
    }

    /** Content changes only ever create DRAFTS — publishing stays a human act in WP. */
    private static function create_draft($payload)
    {
        $title = sanitize_text_field((string) ($payload['title'] ?? ''));
        $body  = wp_kses_post((string) ($payload['body'] ?? ''));
        if (!$title || !$body) {
            return false;
        }
        $post_id = wp_insert_post(array(
            'post_title'   => $title,
            'post_content' => $body,
            'post_status'  => 'draft',
            'post_type'    => 'post',
        ), true);
        if (is_wp_error($post_id)) {
            return false;
        }
        if (!empty($payload['metaDescription']) && defined('WPSEO_VERSION')) {
            update_post_meta($post_id, '_yoast_wpseo_metadesc', sanitize_text_field($payload['metaDescription']));
        }
        return true;
    }

    private static function trash_draft($payload)
    {
        $title = (string) ($payload['title'] ?? '');
        if (!$title) {
            return false;
        }
        $existing = get_page_by_title($title, OBJECT, 'post');
        if ($existing && $existing->post_status === 'draft') {
            wp_trash_post($existing->ID);
            return true;
        }
        return false;
    }
}

Sentinal_Connector::init();
