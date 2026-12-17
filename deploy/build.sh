#!/usr/bin/env bash
# ======================================================================
# Monta build/ = exatamente o que vai para o public_html da Hostinger.
# Pré-requisitos (o GitHub Actions faz isso):
#   site (raiz):  npm ci && npm run build          → dist/
#   backend:      composer install --no-dev -o     → backend/vendor
# ======================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/build"

[ -f "$ROOT/dist/index.html" ] || { echo "Falta dist/ (rode npm run build)"; exit 1; }
[ -f "$ROOT/backend/vendor/autoload.php" ] || { echo "Falta backend/vendor (rode composer install --no-dev)"; exit 1; }

rm -rf "$OUT"
mkdir -p "$OUT/_app" "$OUT/uploads"

# 1) Site React compilado
cp -R "$ROOT/dist/." "$OUT/"

# 2) Laravel completo (com vendor), sem testes, segredos nem arquivos locais
(cd "$ROOT/backend" && tar cf - \
    --exclude=./tests --exclude=./.env --exclude='./.env.*' --exclude=./phpunit.xml \
    --exclude=./.phpunit.cache --exclude=./.phpunit.result.cache --exclude=./node_modules \
    --exclude='./storage/logs/*' --exclude='./storage/framework/cache/data/*' \
    --exclude='./storage/framework/sessions/*' --exclude='./storage/framework/views/*' \
    --exclude='./storage/app/public/*' --exclude='./public/uploads' --exclude='./public/storage' \
    --exclude='./database/*.sqlite' --exclude='./bootstrap/cache/*.php' --exclude='*.pem' \
    .) | (cd "$OUT/_app" && tar xf -)

# O .gitignore do Laravel ignora /vendor — no pacote de deploy ele não pode existir.
rm -f "$OUT/_app/.gitignore" "$OUT/_app/.gitattributes" "$OUT/_app/.editorconfig"
find "$OUT/_app/storage" -name .gitignore -delete 2>/dev/null || true
# Pastas .git dentro do vendor virariam repositórios aninhados
find "$OUT/_app/vendor" -name .git -prune -exec rm -rf {} + 2>/dev/null || true

# 3) Arquivos do servidor
cp "$ROOT/deploy/hostinger/public_html/.htaccess" "$OUT/.htaccess"
cp "$ROOT/deploy/hostinger/public_html/laravel.php" "$OUT/laravel.php"
cp "$ROOT/deploy/hostinger/_app.htaccess" "$OUT/_app/.htaccess"

# 4) Uploads (banners): a pasta fica no servidor e é ignorada pelo Git (um deploy nunca apaga as imagens)
cp "$ROOT/deploy/hostinger/uploads.htaccess" "$OUT/uploads/.htaccess"
cp "$ROOT/deploy/hostinger/site.gitignore" "$OUT/.gitignore"

# 5) Versão publicada
echo "${GITHUB_SHA:-$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || echo local)} $(date -u +%Y-%m-%dT%H:%MZ)" > "$OUT/_app/VERSION"

echo "build/ pronto: $(du -sh "$OUT" | cut -f1)"
