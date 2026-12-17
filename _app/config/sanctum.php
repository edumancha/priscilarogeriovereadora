<?php

return [

    /*
    | O painel usa apenas tokens Bearer. Nenhum domínio "stateful".
    */
    'stateful' => [],

    'guard' => ['web'],

    // Minutos até o token expirar (padrão: 7 dias)
    'expiration' => (int) env('SANCTUM_EXPIRATION', 10080),

    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', ''),

    'middleware' => [
        'authenticate_session' => Laravel\Sanctum\Http\Middleware\AuthenticateSession::class,
        'encrypt_cookies' => Illuminate\Cookie\Middleware\EncryptCookies::class,
        'validate_csrf_token' => Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ],

];
