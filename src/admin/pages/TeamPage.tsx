import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useAdminAuth } from "../AuthContext";
import type { PanelUser } from "../types";
import { ConfirmAction, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Pill, fmtDate, selectClass } from "../ui";

type Form = { name: string; email: string; password: string; role: "admin" | "equipe"; can_view_reports: boolean; is_active: boolean };

function UserDialog({ user, open, onOpenChange, onSaved }: { user: PanelUser | null; open: boolean; onOpenChange: (v: boolean) => void; onSaved: () => void }) {
  const [form, setForm] = useState<Form>({ name: "", email: "", password: "", role: "equipe", can_view_reports: false, is_active: true });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      user
        ? { name: user.name, email: user.email, password: "", role: user.role, can_view_reports: user.can_view_reports, is_active: user.is_active }
        : { name: "", email: "", password: "", role: "equipe", can_view_reports: false, is_active: true },
    );
  }, [open, user]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body: Record<string, unknown> = { ...form };
      if (user && !form.password) delete body.password;
      const res = await api<{ message: string }>(user ? `/admin/users/${user.id}` : "/admin/users", {
        method: user ? "PUT" : "POST",
        body,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{user ? "Editar usuário" : "Novo usuário da equipe"}</DialogTitle>
          <DialogDescription>Cada pessoa da equipe deve ter o próprio login.</DialogDescription>
        </DialogHeader>
        <form id="user-form" onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="u-name">Nome</Label>
            <Input id="u-name" required value={form.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="u-email">Email</Label>
            <Input id="u-email" type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="u-pass">{user ? "Nova senha (deixe em branco para manter)" : "Senha inicial"}</Label>
            <Input id="u-pass" type="password" minLength={8} required={!user} autoComplete="new-password" value={form.password} onChange={(e) => set("password", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="u-role">Perfil</Label>
            <select id="u-role" className={`${selectClass} w-full`} value={form.role} onChange={(e) => set("role", e.target.value as Form["role"])}>
              <option value="equipe">Equipe — gerencia projetos, comentários e sugestões</option>
              <option value="admin">Administradora — tudo, inclusive exclusões e equipe</option>
            </select>
          </div>
          {form.role === "equipe" && (
            <label className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
              <span>
                <span className="block text-sm font-medium">Pode ver denúncias</span>
                <span className="block text-xs text-muted-foreground">Denúncias têm dados pessoais do denunciante.</span>
              </span>
              <Switch checked={form.can_view_reports} onCheckedChange={(v) => set("can_view_reports", v)} />
            </label>
          )}
          {user && (
            <label className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
              <span className="text-sm font-medium">Acesso ativo</span>
              <Switch checked={form.is_active} onCheckedChange={(v) => set("is_active", v)} />
            </label>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancelar</Button>
          <Button type="submit" form="user-form" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function TeamPage() {
  const { user: me } = useAdminAuth();
  const [editing, setEditing] = useState<PanelUser | null>(null);
  const [open, setOpen] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => api<{ data: PanelUser[] }>("/admin/users").then((r) => r.data),
    enabled: !!me?.is_admin,
  });

  if (!me?.is_admin) return <Navigate to="/admin" replace />;

  const remove = async (u: PanelUser) => {
    try {
      const res = await api<{ message: string }>(`/admin/users/${u.id}`, { method: "DELETE" });
      toast.success(res.message);
      refetch();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir");
    }
  };

  return (
    <>
      <PageHeader
        title="Equipe"
        description="Quem pode acessar o painel."
        actions={
          <Button onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="h-4 w-4" /> Novo usuário
          </Button>
        }
      />

      {isLoading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock error={error} />
      ) : !data?.length ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title="Nenhum usuário" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <ul className="divide-y divide-border">
            {data.map((u) => (
              <li key={u.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-foreground">{u.name}</span>
                    {u.id === me.id && <span className="text-xs text-muted-foreground">(você)</span>}
                    <Pill className={u.is_admin ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}>
                      {u.is_admin ? "Administradora" : "Equipe"}
                    </Pill>
                    {!u.is_admin && u.can_view_reports && <Pill className="bg-red-100 text-red-700">Vê denúncias</Pill>}
                    {!u.is_active && <Pill className="bg-muted text-muted-foreground line-through">Desativado</Pill>}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                  <p className="text-xs text-muted-foreground">Último acesso: {u.last_login_at ? fmtDate(u.last_login_at) : "nunca"}</p>
                </div>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => { setEditing(u); setOpen(true); }}>
                    <Pencil className="h-4 w-4" /> Editar
                  </Button>
                  {u.id !== me.id && (
                    <ConfirmAction
                      title="Excluir usuário?"
                      description={`${u.name} perderá o acesso ao painel imediatamente.`}
                      onConfirm={() => remove(u)}
                      trigger={
                        <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" aria-label="Excluir">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      }
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <UserDialog user={editing} open={open} onOpenChange={setOpen} onSaved={() => refetch()} />
    </>
  );
}
