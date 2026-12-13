<?php

namespace App\Services;

use Midtrans\Config;
use Midtrans\Snap;

class MidtransService
{
    public function __construct()
    {
        Config::$serverKey = config('services.midtrans.server_key');
        Config::$isProduction = config('services.midtrans.is_production');
        Config::$isSanitized = config('services.midtrans.is_sanitized');
        Config::$is3ds = config('services.midtrans.is_3ds');

        $caBundle = base_path('vendor/midtrans/midtrans-php/data/cacert.pem');
        if (! ini_get('curl.cainfo') && ! ini_get('openssl.cafile') && file_exists($caBundle)) {
            Config::$curlOptions[CURLOPT_CAINFO] = $caBundle;
            Config::$curlOptions[CURLOPT_HTTPHEADER] ??= [];
        }
    }

    /**
     * Request a Snap token from Midtrans for the given transaction params.
     */
    public function createSnapToken(array $params): string
    {
        return Snap::getSnapToken($params);
    }
}
