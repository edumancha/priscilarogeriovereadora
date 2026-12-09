<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCanViewReports
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user()?->canViewReports()) {
            return response()->json(['message' => 'Seu usuário não tem acesso às denúncias.'], 403);
        }

        return $next($request);
    }
}
