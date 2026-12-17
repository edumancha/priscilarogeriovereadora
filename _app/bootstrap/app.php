<?php

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

/*
|--------------------------------------------------------------------------
| Produção na Hostinger (deploy automático)
|--------------------------------------------------------------------------
| No servidor o Laravel fica em  domains/DOMINIO/public_html/_app  e as
| configurações em  domains/DOMINIO/private  (fora do public_html):
|   private/.env      → senhas e chaves
|   private/storage/  → logs, cache e sessões (sobrevivem a cada deploy)
| Localmente (WAMP / php artisan serve) a pasta private não existe e tudo
| funciona no modo padrão do Laravel (.env e storage dentro de backend/).
*/
$privateDir = dirname(__DIR__, 3).'/private';
$usePrivate = is_file($privateDir.'/.env');

if ($usePrivate) {
    foreach (['storage/app/private', 'storage/app/public', 'storage/framework/cache/data',
        'storage/framework/sessions', 'storage/framework/views', 'storage/logs'] as $dir) {
        if (! is_dir($privateDir.'/'.$dir)) {
            @mkdir($privateDir.'/'.$dir, 0755, true);
        }
    }
}

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Autenticação apenas por Bearer token (Sanctum). Não ativar statefulApi().
        $middleware->alias([
            'role' => \App\Http\Middleware\EnsureRole::class,
            'active' => \App\Http\Middleware\EnsureActiveUser::class,
            'reports.access' => \App\Http\Middleware\EnsureCanViewReports::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => $request->is('api/*') || $request->expectsJson());

        $exceptions->render(function (AuthenticationException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json(['message' => 'Sessão expirada. Entre novamente.'], 401);
            }
        });
    })->create();

if ($usePrivate) {
    $app->useEnvironmentPath($privateDir);
    $app->useStoragePath($privateDir.'/storage');
}

return $app;
