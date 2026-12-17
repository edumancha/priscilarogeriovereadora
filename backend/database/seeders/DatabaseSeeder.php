<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Cria a administradora a partir do .env (ADMIN_EMAIL / ADMIN_PASSWORD).
     * Pode rodar quantas vezes quiser: não duplica nem troca a senha existente.
     */
    public function run(): void
    {
        $email = mb_strtolower(trim((string) env('ADMIN_EMAIL')));
        $password = (string) env('ADMIN_PASSWORD');

        $this->call(BannerSeeder::class);

        if ($email === '' || $password === '') {
            $this->command?->warn('Defina ADMIN_EMAIL e ADMIN_PASSWORD no .env para criar a administradora.');

            return;
        }

        $user = User::firstOrCreate(['email' => $email], [
            'name' => env('ADMIN_NAME', 'Administradora'),
            'password' => $password,
            'role' => 'admin',
            'can_view_reports' => true,
            'is_active' => true,
        ]);

        $this->command?->info($user->wasRecentlyCreated
            ? "Administradora criada: {$email}"
            : "Usuária {$email} já existia; nada alterado.");
    }
}
