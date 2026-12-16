import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useAdminAuth } from "../AuthContext";
import { PageHeader } from "../ui";

export default function AccountPage() {
  const { user } = useAdminAuth();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return toast.error("A confirmação não confere com a nova senha.");
    setBusy(true);
    try {
      const res = await api<{ message: string }>("/admin/password", {
        method: "PUT",
        body: { current_password: current, password, password_confirmation: confirm },
      });
      toast.success(res.message);
      setCurrent("");
      setPassword("");
      setConfirm("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao alterar a senha");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Minha conta" description={`${user?.name} · ${user?.email}`} />
      <form onSubmit={submit} className="max-w-md space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
        <h2 className="font-semibold">Alterar senha</h2>
        <div className="space-y-2">
          <Label htmlFor="cur">Senha atual</Label>
          <Input id="cur" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new">Nova senha (mín. 8 caracteres)</Label>
          <Input id="new" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="conf">Confirmar nova senha</Label>
          <Input id="conf" type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Salvar nova senha
        </Button>
        <p className="text-xs text-muted-foreground">Ao trocar a senha, as sessões abertas em outros aparelhos são encerradas.</p>
      </form>
    </>
  );
}
