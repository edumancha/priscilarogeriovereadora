<?php

namespace App\Console\Commands;

use App\Models\Report;
use App\Services\Counters;
use App\Support\Options;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Importa os dados que estavam no Lovable Cloud (Supabase) a partir dos CSVs
 * exportados de cada tabela. Mantém os IDs originais, então pode rodar de novo
 * sem duplicar (atualiza o que já existe).
 *
 * Arquivos esperados na pasta (os que não existirem são ignorados):
 *   projects.csv, suggestions.csv, comments.csv, votes.csv, reports.csv
 */
class ImportLovableData extends Command
{
    protected $signature = 'lovable:importar
        {pasta : Pasta com os CSVs exportados do Lovable}
        {--simular : Apenas lê e valida, sem gravar nada}';

    protected $description = 'Importa projetos, sugestões, comentários, votos e denúncias exportados do Lovable Cloud';

    private bool $dry = false;

    public function handle(): int
    {
        $dir = rtrim($this->argument('pasta'), '/\\');
        $this->dry = (bool) $this->option('simular');

        if (! is_dir($dir)) {
            $this->error("Pasta não encontrada: {$dir}");

            return self::FAILURE;
        }

        if ($this->dry) {
            $this->warn('Modo simulação: nada será gravado.');
        }

        DB::beginTransaction();

        try {
            $this->importProjects($dir);
            $this->importSuggestions($dir);
            $this->importComments($dir);
            $hasVotes = $this->importVotes($dir);
            $this->importReports($dir);
            $this->refreshCounters($hasVotes);

            $this->dry ? DB::rollBack() : DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            $this->error('Importação cancelada: '.$e->getMessage());

            return self::FAILURE;
        }

        $this->info($this->dry ? 'Simulação concluída.' : 'Importação concluída.');

        return self::SUCCESS;
    }

    private function importProjects(string $dir): void
    {
        $rows = $this->read($dir.'/projects.csv');

        foreach ($rows as $r) {
            $status = in_array($r['status'] ?? null, Options::PROJECT_STATUS, true) ? $r['status'] : 'andamento';

            $this->upsert('projects', $r['id'], [
                'title' => $r['title'],
                'description' => $r['description'],
                'category' => $this->category($r['category'] ?? null),
                'area' => $this->nullable($r['area'] ?? null),
                'status' => $status,
                'is_published' => $this->bool($r['is_published'] ?? 'true'),
                'allow_votes' => true,
                'allow_comments' => true,
                'order_index' => (int) ($r['order_index'] ?? 0),
                'votes_up' => (int) ($r['votes_up'] ?? 0),
                'votes_down' => (int) ($r['votes_down'] ?? 0),
                'comments_count' => (int) ($r['comments_count'] ?? 0),
                'created_at' => $this->date($r['created_at'] ?? null) ?? now(),
                'updated_at' => $this->date($r['updated_at'] ?? null) ?? now(),
            ]);
        }

        $this->line('Projetos: '.count($rows));
    }

    private function importSuggestions(string $dir): void
    {
        $rows = $this->read($dir.'/suggestions.csv');

        foreach ($rows as $r) {
            $status = in_array($r['status'] ?? null, Options::SUGGESTION_STATUS, true) ? $r['status'] : 'recebida';
            $anonymous = $this->bool($r['is_anonymous'] ?? 'true');

            $this->upsert('suggestions', $r['id'], [
                'title' => $r['title'],
                'description' => $r['description'],
                'category' => $this->category($r['category'] ?? null),
                'neighborhood' => $this->nullable($r['neighborhood'] ?? null),
                'author_name' => $anonymous ? null : $this->nullable($r['author_name'] ?? null),
                'is_anonymous' => $anonymous,
                // No Lovable as sugestões eram publicadas direto
                'moderation' => $this->bool($r['is_approved'] ?? 'true') ? 'aprovada' : 'pendente',
                'status' => $status,
                'admin_response' => $this->nullable($r['admin_response'] ?? null),
                'status_updated_at' => $this->date($r['status_updated_at'] ?? null),
                'votes_up' => (int) ($r['votes_up'] ?? 0),
                'votes_down' => (int) ($r['votes_down'] ?? 0),
                'comments_count' => (int) ($r['comments_count'] ?? 0),
                'created_at' => $this->date($r['created_at'] ?? null) ?? now(),
                'updated_at' => $this->date($r['updated_at'] ?? null) ?? now(),
            ]);
        }

        $this->line('Sugestões: '.count($rows));
    }

    private function importComments(string $dir): void
    {
        $rows = $this->read($dir.'/comments.csv');

        foreach ($rows as $r) {
            if (! in_array($r['item_type'] ?? null, Options::ITEM_TYPES, true)) {
                continue;
            }

            $name = $this->nullable($r['author_name'] ?? null);

            $this->upsert('comments', $r['id'], [
                'item_type' => $r['item_type'],
                'item_id' => $r['item_id'],
                'author_name' => $name,
                'is_anonymous' => $name === null || $this->bool($r['is_anonymous'] ?? 'false'),
                'content' => $r['content'],
                'status' => $this->bool($r['is_approved'] ?? 'true') ? 'aprovado' : 'pendente',
                'created_at' => $this->date($r['created_at'] ?? null) ?? now(),
                'updated_at' => $this->date($r['created_at'] ?? null) ?? now(),
            ]);
        }

        $this->line('Comentários: '.count($rows));
    }

    private function importVotes(string $dir): bool
    {
        $file = $dir.'/votes.csv';
        if (! is_file($file)) {
            $this->line('Votos: votes.csv não encontrado, mantendo os totais dos CSVs.');

            return false;
        }

        $rows = $this->read($file);

        foreach ($rows as $r) {
            if (! in_array($r['item_type'] ?? null, Options::ITEM_TYPES, true) || ! in_array($r['vote'] ?? null, ['up', 'down'], true)) {
                continue;
            }

            $voter = $this->nullable($r['device_id'] ?? null) ?? $this->nullable($r['profile_id'] ?? null) ?? $r['id'];

            $attributes = [
                'item_type' => $r['item_type'],
                'item_id' => $r['item_id'],
                'voter_hash' => hash_hmac('sha256', 'lovable:'.$voter, (string) config('app.key')),
            ];

            DB::table('votes')->updateOrInsert($attributes, [
                'vote' => $r['vote'],
                'created_at' => $this->date($r['created_at'] ?? null) ?? now(),
                'updated_at' => now(),
            ]);
        }

        $this->line('Votos: '.count($rows));

        return true;
    }

    private function importReports(string $dir): void
    {
        $rows = $this->read($dir.'/reports.csv');

        usort($rows, fn ($a, $b) => strcmp($a['created_at'] ?? '', $b['created_at'] ?? ''));

        foreach ($rows as $r) {
            $existing = DB::table('reports')->where('id', $r['id'])->value('protocol');

            $this->upsert('reports', $r['id'], [
                'protocol' => $existing ?? Report::nextProtocol(),
                'reporter_name' => $r['reporter_name'],
                'reporter_contact' => $r['reporter_contact'],
                'category' => array_key_exists($r['category'] ?? '', Options::REPORT_CATEGORIES) ? $r['category'] : 'outro',
                'title' => $r['title'],
                'description' => $r['description'],
                'location' => $this->nullable($r['location'] ?? null),
                'neighborhood' => $this->nullable($r['neighborhood'] ?? null),
                'status' => in_array($r['status'] ?? null, Options::REPORT_STATUS, true) ? $r['status'] : 'pending',
                'priority' => in_array($r['priority'] ?? null, Options::REPORT_PRIORITY, true) ? $r['priority'] : 'medium',
                'internal_notes' => $this->nullable($r['internal_notes'] ?? null),
                'created_at' => $this->date($r['created_at'] ?? null) ?? now(),
                'updated_at' => $this->date($r['updated_at'] ?? null) ?? now(),
            ]);
        }

        $this->line('Denúncias: '.count($rows));
    }

    private function refreshCounters(bool $votes): void
    {
        foreach (['project' => 'projects', 'suggestion' => 'suggestions'] as $type => $table) {
            foreach (DB::table($table)->pluck('id') as $id) {
                Counters::refreshComments($type, $id);
                if ($votes) {
                    Counters::refreshVotes($type, $id);
                }
            }
        }
    }

    private function upsert(string $table, string $id, array $values): void
    {
        DB::table($table)->updateOrInsert(['id' => $id], $values);
    }

    /** @return array<int, array<string, string>> */
    private function read(string $file): array
    {
        if (! is_file($file)) {
            $this->line(basename($file).': não encontrado, pulando.');

            return [];
        }

        $handle = fopen($file, 'r');
        $first = fgets($handle);
        rewind($handle);
        // Detecta separador (vírgula ou ponto e vírgula)
        $sep = substr_count((string) $first, ';') > substr_count((string) $first, ',') ? ';' : ',';

        $header = fgetcsv($handle, 0, $sep, '"', '');
        $header = array_map(fn ($h) => trim(preg_replace('/^\xEF\xBB\xBF/', '', (string) $h)), $header ?: []);

        $rows = [];
        while (($line = fgetcsv($handle, 0, $sep, '"', '')) !== false) {
            if ($line === [null]) {
                continue;
            }
            $rows[] = array_combine($header, array_pad(array_slice($line, 0, count($header)), count($header), ''));
        }
        fclose($handle);

        return array_values(array_filter($rows, fn ($r) => ! empty($r['id'])));
    }

    private function bool(?string $value): bool
    {
        return in_array(mb_strtolower(trim((string) $value)), ['true', 't', '1', 'yes', 'sim'], true);
    }

    private function nullable(?string $value): ?string
    {
        $value = trim((string) $value);

        return ($value === '' || mb_strtolower($value) === 'null') ? null : $value;
    }

    private function date(?string $value): ?Carbon
    {
        $value = $this->nullable($value);

        return $value ? Carbon::parse($value)->setTimezone(config('app.timezone')) : null;
    }

    private function category(?string $value): string
    {
        return array_key_exists((string) $value, Options::CATEGORIES) ? $value : 'social';
    }
}
