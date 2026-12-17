<?php

use App\Http\Controllers\Api\Admin;
use App\Http\Controllers\Api\PublicBannerController;
use App\Http\Controllers\Api\PublicCommentController;
use App\Http\Controllers\Api\PublicProjectController;
use App\Http\Controllers\Api\PublicReportController;
use App\Http\Controllers\Api\PublicSuggestionController;
use App\Http\Controllers\Api\PublicVoteController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Site público
|--------------------------------------------------------------------------
*/
Route::get('/banners', [PublicBannerController::class, 'index']);
Route::get('/projects', [PublicProjectController::class, 'index']);
Route::get('/suggestions', [PublicSuggestionController::class, 'index']);
Route::get('/comments/{itemType}/{itemId}', [PublicCommentController::class, 'index'])
    ->whereIn('itemType', ['project', 'suggestion'])
    ->whereUuid('itemId');

Route::post('/suggestions', [PublicSuggestionController::class, 'store'])->middleware('throttle:10,60');
Route::post('/comments', [PublicCommentController::class, 'store'])->middleware('throttle:6,10');
Route::post('/votes', [PublicVoteController::class, 'store'])->middleware('throttle:60,1');
// Denúncias: somente envio. Leitura existe apenas no painel.
Route::post('/reports', [PublicReportController::class, 'store'])->middleware('throttle:5,60');

/*
|--------------------------------------------------------------------------
| Painel da Vereadora
|--------------------------------------------------------------------------
*/
Route::prefix('admin')->group(function () {
    Route::post('/login', [Admin\AuthController::class, 'login'])->middleware('throttle:8,1');

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::get('/me', [Admin\AuthController::class, 'me']);
        Route::post('/logout', [Admin\AuthController::class, 'logout']);
        Route::put('/password', [Admin\AuthController::class, 'updatePassword']);

        Route::get('/dashboard', Admin\DashboardController::class);

        // Projetos do mandato
        Route::get('/projects', [Admin\ProjectController::class, 'index']);
        Route::post('/projects', [Admin\ProjectController::class, 'store']);
        Route::put('/projects/reorder', [Admin\ProjectController::class, 'reorder']);
        Route::get('/projects/{project}', [Admin\ProjectController::class, 'show']);
        Route::put('/projects/{project}', [Admin\ProjectController::class, 'update']);

        // Banners da Home (edição via POST por causa do upload)
        Route::get('/banners', [Admin\BannerController::class, 'index']);
        Route::post('/banners', [Admin\BannerController::class, 'store']);
        Route::put('/banners/reorder', [Admin\BannerController::class, 'reorder']);
        Route::post('/banners/{banner}', [Admin\BannerController::class, 'update']);

        // Moderação de comentários (projetos e sugestões)
        Route::get('/comments', [Admin\CommentController::class, 'index']);
        Route::post('/comments/moderate', [Admin\CommentController::class, 'moderate']);

        // Fórum de sugestões
        Route::get('/suggestions', [Admin\SuggestionController::class, 'index']);
        Route::put('/suggestions/{suggestion}', [Admin\SuggestionController::class, 'update']);

        // Denúncias (restritas)
        Route::middleware('reports.access')->group(function () {
            Route::get('/reports', [Admin\ReportController::class, 'index']);
            Route::get('/reports/{report}', [Admin\ReportController::class, 'show']);
            Route::put('/reports/{report}', [Admin\ReportController::class, 'update']);
        });

        // Ações só da administradora: exclusões e equipe
        Route::middleware('role:admin')->group(function () {
            Route::delete('/projects/{project}', [Admin\ProjectController::class, 'destroy']);
            Route::delete('/banners/{banner}', [Admin\BannerController::class, 'destroy']);
            Route::delete('/comments/{comment}', [Admin\CommentController::class, 'destroy']);
            Route::delete('/suggestions/{suggestion}', [Admin\SuggestionController::class, 'destroy']);
            Route::delete('/reports/{report}', [Admin\ReportController::class, 'destroy']);

            Route::get('/users', [Admin\UserController::class, 'index']);
            Route::post('/users', [Admin\UserController::class, 'store']);
            Route::put('/users/{user}', [Admin\UserController::class, 'update']);
            Route::delete('/users/{user}', [Admin\UserController::class, 'destroy']);
        });
    });
});
