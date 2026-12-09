import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ChevronLeft, ChevronRight, FolderKanban, MessageSquare, MessagesSquare, RotateCcw, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { useAdminAuth } from "../AuthContext";
import { useRefreshAdmin } from "../hooks";
import type { AdminComment } from "../types";
import { ConfirmAction, EmptyState, ErrorBlock, FilterTabs, LoadingBlock, PageHeader, Pill, fmtAgo, fmtDate, selectClass } from "../ui";

type Status = "pendente" | "aprovado" | "rejeitado" | "todos";

interface CommentsResponse {
  data: AdminComment[];
  meta: { current_page: number; last_page: number; total: number };
  counts: Partial<Record<"pendente" | "aprovado" | "rejeitado", number>>;
}

const statusPill: Record<AdminComment["status"], { label: string; className: string }> = {
  pendente: { label: "Aguardando", className: "bg-amber-100 text-amber-800" },
  aprovado: { label: "Aprovado", className: "bg-emerald-100 text-emerald-700" },
  rejeitado: { label: "Rejeitado", className: "bg-red-100 text-red-700" },
};

export default function CommentsPage() {
  const { user } = useAdminAuth();
  const refreshAll = useRefreshAdmin();
  const [params, setParams] = useSearchParams();
  const itemId = params.get("item_id") ?? undefined;

  const [status, setStatus] = useState<Status>("pendente");
  const [itemType, setItemType] = useState<"" | "project" | "suggestion">("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
    setSelected([]);
  }, [status, itemType, debounced, itemId]);

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ["admin", "comments", status, itemType, debounced, page, itemId],
    queryFn: () =>
      api<CommentsResponse>("/admin/comments", {
        query: { status, item_type: itemType, search: debounced, page, item_id: itemId },
      }),
    placeholderData: keepPreviousData,
  });

  const comments = data?.data ?? [];
  const counts = data?.counts ?? {};

  const moderate = async (ids: string[], newStatus: AdminComment["status"]) => {
    try {
      const res = await api<{ message: string }>("/admin/comments/moderate", {
        method: "POST",
        body: { ids, status: newStatus },
      });
      toast.success(res.message);
      setSelected([]);
      refetch();
      refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao moderar");
    }
  };

  const remove = async (id: string) => {
    try {
      const res = await api<{ message: string }>(`/admin/comments/${id}`, { method: "DELETE" });
      toast.success(res.message);
      refetch();
      refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir");
    }
  };

  const allSelected = comments.length > 0 && selected.length === comments.length;
  const total = (counts.pendente ?? 0) + (counts.aprovado ?? 0) + (counts.rejeitado ?? 0);

  return (
    <>
      <PageHeader
        title="Comentários"
        description="Nenhum comentário aparece no site antes de ser aprovado aqui. Vale para projetos e sugestões."
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs<Status>
          value={status}
          onChange={setStatus}
          options={[
            { value: "pendente", label: "Aguardando", count: counts.pendente ?? 0 },
            { value: "aprovado", label: "Aprovados", count: counts.aprovado ?? 0 },
            { value: "rejeitado", label: "Rejeitados", count: counts.rejeitado ?? 0 },
            { value: "todos", label: "Todos", count: total },
          ]}
        />
        <div className="flex gap-2">
          <select className={selectClass} value={itemType} onChange={(e) => setItemType(e.target.value as typeof itemType)} aria-label="Tipo">
            <option value="">Projetos e sugestões</option>
            <option value="project">Só projetos</option>
            <option value="suggestion">Só sugestões</option>
          </select>
          <div className="relative flex-1 lg:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar..." className="pl-9" />
          </div>
        </div>
      </div>

      {itemId && (
        <div className="mb-4 flex items-center justify-between rounded-lg bg-accent px-4 py-2 text-sm text-accent-foreground">
          <span>Mostrando comentários de um item específico.</span>
          <button type="button" className="font-medium underline" onClick={() => setParams({})}>Ver todos</button>
        </div>
      )}

      {comments.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-4 py-2">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={allSelected}
              onCheckedChange={(v) => setSelected(v ? comments.map((c) => c.id) : [])}
              aria-label="Selecionar todos"
            />
            {selected.length ? `${selected.length} selecionado(s)` : "Selecionar todos"}
          </label>
          {selected.length > 0 && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => moderate(selected, "aprovado")} className="bg-emerald-600 hover:bg-emerald-700">
                <Check className="h-4 w-4" /> Aprovar
              </Button>
              <Button size="sm" variant="outline" onClick={() => moderate(selected, "rejeitado")}>
                <X className="h-4 w-4" /> Rejeitar
              </Button>
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock error={error} />
      ) : comments.length === 0 ? (
        <EmptyState icon={<MessageSquare className="h-5 w-5" />} title={status === "pendente" ? "Nenhum comentário aguardando" : "Nenhum comentário encontrado"}>
          {status === "pendente" && "Tudo em dia por aqui."}
        </EmptyState>
      ) : (
        <div className={`space-y-3 ${isFetching ? "opacity-70" : ""}`}>
          {comments.map((c) => (
            <article key={c.id} className="flex gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
              <Checkbox
                className="mt-1"
                checked={selected.includes(c.id)}
                onCheckedChange={(v) => setSelected((s) => (v ? [...s, c.id] : s.filter((x) => x !== c.id)))}
                aria-label="Selecionar comentário"
              />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Pill className={statusPill[c.status].className}>{statusPill[c.status].label}</Pill>
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    {c.item_type === "project" ? <FolderKanban className="h-3.5 w-3.5" /> : <MessagesSquare className="h-3.5 w-3.5" />}
                    {c.item_type === "project" ? "Projeto" : "Sugestão"}: {c.item_title}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-foreground">{c.content}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {c.is_anonymous || !c.author_name ? "Cidadão anônimo" : c.author_name} · {fmtAgo(c.created_at)}
                  {c.moderated_by && ` · ${c.status === "aprovado" ? "aprovado" : "moderado"} por ${c.moderated_by} em ${fmtDate(c.moderated_at)}`}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-start">
                {c.status !== "aprovado" && (
                  <Button size="sm" onClick={() => moderate([c.id], "aprovado")} className="bg-emerald-600 hover:bg-emerald-700" aria-label="Aprovar">
                    <Check className="h-4 w-4" /> <span className="hidden md:inline">Aprovar</span>
                  </Button>
                )}
                {c.status !== "rejeitado" && (
                  <Button size="sm" variant="outline" onClick={() => moderate([c.id], "rejeitado")} aria-label={c.status === "aprovado" ? "Ocultar" : "Rejeitar"}>
                    <X className="h-4 w-4" /> <span className="hidden md:inline">{c.status === "aprovado" ? "Ocultar" : "Rejeitar"}</span>
                  </Button>
                )}
                {c.status === "rejeitado" && (
                  <Button size="sm" variant="outline" onClick={() => moderate([c.id], "pendente")} aria-label="Voltar para pendentes">
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                )}
                {user?.is_admin && (
                  <ConfirmAction
                    title="Excluir comentário?"
                    description="O comentário será apagado definitivamente."
                    onConfirm={() => remove(c.id)}
                    trigger={
                      <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" aria-label="Excluir">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    }
                  />
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {data && data.meta.last_page > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft className="h-4 w-4" /> Anterior
          </Button>
          <span className="text-muted-foreground">Página {data.meta.current_page} de {data.meta.last_page}</span>
          <Button size="sm" variant="outline" disabled={page >= data.meta.last_page} onClick={() => setPage((p) => p + 1)}>
            Próxima <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </>
  );
}
