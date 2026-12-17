import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, ExternalLink, ImageIcon, Loader2, Monitor, Pencil, Plus, Smartphone, Trash2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "../AuthContext";
import type { AdminBanner } from "../types";
import { ConfirmAction, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Pill, fmtDate } from "../ui";

const MAX_MB = 5;

function ImagePicker({
  label,
  hint,
  icon,
  currentUrl,
  file,
  onFile,
  onRemove,
  aspect,
  required,
}: {
  label: string;
  hint: string;
  icon: React.ReactNode;
  currentUrl: string | null;
  file: File | null;
  onFile: (f: File | null) => void;
  onRemove?: () => void;
  aspect: string;
  required?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = preview ?? currentUrl;

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {icon} {label} {required && "*"}
      </Label>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className={cn(
          "group relative flex w-full items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-border bg-muted/50 transition hover:border-primary",
          aspect,
        )}
      >
        {shown ? (
          <>
            <img src={shown} alt="" className="h-full w-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-sm font-medium text-white opacity-0 transition group-hover:opacity-100">
              Trocar imagem
            </span>
          </>
        ) : (
          <span className="flex flex-col items-center gap-1 p-4 text-center text-sm text-muted-foreground">
            <Upload className="h-5 w-5" /> Clique para escolher
          </span>
        )}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          e.target.value = "";
          if (f && f.size > MAX_MB * 1024 * 1024) return toast.error(`A imagem deve ter no máximo ${MAX_MB} MB.`);
          onFile(f);
        }}
      />
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-muted-foreground">{hint}</p>
        {shown && onRemove && (
          <button type="button" onClick={onRemove} className="flex shrink-0 items-center gap-1 text-xs text-destructive hover:underline">
            <X className="h-3 w-3" /> Remover
          </button>
        )}
      </div>
    </div>
  );
}

function BannerDialog({
  banner,
  open,
  onOpenChange,
  onSaved,
}: {
  banner: AdminBanner | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [active, setActive] = useState(true);
  const [desktop, setDesktop] = useState<File | null>(null);
  const [mobile, setMobile] = useState<File | null>(null);
  const [removeMobile, setRemoveMobile] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(banner?.title ?? "");
    setLink(banner?.link_url ?? "");
    setActive(banner?.is_active ?? true);
    setDesktop(null);
    setMobile(null);
    setRemoveMobile(false);
  }, [open, banner]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banner && !desktop) return toast.error("Envie a imagem de desktop.");

    const form = new FormData();
    form.append("title", title.trim());
    form.append("link_url", link.trim());
    form.append("is_active", active ? "1" : "0");
    if (desktop) form.append("image_desktop", desktop);
    if (mobile) form.append("image_mobile", mobile);
    else if (banner && removeMobile) form.append("remove_image_mobile", "1");

    setBusy(true);
    try {
      const res = await api<{ message: string }>(banner ? `/admin/banners/${banner.id}` : "/admin/banners", {
        method: "POST",
        body: form,
      });
      toast.success(res.message);
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar");
    } finally {
      setBusy(false);
    }
  };

  const mobileUrl = removeMobile ? null : banner?.image_mobile_url ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{banner ? "Editar banner" : "Novo banner"}</DialogTitle>
          <DialogDescription>
            Os banners aparecem no topo da página inicial. No celular é usada a imagem mobile; se não houver, a de desktop.
          </DialogDescription>
        </DialogHeader>

        <form id="banner-form" onSubmit={submit} className="space-y-5">
          <div className="grid gap-5 md:grid-cols-[2fr_1fr]">
            <ImagePicker
              label="Imagem desktop"
              hint="Recomendado 1920 × 1080 px (16:9). JPG, PNG ou WEBP até 5 MB."
              icon={<Monitor className="h-4 w-4" />}
              currentUrl={banner?.image_desktop_url ?? null}
              file={desktop}
              onFile={setDesktop}
              aspect="aspect-video"
              required
            />
            <ImagePicker
              label="Imagem mobile"
              hint="Recomendado 800 × 924 px. Opcional."
              icon={<Smartphone className="h-4 w-4" />}
              currentUrl={mobileUrl}
              file={mobile}
              onFile={(f) => {
                setMobile(f);
                if (f) setRemoveMobile(false);
              }}
              onRemove={() => {
                setMobile(null);
                setRemoveMobile(true);
              }}
              aspect="aspect-[800/924] max-h-72 mx-auto"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="b-title">Título *</Label>
              <Input id="b-title" required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Sua voz transforma ideias em ações" />
              <p className="text-xs text-muted-foreground">Não aparece no banner. É lido por leitores de tela.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="b-link">Link ao clicar (opcional)</Label>
              <Input id="b-link" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} placeholder="/forum ou https://..." />
              <p className="text-xs text-muted-foreground">Página do site (começando com /) ou endereço completo.</p>
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
            <span>
              <span className="block text-sm font-medium">Ativo</span>
              <span className="block text-xs text-muted-foreground">Banners inativos ficam guardados, mas não aparecem no site.</span>
            </span>
            <Switch checked={active} onCheckedChange={setActive} />
          </label>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancelar</Button>
          <Button type="submit" form="banner-form" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {banner ? "Salvar alterações" : "Criar banner"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function BannersPage() {
  const { user } = useAdminAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<AdminBanner | null>(null);
  const [open, setOpen] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "banners"],
    queryFn: () => api<{ data: AdminBanner[] }>("/admin/banners").then((r) => r.data),
  });
  const banners = data ?? [];

  const onChanged = () => {
    refetch();
    qc.invalidateQueries({ queryKey: ["banners"] });
  };

  const run = async (fn: () => Promise<{ message: string }>) => {
    try {
      const res = await fn();
      toast.success(res.message);
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar");
    }
  };

  const toggle = (b: AdminBanner, v: boolean) => {
    const form = new FormData();
    form.append("is_active", v ? "1" : "0");
    return run(() => api(`/admin/banners/${b.id}`, { method: "POST", body: form }));
  };

  const move = (index: number, dir: -1 | 1) => {
    const ids = banners.map((b) => b.id);
    const target = index + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    return run(() => api("/admin/banners/reorder", { method: "PUT", body: { ids } }));
  };

  const activeCount = banners.filter((b) => b.is_active).length;

  return (
    <>
      <PageHeader
        title="Banners da Home"
        description="Imagens que rodam no topo da página inicial, na ordem abaixo."
        actions={
          <Button onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="h-4 w-4" /> Novo banner
          </Button>
        }
      />

      {isLoading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock error={error} />
      ) : banners.length === 0 ? (
        <EmptyState icon={<ImageIcon className="h-5 w-5" />} title="Nenhum banner cadastrado">
          Sem banners ativos, a página inicial começa direto pela apresentação “O povo decide junto”.
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            {activeCount === 0
              ? "Nenhum banner ativo: o espaço não aparece no site."
              : activeCount === 1
                ? "1 banner ativo: aparece fixo, sem rolagem."
                : `${activeCount} banners ativos: rolam automaticamente a cada 6 segundos.`}
          </p>
          <div className="space-y-3">
            {banners.map((b, i) => (
              <article key={b.id} className={cn("flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center", !b.is_active && "opacity-60")}>
                <div className="flex items-center gap-3">
                  <div className="flex flex-col gap-1">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30" aria-label="Subir">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === banners.length - 1} className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30" aria-label="Descer">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                  <img src={b.image_desktop_url} alt="" className="aspect-video w-40 rounded-md border border-border object-cover sm:w-48" />
                  {b.image_mobile_url ? (
                    <img src={b.image_mobile_url} alt="" className="aspect-[800/924] w-16 rounded-md border border-border object-cover sm:w-[72px]" />
                  ) : (
                    <div className="flex aspect-[800/924] w-16 items-center justify-center rounded-md border border-dashed border-border text-center text-[10px] leading-tight text-muted-foreground sm:w-[72px]">
                      usa a de desktop
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">#{i + 1}</span>
                    {b.is_active ? <Pill className="bg-emerald-100 text-emerald-700">Ativo</Pill> : <Pill className="bg-muted text-muted-foreground">Inativo</Pill>}
                  </div>
                  <h3 className="truncate font-semibold text-foreground">{b.title}</h3>
                  {b.link_url && (
                    <p className="flex items-center gap-1 truncate text-xs text-primary">
                      <ExternalLink className="h-3 w-3 shrink-0" /> {b.link_url}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">Atualizado em {fmtDate(b.updated_at)}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    Ativo <Switch checked={b.is_active} onCheckedChange={(v) => toggle(b, v)} />
                  </label>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => { setEditing(b); setOpen(true); }}>
                      <Pencil className="h-4 w-4" /> Editar
                    </Button>
                    {user?.is_admin && (
                      <ConfirmAction
                        title="Excluir banner?"
                        description={`“${b.title}” e as imagens dele serão apagados. Para só tirar do ar, desative o banner.`}
                        onConfirm={() => run(() => api(`/admin/banners/${b.id}`, { method: "DELETE" }))}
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
            ))}
          </div>
        </>
      )}

      <BannerDialog banner={editing} open={open} onOpenChange={setOpen} onSaved={onChanged} />
    </>
  );
}
