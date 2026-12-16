<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\Options;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/** Gestão da equipe — somente administradoras */
class UserController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => User::orderBy('name')->get()->map->toPanelArray(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', Password::min(8)],
            'role' => ['required', Rule::in(Options::ROLES)],
            'can_view_reports' => ['boolean'],
        ]);

        $data['email'] = mb_strtolower(trim($data['email']));
        $user = User::create($data + ['is_active' => true]);

        return response()->json(['data' => $user->toPanelArray(), 'message' => 'Usuário criado.'], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['sometimes', 'nullable', Password::min(8)],
            'role' => ['sometimes', Rule::in(Options::ROLES)],
            'can_view_reports' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $self = $request->user()->is($user);
        if ($self && ((isset($data['role']) && $data['role'] !== 'admin') || (isset($data['is_active']) && ! $data['is_active']))) {
            return response()->json(['message' => 'Você não pode remover o próprio acesso de administradora.'], 422);
        }

        if (array_key_exists('password', $data) && ! $data['password']) {
            unset($data['password']);
        }
        if (isset($data['email'])) {
            $data['email'] = mb_strtolower(trim($data['email']));
        }

        $user->update($data);

        if (isset($data['password']) || (isset($data['is_active']) && ! $data['is_active'])) {
            $user->tokens()->delete();
        }

        return response()->json(['data' => $user->fresh()->toPanelArray(), 'message' => 'Usuário atualizado.']);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($request->user()->is($user)) {
            return response()->json(['message' => 'Você não pode excluir o próprio usuário.'], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'Usuário excluído.']);
    }
}
