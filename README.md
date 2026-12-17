# Site da Vereadora Priscila Rogério — Mandato Participativo

Site institucional com participação popular: projetos do mandato (voto e comentário), fórum de sugestões, portal de denúncias e o **Painel do Mandato** para a vereadora e a equipe.

> O briefing original do Lovable está em `docs/briefing-original.md`.

## Estrutura

```
/            → site em React + Vite + Tailwind/shadcn (a raiz continua sendo o front)
/backend     → API Laravel 11 + Sanctum (Bearer token) + MySQL
/public      → arquivos estáticos copiados para o build (favicon, robots.txt)
/deploy      → build.sh e arquivos do servidor (.htaccess, laravel.php, modelo do .env)
/.github     → workflow de testes e deploy
```

O front chama a API em `/api` (variável `VITE_API_URL`). Em produção, site e API ficam **no mesmo domínio**, então não é preciso configurar CORS.

## O que o painel faz (`/admin`)

| Módulo | O que dá para fazer |
|---|---|
| Visão geral | Pendências (comentários, sugestões, denúncias) e projetos mais votados |
| Banners da Home | Carrossel no topo da página inicial. Cada banner tem imagem desktop (1920×1080) e mobile (800×924, opcional), link opcional, liga/desliga e ordem. Com mais de um banner ativo, eles rolam sozinhos a cada 6 s |
| Projetos | Criar, editar, publicar ou despublicar, reordenar e excluir. Também dá para encerrar a votação ou os comentários de um projeto |
| Comentários | Aprovar, rejeitar ou excluir, um a um ou em lote. **Nada aparece no site antes de aprovado** (vale para projetos e sugestões) |
| Sugestões | Publicar ou rejeitar as novas (**ficam ocultas até a aprovação**), definir o andamento e a resposta pública do mandato |
| Denúncias | Lista sigilosa com protocolo, situação, prioridade e anotações internas. **Não existe nenhuma rota pública de leitura** |
| Equipe | Usuários, com perfil *Administradora* (tudo) ou *Equipe* (sem exclusões). A permissão "pode ver denúncias" é marcada um a um |
| Minha conta | Troca de senha |

Regras de acesso:
- Só a **administradora** pode excluir e gerenciar a equipe.
- As denúncias só aparecem para a administradora e para quem tiver a permissão "pode ver denúncias".
- Desativar um usuário derruba as sessões abertas dele na hora.

Anti-spam no site: uma sugestão a cada 10 min por dispositivo/IP, limite de comentários e denúncias por IP e um voto por item por dispositivo (votar de novo retira o voto; votar no outro botão troca o voto). Guardamos só hashes do IP e do dispositivo (LGPD).

## Rodando localmente

### API (Laravel)

```bash
cd backend
composer install
cp .env.example .env        # ajuste DB_* e ADMIN_EMAIL / ADMIN_PASSWORD
php artisan key:generate
php artisan migrate
php artisan db:seed         # cria a administradora com os dados do .env
php artisan serve           # http://127.0.0.1:8000
php artisan test            # testes de feature (SQLite em memória)
```

### Site (React)

```bash
npm install
npm run dev                 # http://localhost:8080 — o Vite repassa /api para VITE_DEV_API_TARGET
```

Se a API rodar pelo WAMP em vez do `php artisan serve`, aponte `VITE_DEV_API_TARGET` no `.env` da raiz para o endereço dela.

## Publicação (deploy automático)

Merge da `develop` na `main` → o GitHub Actions roda os testes da API, compila o site e atualiza a branch `deploy` → a Hostinger publica sozinha. Push na `develop` só testa, não publica.

No servidor: `public_html` recebe o site compilado, o `laravel.php` e o Laravel em `_app/`; o `.env` e o `storage` ficam em `private/`, fora do `public_html`. Passo a passo da instalação em [docs/DEPLOY-HOSTINGER.md](docs/DEPLOY-HOSTINGER.md).

## Migrando os dados do Lovable Cloud

No Lovable, exporte cada tabela em CSV (Cloud → Database) com os nomes `projects.csv`, `suggestions.csv`, `comments.csv`, `votes.csv` e `reports.csv`. Coloque os arquivos numa pasta e rode:

```bash
php artisan lovable:importar caminho/da/pasta --simular   # só confere
php artisan lovable:importar caminho/da/pasta             # grava
```

- O comando mantém os IDs originais e pode ser rodado de novo sem duplicar nada.
- O que já estava publicado no Lovable entra como aprovado/publicado.
- As denúncias recebem protocolo pela ordem de chegada.
- Os contadores de votos e comentários são recalculados no final.

**Não importamos os usuários do Lovable.** As contas do painel são criadas de novo pelo seeder e pela tela "Equipe".
