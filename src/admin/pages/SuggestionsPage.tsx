import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Loader2, MapPin, MessageSquare, MessagesSquare, RotateCcw, Save, Search, ThumbsDown, ThumbsUp, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { categoryLabel, categoryOptions, moderationOptions, type Moderation } from "@/lib/options";
import { getSuggestionStatus, suggestionStatusOptions } from "@/lib/suggestionStatus";
import { useAdminAuth } from "../AuthContext";
import { useRefreshAdmin } from "../hooks";
import type { AdminSuggestion } from "../types";
import { ConfirmAction, EmptyState, ErrorBlock, FilterTabs, LoadingBlock, PageHeader, Pill, fmtAgo, selectClass } from "../ui";

type Tab = Moderation | "todas";

function SuggestionItem({ s, onChanged, canDelete }: { s: AdminSuggestion; onChanged: () => void; canDelete: boolean }) {
  const [status, setStatus] = useState(s.status);
  const [response, setResponse] = useState(s.admin_response ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStatus(s.status);
    setResponse(s.admin_response ?? "");
  }, [s.status, s.admin_response]);

  const update = async (body: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await api<{ message: string }>(`/admin/suggestions/${s.id}`, { method: "PUT", body });
      toast.success(res.message);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      const res = await api<{ message: string }>(`/admin/suggestions/${s.id}`, { method: "DELETE" });
      toast.success(res.message);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir");
    }
  };

  const mod = moderationOptions.find((m) => m.value === s.moderation)!;
  const dirty = status !== s.status || response.trim() !== (s.admin_response ?? "");

  return (
    <article className={`rounded-xl border bg-card p-5 shadow-sm ${s.moderation === "pendente" ? "border-secondary" : "border-border"}`}>
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Pill className={mod.className}>{mod.label}</Pill>
            <Pill className="bg-primary/10 text-primary">{categoryLabel(s.category)}</Pill>
            {s.neighborhood && (
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{s.neighborhood}</span>
            )}
            <span>{fmtAgo(s.created_at)}</span>
          </div>
          <h3 className="font-semibold text-foreground">{s.title}</h3>
          <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{s.description}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span>Por: {s.is_anonymous || !s.author_name ? "Anônimo" : s.author_name}</span>
            <span className="flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" />{s.votes_up}</span>
            <span className="flex items-center gap-1"><ThumbsDown className="h-3.5 w-3.5" />{s.votes_down}</span>
            <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" />{s.comments_count}</span>
            {s.pending_comments > 0 && (
              <Link to={`/admin/comentarios?item_id=${s.id}`} className="font-medium text-amber-700 hover:underline">
                {s.pending_comments} comentário(s) aguardando
              </Link>
            )}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {s.moderation !== "aprovada" && (
            <Button size="sm" disabled={saving} onClick={() => update({ moderation: "aprovada" })} className="bg-emerald-600 hover:bg-emerald-700">
              <Check className="h-4 w-4" /> Publicar
            </Button>
          )}
          {s.moderation === "pendente" && (
            <Button size="sm" variant="outline" disabled={saving} onClick={() => update({ moderation: "rejeitada" })}>
              <X className="h-4 w-4" /> Rejeitar
            </Button>
          )}
          {s.moderation === "aprovada" && (
            <Button size="sm" variant="outline" disabled={saving} onClick={() => update({ moderation: "pendente" })}>
              <RotateCcw className="h-4 w-4" /> Tirar do ar
            </Button>
          )}
          {canDelete && (
            <ConfirmAction
              title="Excluir sugestão?"
              description="A sugestão será apagada definitivamente, junto com votos e comentários."
              onConfirm={remove}
              trigger={
                <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" aria-label="Excluir">
                  <Trash2 className="h-4 w-4" />
                </Button>
              }
            />
          )}
        </div>
      </div>

      {s.moderation === "aprovada" && (
        <div className="mt-4 grid gap-3 border-t border-border pt-4 md:grid-cols-[200px_1fr_auto]">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Andamento (público)</label>
            <select className={`${selectClass} w-full`} value={status} onChange={(e) => setStatus(e.target.value)}>
              {suggestionStatusOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Resposta do mandato (aparece no site)</label>
            <Textarea rows={2} maxLength={2000} value={response} onChange={(e) => setResponse(e.target.value)} placeholder="Ex.: Encaminhamos à Secretaria de Obras..." />
          </div>
          <div className="flex items-end">
            <Button size="sm" disabled={!dirty || saving} onClick={() => update({ status, admin_response: response })}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar
            </Button>
          </div>
          {!dirty && s.status && (
            <p className="text-xs text-muted-foreground md:col-span-3">
              Situação atual no site: <strong>{getSuggestionStatus(s.status).label}</strong>
            </p>
          )}
        </div>
      )}
    </article>
  );
}

export default function SuggestionsPage() {
  const { user } = useAdminAuth();
  const refreshAll = useRefreshAdmin();
  const [tab, setTab] = useState<Tab>("pendente");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "suggestions", tab, category, debounced],
    queryFn: () =>
      api<{ data: AdminSuggestion[]; counts: Partial<Record<Moderation, number>> }>("/admin/suggestions", {
        query: { moderation: tab, category, search: debounced },
      }),
    placeholderData: keepPreviousData,
  });

  const counts = data?.counts ?? {};
  const items = data?.data ?? [];
  const total = (counts.pendente ?? 0) + (counts.aprovada ?? 0) + (counts.rejeitada ?? 0);

  const onChanged = () => {
    refetch();
    refreshAll();
  };

  return (
    <>
      <PageHeader
        title="Fórum de Sugestões"
        description="Sugestões enviadas pela população no Mandato Participativo. Só aparecem no site depois de publicadas."
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "pendente", label: "Aguardando", count: counts.pendente ?? 0 },
            { value: "aprovada", label: "Publicadas", count: counts.aprovada ?? 0 },
            { value: "rejeitada", label: "Rejeitadas", count: counts.rejeitada ?? 0 },
            { value: "todas", label: "Todas", count: total },
          ]}
        />
        <div className="flex gap-2">
          <select className={selectClass} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoria">
            <option value="">Todas as categorias</option>
            {categoryOptions.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <div className="relative flex-1 lg:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Título, nome, bairro..." className="pl-9" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock error={error} />
      ) : items.length === 0 ? (
        <EmptyState icon={<MessagesSquare className="h-5 w-5" />} title={tab === "pendente" ? "Nenhuma sugestão aguardando" : "Nenhuma sugestão encontrada"} />
      ) : (
        <div className="space-y-4">
          {items.map((s) => (
            <SuggestionItem key={s.id} s={s} onChanged={onChanged} canDelete={!!user?.is_admin} />
          ))}
        </div>
      )}
    </>
  );
}
