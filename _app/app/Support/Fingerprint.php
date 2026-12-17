<?php

namespace App\Support;

use Illuminate\Http\Request;

/**
 * Gera hashes irreversíveis do dispositivo e do IP. Guardamos só o hash
 * (LGPD): serve para limitar spam e votos repetidos, sem armazenar o dado bruto.
 */
final class Fingerprint
{
    public static function device(Request $request): ?string
    {
        $raw = trim((string) $request->header('X-Device-Fingerprint', ''));

        if ($raw === '' || strlen($raw) > 200) {
            return null;
        }

        return self::hash('device:'.$raw);
    }

    /** Hash do dispositivo; sem fingerprint, usa IP + navegador. */
    public static function voter(Request $request): string
    {
        return self::device($request)
            ?? self::hash('fallback:'.$request->ip().'|'.$request->userAgent());
    }

    public static function ip(Request $request): ?string
    {
        $ip = $request->ip();

        return $ip ? self::hash('ip:'.$ip) : null;
    }

    private static function hash(string $value): string
    {
        return hash_hmac('sha256', $value, (string) config('app.key'));
    }
}
