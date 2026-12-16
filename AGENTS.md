# AGENTS.md

## Arquitetura

- O projeto saiu do Lovable Cloud (Supabase). Agora o front (raiz, React + Vite) consome a API Laravel em `backend/` por `src/lib/api.ts`. Não reintroduza `@supabase/supabase-js`.
- A autenticação do painel usa apenas Bearer token do Sanctum. Não ative `statefulApi()`.
- Valores de "enum" (categorias, status, prioridades) ficam em `backend/app/Support/Options.php` e são espelhados em `src/lib/options.ts`. Altere os dois juntos.
- Os contadores `votes_up`, `votes_down` e `comments_count` são sempre recalculados por `App\Services\Counters`. Não os incremente à mão.

## Regras de negócio

- Comentários (de projetos e de sugestões) e sugestões novas entram como pendentes e só aparecem no site depois de aprovados no painel.
- Denúncias não têm rota pública de leitura. Ficam visíveis só para a administradora ou para quem tem `can_view_reports`.
- Só o perfil `admin` exclui conteúdo e gerencia a equipe.

## Verificação

- Depois de mudar a API, rode `php artisan test` em `backend/`.
- Teste os fluxos do cidadão de ponta a ponta no navegador, com dados reais, e apague os registros criados no teste. Por quê: o cliente não quer conteúdo de teste no banco.
