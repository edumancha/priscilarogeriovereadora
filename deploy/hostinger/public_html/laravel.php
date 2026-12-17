<?php

/*
| Ponto de entrada do Laravel na Hostinger.
| O .htaccess manda para cá tudo que começa com /api; o código fica em _app/
| (bloqueado para o navegador) e as configurações em ../private/.env.
*/

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

if (file_exists($maintenance = __DIR__.'/_app/storage/framework/maintenance.php')) {
    require $maintenance;
}

require __DIR__.'/_app/vendor/autoload.php';

/** @var \Illuminate\Foundation\Application $app */
$app = require_once __DIR__.'/_app/bootstrap/app.php';

$app->handleRequest(Request::capture());
