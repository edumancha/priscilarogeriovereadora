import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileWarning, Loader2, Lock, MapPin, Phone, Save, Search, Trash2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import {
  reportCategoryLabel,
  reportCategoryOptions,
  reportPriorityOptions,
  reportStatusOptions,
  type ReportPriority,
  type ReportStatus,
} from "@/lib/options";
import { useAdminAuth } from "../AuthContext";
import { useRefreshAdmin } from "../hooks";
import type { AdminReport } from "../types";
import { ConfirmAction, EmptyState, ErrorBlock, FilterTabs, LoadingBlock, PageHeader, Pill, fmtAgo, fmtDate, selectClass } from "../ui";

type Tab = "abertas" | ReportStatus | "todas";

const statusInfo = (v: string) => reportStatusOptions.find((o) => o.value === v) ?? reportStatusOptions[0];
const priorityInfo = (v: string) => reportPriorityOptions.find((o) => o.value === v) ?? reportPriorityOptions[1];

function ReportDetail({
  report,
  onClose,
  onChanged,
  canDelete,
}: {
  report: AdminReport | null;
  onClose: () => void;
  onChanged: () => void;
  canDelete: boolean;
}) {
  const [status, setStatus] = useState<ReportStatus>("pending");
  const [priority, setPriority] = useState<ReportPriority>("medium");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!report) return;
    setStatus(report.status);
    setPriority(report.priority);
    setNotes(report.internal_notes ?? "");
  }, [report]);

  if (!report) return null;

  const dirty = status !== report.status || priority !== report.priority || notes.trim() !== (report.internal_notes ?? "");

  const save = async () => {
    setSaving(true);
    try {
      const res = await api<{ message: string }>(`/admin/reports/${report.id}`, {
        method: "PUT",
        body: { status, priority, internal_notes: notes.trim() || null },
      });
      toast.success(res.message);
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      const res = await api<{ message: string }>(`/admin/reports/${report.id}`, { method: "DELETE" });
      toast.success(res.message);
      onChanged();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir");
    }
  };

  return (
    <Sheet open={!!report} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader className="text-left">
          <p className="font-mono text-xs text-muted-foreground">{report.protocol}</p>
          <SheetTitle className="pr-6">{report.title}</SheetTitle>
          <SheetDescription>
            {reportCategoryLabel(report.category)} · recebida em {fmtDate(report.created_at)}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          <section>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Relato</h4>
            <p className="whitespace-pre-wrap rounded-lg bg-muted p-4 text-sm text-foreground">{report.description}</p>
            {(report.location || report.neighborhood) && (
              <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                {[report.location, report.neighborhood].filter(Boolean).join(" — ")}
              </p>
            )}
          </section>

          <section className="rounded-lg border border-border p-4">
            <h4 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Lock className="h-3.5 w-3.5" /> Denunciante (sigiloso)
            </h4>
            <p className="flex items-center gap-2 text-sm"><User className="h-4 w-4 text-muted-foreground" />{report.reporter_name}</p>
            <p className="mt-1 flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground" />{report.reporter_contact}</p>
          </section>

          <section className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Situação</label>
                <select className={`${selectClass} w-full`} value={status} onChange={(e) => setStatus(e.target.value as ReportStatus)}>
                  {reportStatusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Prioridade</label>
                <select className={`${selectClass} w-full`} value={priority} onChange={(e) => setPriority(e.target.value as ReportPriority)}>
                  {reportPriorityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Anotações internas (só a equipe vê)</label>
              <Textarea rows={5} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Providências tomadas, contatos feitos, encaminhamentos..." />
            </div>
          </section>

          <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
            {canDelete ? (
              <ConfirmAction
                title="Excluir denúncia?"
                description={`A denúncia ${report.protocol} será apagada definitivamente. Prefira “Arquivada” se quiser manter o histórico.`}
                onConfirm={remove}
                trigger={
                  <Button variant="ghost" className="text-destructive hover:bg-destructive/10">
                    <Trash2 className="h-4 w-4" /> Excluir
                  </Button>
                }
              />
            ) : <span />}
            <Button onClick={save} disabled={!dirty || saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export default function ReportsPage() {
  const { user } = useAdminAuth();
  const refreshAll = useRefreshAdmin();
  const [tab, setTab] = useState<Tab>("abertas");
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "reports", tab, priority, category, debounced],
    queryFn: () =>
      api<{ data: AdminReport[]; counts: Partial<Record<ReportStatus, number>> }>("/admin/reports", {
        query: { status: tab, priority, category, search: debounced },
      }),
    placeholderData: keepPreviousData,
    enabled: !!user?.can_view_reports,
  });

  if (!user?.can_view_reports) {
    return (
      <EmptyState icon={<Lock className="h-5 w-5" />} title="Acesso restrito">
        Seu usuário não tem permissão para ver denúncias. Fale com a administradora do painel.
      </EmptyState>
    );
  }

  const counts = data?.counts ?? {};
  const reports = data?.data ?? [];
  const open = reports.find((r) => r.id === openId) ?? null;

  const onChanged = () => {
    refetch();
    refreshAll();
  };

  return (
    <>
      <PageHeader
        title="Portal de Denúncias"
        description="Conteúdo sigiloso: as denúncias nunca aparecem no site e só são vistas por quem tem permissão."
      />

      <div className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <FilterTabs<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: "abertas", label: "Em aberto", count: (counts.pending ?? 0) + (counts.in_review ?? 0) },
            { value: "pending", label: "Pendentes", count: counts.pending ?? 0 },
            { value: "in_review", label: "Em análise", count: counts.in_review ?? 0 },
            { value: "resolved", label: "Resolvidas", count: counts.resolved ?? 0 },
            { value: "archived", label: "Arquivadas", count: counts.archived ?? 0 },
            { value: "todas", label: "Todas" },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <select className={selectClass} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Prioridade">
            <option value="">Qualquer prioridade</option>
            {reportPriorityOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select className={selectClass} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoria">
            <option value="">Todas as categorias</option>
            {reportCategoryOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="relative min-w-56 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Protocolo, título, nome..." className="pl-9" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock error={error} />
      ) : reports.length === 0 ? (
        <EmptyState icon={<FileWarning className="h-5 w-5" />} title="Nenhuma denúncia encontrada" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <ul className="divide-y divide-border">
            {reports.map((r) => {
              const st = statusInfo(r.status);
              const pr = priorityInfo(r.priority);
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(r.id)}
                    className="flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors hover:bg-muted/60 md:flex-row md:items-center md:gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{r.protocol}</span>
                        <Pill className={st.className}>{st.label}</Pill>
                        <Pill className={pr.className}>{pr.label}</Pill>
                        <span className="text-xs text-muted-foreground">{reportCategoryLabel(r.category)}</span>
                      </div>
                      <p className="truncate font-medium text-foreground">{r.title}</p>
                      <p className="truncate text-sm text-muted-foreground">{r.description}</p>
                    </div>
                    <div className="shrink-0 text-xs text-muted-foreground md:text-right">
                      <p>{fmtAgo(r.created_at)}</p>
                      {r.neighborhood && <p>{r.neighborhood}</p>}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ReportDetail report={open} onClose={() => setOpenId(null)} onChanged={onChanged} canDelete={!!user?.is_admin} />
    </>
  );
}
