import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  FolderKanban,
  Loader2,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { categoryLabel, categoryOptions, projectStatusLabel, projectStatusOptions, type ProjectStatus } from "@/lib/options";
import { useAdminAuth } from "../AuthContext";
import { useRefreshAdmin } from "../hooks";
import type { AdminProject } from "../types";
import { ConfirmAction, EmptyState, ErrorBlock, FilterTabs, LoadingBlock, PageHeader, Pill, fmtDate, selectClass } from "../ui";

type FormState = {
  title: string;
  description: string;
  category: string;
  area: string;
  official_url: string;
  status: ProjectStatus;
  is_published: boolean;
  allow_votes: boolean;
  allow_comments: boolean;
};

const emptyForm: FormState = {
  title: "",
  description: "",
  category: "infraestrutura",
  area: "",
  official_url: "",
  status: "andamento",
  is_published: true,
  allow_votes: true,
  allow_comments: true,
};

function ProjectDialog({
  project,
  open,
  onOpenChange,
  onSaved,
}: {
  project: AdminProject | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    if (!open) return;
    setForm(
      project
        ? {
            title: project.title,
            description: project.description,
            category: project.category,
            area: project.area ?? "",
            official_url: project.official_url ?? "",
            status: project.status,
            is_published: project.is_published,
            allow_votes: project.allow_votes,
            allow_comments: project.allow_comments,
          }
        : emptyForm,
    );
  }, [open, project]);

  const save = useMutation({
    mutationFn: () =>
      api<{ message: string }>(project ? `/admin/projects/${project.id}` : "/admin/projects", {
        method: project ? "PUT" : "POST",
        body: { ...form, area: form.area.trim() || null, official_url: form.official_url.trim() || null },
      }),
    onSuccess: (res) => {
      toast.success(res.message);
      onSaved();
      onOpenChange(false);
    },
    onError: (err) => toast.error(err.message),
  });

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const visible = form.is_published && form.status !== "rascunho";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project ? "Editar projeto" : "Novo projeto"}</DialogTitle>
          <DialogDescription>
            Projetos publicados aparecem na página “Projetos” para a população votar e comentar.
          </DialogDescription>
        </DialogHeader>

        <form
          id="project-form"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="p-title">Título *</Label>
            <Input id="p-title" value={form.title} maxLength={200} required onChange={(e) => set("title", e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="p-desc">Descrição *</Label>
            <Textarea
              id="p-desc"
              rows={7}
              value={form.description}
              maxLength={10000}
              required
              onChange={(e) => set("description", e.target.value)}
              placeholder="Explique o projeto, o problema que resolve e quem será beneficiado."
            />
            <p className="text-right text-xs text-muted-foreground">{form.description.length}/10000</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="p-cat">Categoria *</Label>
              <select id="p-cat" className={`${selectClass} w-full`} value={form.category} onChange={(e) => set("category", e.target.value)}>
                {categoryOptions.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-status">Situação</Label>
              <select
                id="p-status"
                className={`${selectClass} w-full`}
                value={form.status}
                onChange={(e) => set("status", e.target.value as ProjectStatus)}
              >
                {projectStatusOptions.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="p-area">Área / bairro</Label>
              <Input id="p-area" value={form.area} maxLength={160} onChange={(e) => set("area", e.target.value)} placeholder="Ex.: Toda a cidade" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="p-url">Link do projeto na Câmara</Label>
            <Input
              id="p-url"
              type="url"
              inputMode="url"
              maxLength={500}
              value={form.official_url}
              onChange={(e) => set("official_url", e.target.value)}
              placeholder="https://..."
            />
            <p className="text-xs text-muted-foreground">
              Opcional. Endereço do projeto oficial em tramitação. Aparece no site como “Ver detalhes do projeto”.
            </p>
          </div>

          <div className="space-y-3 rounded-lg border border-border p-4">
            <label className="flex items-center justify-between gap-4">
              <span>
                <span className="block text-sm font-medium">Publicado no site</span>
                <span className="block text-xs text-muted-foreground">Rascunhos nunca aparecem, mesmo marcados como publicados.</span>
              </span>
              <Switch checked={form.is_published} onCheckedChange={(v) => set("is_published", v)} />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium">Permitir votos</span>
              <Switch checked={form.allow_votes} onCheckedChange={(v) => set("allow_votes", v)} />
            </label>
            <label className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium">Permitir comentários</span>
              <Switch checked={form.allow_comments} onCheckedChange={(v) => set("allow_comments", v)} />
            </label>
            <p className={`text-xs font-medium ${visible ? "text-emerald-700" : "text-amber-700"}`}>
              {visible ? "✓ Ficará visível no site." : "Não ficará visível no site."}
            </p>
          </div>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>Cancelar</Button>
          <Button type="submit" form="project-form" disabled={save.isPending}>
            {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {project ? "Salvar alterações" : "Criar projeto"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type Filter = "todos" | "publicados" | "ocultos";

export default function ProjectsPage() {
  const { user } = useAdminAuth();
  const refreshAll = useRefreshAdmin();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("todos");
  const [editing, setEditing] = useState<AdminProject | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "projects"],
    queryFn: () => api<{ data: AdminProject[] }>("/admin/projects").then((r) => r.data),
  });

  const projects = useMemo(() => data ?? [], [data]);
  const isVisible = (p: AdminProject) => p.is_published && p.status !== "rascunho";

  const filtered = projects.filter((p) => {
    if (filter === "publicados" && !isVisible(p)) return false;
    if (filter === "ocultos" && isVisible(p)) return false;
    const q = search.trim().toLowerCase();
    return !q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || (p.area ?? "").toLowerCase().includes(q);
  });

  const onChanged = () => {
    refetch();
    refreshAll();
  };

  const quickUpdate = async (p: AdminProject, body: Partial<AdminProject>) => {
    try {
      const res = await api<{ message: string }>(`/admin/projects/${p.id}`, { method: "PUT", body });
      toast.success(res.message);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar");
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const ids = projects.map((p) => p.id);
    const target = index + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await api("/admin/projects/reorder", { method: "PUT", body: { ids } });
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao reordenar");
    }
  };

  const remove = async (p: AdminProject) => {
    try {
      const res = await api<{ message: string }>(`/admin/projects/${p.id}`, { method: "DELETE" });
      toast.success(res.message);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir");
    }
  };

  const canReorder = filter === "todos" && !search.trim();

  return (
    <>
      <PageHeader
        title="Projetos do Mandato"
        description="Cadastre os projetos que a população pode acompanhar, votar e comentar."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Novo projeto
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <FilterTabs<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "todos", label: "Todos", count: projects.length },
            { value: "publicados", label: "No site", count: projects.filter(isVisible).length },
            { value: "ocultos", label: "Ocultos / rascunho", count: projects.filter((p) => !isVisible(p)).length },
          ]}
        />
        <div className="relative md:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar projeto..." className="pl-9" />
        </div>
      </div>

      {isLoading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock error={error} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<FolderKanban className="h-5 w-5" />} title={projects.length ? "Nenhum projeto encontrado" : "Nenhum projeto cadastrado"}>
          {!projects.length && "Clique em “Novo projeto” para cadastrar o primeiro."}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => {
            const index = projects.findIndex((x) => x.id === p.id);
            const st = projectStatusLabel(p.status);
            return (
              <article key={p.id} className="flex gap-3 rounded-xl border border-border bg-card p-4 shadow-sm md:p-5">
                {canReorder && (
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => move(index, -1)}
                      disabled={index === 0}
                      className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"
                      aria-label="Subir"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, 1)}
                      disabled={index === projects.length - 1}
                      className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"
                      aria-label="Descer"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Pill className={st.className}>{st.label}</Pill>
                    <Pill className="bg-primary/10 text-primary">{categoryLabel(p.category)}</Pill>
                    {isVisible(p) ? (
                      <Pill className="bg-emerald-100 text-emerald-700">No site</Pill>
                    ) : (
                      <Pill className="bg-muted text-muted-foreground">Oculto</Pill>
                    )}
                    {!p.allow_votes && <Pill className="bg-muted text-muted-foreground">Votação encerrada</Pill>}
                    {!p.allow_comments && <Pill className="bg-muted text-muted-foreground">Comentários encerrados</Pill>}
                  </div>
                  <h3 className="font-semibold text-foreground">{p.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {p.area && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.area}</span>}
                    {p.official_url && (
                      <a href={p.official_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                        <ExternalLink className="h-3.5 w-3.5" />Projeto na Câmara
                      </a>
                    )}
                    <span className="flex items-center gap-1 text-emerald-700"><ThumbsUp className="h-3.5 w-3.5" />{p.votes_up}</span>
                    <span className="flex items-center gap-1 text-red-700"><ThumbsDown className="h-3.5 w-3.5" />{p.votes_down}</span>
                    <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" />{p.comments_count} publicados</span>
                    {!!p.pending_comments_count && (
                      <Link to={`/admin/comentarios?item_id=${p.id}`} className="font-medium text-amber-700 hover:underline">
                        {p.pending_comments_count} aguardando aprovação
                      </Link>
                    )}
                    <span>Atualizado em {fmtDate(p.updated_at)}</span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    Publicado
                    <Switch checked={p.is_published} onCheckedChange={(v) => quickUpdate(p, { is_published: v })} />
                  </label>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(p);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" /> <span className="hidden sm:inline">Editar</span>
                    </Button>
                    {user?.is_admin && (
                      <ConfirmAction
                        title="Excluir projeto?"
                        description={
                          <>
                            “{p.title}” será removido do site junto com seus votos e comentários. Essa ação não pode ser
                            desfeita. Se quiser apenas tirar do ar, desmarque “Publicado”.
                          </>
                        }
                        onConfirm={() => remove(p)}
                        trigger={
                          <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive hover:text-destructive-foreground" aria-label="Excluir">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        }
                      />
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ProjectDialog project={editing} open={dialogOpen} onOpenChange={setDialogOpen} onSaved={onChanged} />
    </>
  );
}
