import { Link } from "react-router-dom";
import { ArrowRight, FileWarning, FolderKanban, MessageSquare, MessagesSquare, ThumbsDown, ThumbsUp } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "../AuthContext";
import { useDashboard } from "../hooks";
import { ErrorBlock, LoadingBlock, PageHeader, fmtAgo } from "../ui";

function StatCard({
  to,
  icon,
  label,
  value,
  hint,
  highlight,
}: {
  to: string;
  icon: ReactNode;
  label: string;
  value: number;
  hint: string;
  highlight?: "warning" | "danger";
}) {
  return (
    <Link
      to={to}
      className={cn(
        "group rounded-xl border bg-card p-5 shadow-sm transition-all hover:shadow-md",
        highlight === "danger" ? "border-destructive/40" : highlight === "warning" ? "border-secondary" : "border-border",
      )}
    >
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-sm font-medium">{label}</span>
        {icon}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-foreground">{value}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary">
        {hint} <ArrowRight className="h-3 w-3" />
      </p>
    </Link>
  );
}

export default function DashboardPage() {
  const { user } = useAdminAuth();
  const { data, isLoading, error } = useDashboard();

  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <>
      <PageHeader title={`Olá, ${firstName}!`} description="Resumo do que está acontecendo no Mandato Participativo." />

      {isLoading ? (
        <LoadingBlock />
      ) : error || !data ? (
        <ErrorBlock error={error} />
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              to="/admin/comentarios"
              icon={<MessageSquare className="h-5 w-5" />}
              label="Comentários para aprovar"
              value={data.comments.pending}
              hint="Moderar comentários"
              highlight={data.comments.pending ? "warning" : undefined}
            />
            <StatCard
              to="/admin/sugestoes"
              icon={<MessagesSquare className="h-5 w-5" />}
              label="Sugestões para aprovar"
              value={data.suggestions.pending}
              hint={`${data.suggestions.open} publicadas em aberto`}
              highlight={data.suggestions.pending ? "warning" : undefined}
            />
            {data.reports && (
              <StatCard
                to="/admin/denuncias"
                icon={<FileWarning className="h-5 w-5" />}
                label="Denúncias pendentes"
                value={data.reports.pending}
                hint={data.reports.urgent ? `${data.reports.urgent} com prioridade alta/urgente` : `${data.reports.in_review} em análise`}
                highlight={data.reports.urgent ? "danger" : data.reports.pending ? "warning" : undefined}
              />
            )}
            <StatCard
              to="/admin/projetos"
              icon={<FolderKanban className="h-5 w-5" />}
              label="Projetos publicados"
              value={data.projects.published}
              hint={`${data.projects.drafts} rascunho(s) · ${data.projects.votes} votos`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-foreground">Projetos mais votados</h2>
                <Link to="/admin/projetos" className="text-sm text-primary hover:underline">Ver todos</Link>
              </div>
              {data.top_projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum projeto publicado ainda.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.top_projects.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 py-3 text-sm">
                      <span className="flex-1 truncate font-medium text-foreground">{p.title}</span>
                      <span className="flex items-center gap-1 text-emerald-600"><ThumbsUp className="h-3.5 w-3.5" />{p.votes_up}</span>
                      <span className="flex items-center gap-1 text-red-600"><ThumbsDown className="h-3.5 w-3.5" />{p.votes_down}</span>
                      <span className="flex items-center gap-1 text-muted-foreground"><MessageSquare className="h-3.5 w-3.5" />{p.comments_count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-foreground">Últimos comentários aguardando</h2>
                <Link to="/admin/comentarios" className="text-sm text-primary hover:underline">Moderar</Link>
              </div>
              {data.latest_pending_comments.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nada pendente. Tudo em dia! 🎉</p>
              ) : (
                <ul className="divide-y divide-border">
                  {data.latest_pending_comments.map((c) => (
                    <li key={c.id} className="py-3 text-sm">
                      <p className="line-clamp-2 text-foreground">{c.content}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {c.is_anonymous || !c.author_name ? "Anônimo" : c.author_name} ·{" "}
                        {c.item_type === "project" ? "Projeto" : "Sugestão"} · {fmtAgo(c.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  );
}
