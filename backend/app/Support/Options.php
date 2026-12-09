<?php

namespace App\Support;

/**
 * Valores aceitos nos campos de "enum". Mantidos em um só lugar para
 * validação, filtros do painel e importação do Lovable.
 */
final class Options
{
    /** Categorias de projetos e sugestões (as mesmas do Fórum) */
    public const CATEGORIES = [
        'infraestrutura' => 'Infraestrutura',
        'saude' => 'Saúde',
        'educacao' => 'Educação',
        'seguranca' => 'Segurança',
        'social' => 'Social',
        'meio_ambiente' => 'Meio Ambiente',
        'cultura' => 'Cultura',
        'transporte' => 'Transporte',
    ];

    public const PROJECT_STATUS = ['rascunho', 'andamento', 'concluido'];

    public const SUGGESTION_STATUS = [
        'recebida', 'em_analise', 'encaminhada', 'em_andamento', 'concluida', 'nao_viavel',
    ];

    public const MODERATION = ['pendente', 'aprovada', 'rejeitada'];

    public const COMMENT_STATUS = ['pendente', 'aprovado', 'rejeitado'];

    public const ITEM_TYPES = ['project', 'suggestion'];

    public const REPORT_CATEGORIES = [
        'corrupcao' => 'Corrupção / Desvio de recursos',
        'infraestrutura' => 'Problema de infraestrutura',
        'servico_publico' => 'Mau atendimento em serviço público',
        'saude' => 'Saúde pública',
        'educacao' => 'Educação',
        'seguranca' => 'Segurança',
        'meio_ambiente' => 'Meio ambiente',
        'outro' => 'Outro',
    ];

    public const REPORT_STATUS = ['pending', 'in_review', 'resolved', 'archived'];

    public const REPORT_PRIORITY = ['low', 'medium', 'high', 'urgent'];

    public const ROLES = ['admin', 'equipe'];

    public static function categoryKeys(): array
    {
        return array_keys(self::CATEGORIES);
    }

    public static function reportCategoryKeys(): array
    {
        return array_keys(self::REPORT_CATEGORIES);
    }
}
