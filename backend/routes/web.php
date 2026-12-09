<?php

use Illuminate\Support\Facades\Route;

// O site é servido pelo build do React. Aqui só existe a API (/api/*).
Route::get('/', fn () => response()->json(['app' => config('app.name'), 'status' => 'ok']));
