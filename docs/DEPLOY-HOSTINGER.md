# Publicação automática na Hostinger

```
develop ──merge──▶ main ──▶ GitHub Actions (testes + build) ──▶ branch "deploy" ──▶ Hostinger puxa para o public_html
```

- **Push na `develop`:** o GitHub roda os testes da API e confere se o pacote monta. Nada é publicado.
- **Merge da `develop` na `main`:** mesma coisa e, se tudo passar, a branch `deploy` é atualizada e a Hostinger publica.
- Se algum teste ou o build falhar, a `deploy` **não muda** e o site continua na versão anterior.
- Nunca mexa na branch `deploy` à mão.

```
domains/SEUDOMINIO/
├── public_html/                  ← vem da branch "deploy"
│   ├── index.html, assets/ ...       site e painel (React compilado)
│   ├── .htaccess                     rotas: site, /api, HTTPS, segurança
│   ├── laravel.php                   porta de entrada da API
│   ├── uploads/                      imagens dos banners (ficam no servidor, fora do Git)
│   └── _app/                         Laravel completo, com vendor (bloqueado para o navegador)
└── private/                      ← FORA do public_html (você cria uma vez)
    ├── .env                          senhas e chaves
    └── storage/                      logs e cache (criada sozinha; sobrevive a cada deploy)
```

## Instalação (uma vez)

### 1. GitHub
Depois do primeiro merge na `main`, abra a aba **Actions** e confira se **"Testes e deploy"** terminou verde e se a branch `deploy` apareceu.
Se der erro de permissão ao publicar: **Settings → Actions → General → Workflow permissions → Read and write permissions** e **Re-run jobs**.

### 2. PHP e banco (hPanel)
1. **Avançado → Configuração do PHP:** PHP **8.3** (obrigatório: o Laravel 13 exige 8.3 ou superior), com as extensões `gd`, `mbstring`, `pdo_mysql`, `fileinfo` e `intl`.
2. **Bancos de dados → MySQL:** crie o banco e o usuário e anote os dados.

### 3. Git na Hostinger
1. **Faça um backup do `public_html` atual** (versão do Lovable) e depois esvazie a pasta. A Hostinger só implanta em diretório vazio.
2. **Avançado → Git:** repositório `https://github.com/edumancha/priscilarogeriovereadora.git`, branch **`deploy`**, diretório vazio (o próprio `public_html`).
3. **Criar → Deploy.** Ative a implantação automática e cadastre a URL do webhook em GitHub → Settings → Webhooks (`application/json`, só o evento *push*).

### 4. O `.env` (fora do public_html)
1. Em `domains/SEUDOMINIO/`, crie a pasta **`private`** e, dentro dela, o arquivo **`.env`**, a partir de [`deploy/hostinger/env.production.example`](../deploy/hostinger/env.production.example).
2. **APP_KEY:** por SSH, rode `cd domains/SEUDOMINIO/public_html/_app && php artisan key:generate --show` e cole o resultado no `.env`.

### 5. Tabelas, administradora e primeiro banner
```bash
cd domains/SEUDOMINIO/public_html/_app
php artisan migrate --force
php artisan db:seed --force      # administradora (ADMIN_* do .env) + banner inicial
php artisan config:cache
```
O `db:seed` é seguro em produção: não duplica nada e não troca a senha de quem já existe.

**Sem SSH:** crie um Cron Job único, para daqui a 2 minutos, com
`cd /home/USUARIO/domains/SEUDOMINIO/public_html/_app && php artisan migrate --force && php artisan db:seed --force`
e apague-o depois que rodar.

### 6. Dados do Lovable
Siga a seção "Migrando os dados do Lovable Cloud" do `README.md` (`php artisan lovable:importar`). Envie os CSVs para uma pasta **fora** do `public_html`, como `private/importacao`.

### 7. Conferir
- `https://SEUDOMINIO/` (site) e `/admin` (painel).
- `https://SEUDOMINIO/api/projects` deve responder com JSON.
- `https://SEUDOMINIO/_app/` deve dar **403**.
- O arquivo `_app/VERSION` registra qual commit foi publicado.

## Atualizações do dia a dia
1. Teste na `develop` e faça o merge na `main`.
2. Em uns 3 minutos, o GitHub atualiza a `deploy` e a Hostinger publica sozinha.
3. **Se a atualização trouxe migration nova** (avisada no commit ou no PR), rode `php artisan migrate --force` (por SSH ou cron único). Sem isso, as telas novas podem dar erro 500.
4. Se mudar o `.env`, rode `php artisan config:cache` de novo.

## Observações
- **Imagens dos banners:** ficam em `public_html/uploads` e nunca vão para o Git. Um deploy não apaga essa pasta. Confira se um banner de teste continua lá depois do primeiro redeploy.
- **Build local para conferir o pacote:** `cd backend && composer install --no-dev -o`, depois na raiz `npm run build` e `bash deploy/build.sh`. Isso gera a pasta `build/`, que o Git ignora.
