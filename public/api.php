<?php

/*
|--------------------------------------------------------------------------
| Ponte da API Laravel na Hostinger
|--------------------------------------------------------------------------
| Este arquivo fica em public_html/api.php. O .htaccess envia todas as
| requisições /api/* para cá, e ele carrega o Laravel que está na pasta
| "backend", FORA do public_html (ex.: domains/SEU_DOMINIO/backend).
| Se a pasta tiver outro nome/local, ajuste $backend abaixo.
*/

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

$backend = __DIR__.'/../backend';

if (file_exists($maintenance = $backend.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

require $backend.'/vendor/autoload.php';

/** @var \Illuminate\Foundation\Application $app */
$app = require_once $backend.'/bootstrap/app.php';

$app->handleRequest(Request::capture());
