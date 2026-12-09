# Roadmap

## Feito (Lovable)
- [x] Site público: projetos, fórum de sugestões, denúncias, privacidade (LGPD)
- [x] Votos e comentários em projetos e sugestões

## Feito — migração para Laravel + painel (branch develop)
- [x] API Laravel 11 + Sanctum + MySQL em `backend/`, substituindo o Lovable Cloud
- [x] Painel do Mandato com menu lateral: visão geral, projetos, comentários, sugestões, denúncias, equipe e conta
- [x] Moderação prévia de comentários (projetos e sugestões) e de sugestões novas
- [x] Denúncias com protocolo, prioridade e anotações internas, restritas por permissão
- [x] Perfis admin/equipe; a senha de exclusão saiu do código e as exclusões ficaram só com a administradora
- [x] Comando `lovable:importar` para trazer os dados exportados do Lovable
- [x] `.htaccess` + `api.php` para a Hostinger

## Próximos passos
- [ ] Exportar os CSVs do Lovable e importar em produção
- [ ] Criar o banco MySQL na Hostinger e fazer o deploy da API
- [ ] Imagem de capa nos projetos (opcional)
- [ ] Aviso por email de nova denúncia (opcional)
