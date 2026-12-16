// Rótulos compartilhados entre o site e o painel (iguais aos do backend: app/Support/Options.php)

export const categoryOptions = [
  { value: "infraestrutura", label: "Infraestrutura" },
  { value: "saude", label: "Saúde" },
  { value: "educacao", label: "Educação" },
  { value: "seguranca", label: "Segurança" },
  { value: "social", label: "Social" },
  { value: "meio_ambiente", label: "Meio Ambiente" },
  { value: "cultura", label: "Cultura" },
  { value: "transporte", label: "Transporte" },
] as const;

export const categoryLabel = (value?: string | null) =>
  categoryOptions.find((c) => c.value === value)?.label ?? value ?? "—";

export const projectStatusOptions = [
  { value: "rascunho", label: "Rascunho", className: "bg-muted text-muted-foreground" },
  { value: "andamento", label: "Em andamento", className: "bg-amber-100 text-amber-700" },
  { value: "concluido", label: "Concluído", className: "bg-emerald-100 text-emerald-700" },
] as const;

export type ProjectStatus = (typeof projectStatusOptions)[number]["value"];

export const projectStatusLabel = (value?: string | null) =>
  projectStatusOptions.find((s) => s.value === value) ?? projectStatusOptions[0];

export const reportCategoryOptions = [
  { value: "corrupcao", label: "Corrupção / Desvio de recursos" },
  { value: "infraestrutura", label: "Problema de infraestrutura" },
  { value: "servico_publico", label: "Mau atendimento em serviço público" },
  { value: "saude", label: "Saúde pública" },
  { value: "educacao", label: "Educação" },
  { value: "seguranca", label: "Segurança" },
  { value: "meio_ambiente", label: "Meio ambiente" },
  { value: "outro", label: "Outro" },
] as const;

export const reportCategoryLabel = (value?: string | null) =>
  reportCategoryOptions.find((c) => c.value === value)?.label ?? value ?? "—";

export const reportStatusOptions = [
  { value: "pending", label: "Pendente", className: "bg-amber-100 text-amber-800" },
  { value: "in_review", label: "Em análise", className: "bg-blue-100 text-blue-700" },
  { value: "resolved", label: "Resolvida", className: "bg-emerald-100 text-emerald-700" },
  { value: "archived", label: "Arquivada", className: "bg-muted text-muted-foreground" },
] as const;

export type ReportStatus = (typeof reportStatusOptions)[number]["value"];

export const reportPriorityOptions = [
  { value: "low", label: "Baixa", className: "bg-muted text-muted-foreground" },
  { value: "medium", label: "Média", className: "bg-blue-100 text-blue-700" },
  { value: "high", label: "Alta", className: "bg-orange-100 text-orange-700" },
  { value: "urgent", label: "Urgente", className: "bg-red-100 text-red-700" },
] as const;

export type ReportPriority = (typeof reportPriorityOptions)[number]["value"];

export const moderationOptions = [
  { value: "pendente", label: "Aguardando aprovação", className: "bg-amber-100 text-amber-800" },
  { value: "aprovada", label: "Publicada", className: "bg-emerald-100 text-emerald-700" },
  { value: "rejeitada", label: "Rejeitada", className: "bg-red-100 text-red-700" },
] as const;

export type Moderation = (typeof moderationOptions)[number]["value"];
