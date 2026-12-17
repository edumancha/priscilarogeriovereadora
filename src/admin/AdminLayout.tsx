import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import {
  ExternalLink,
  FileWarning,
  FolderKanban,
  Images,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  MessagesSquare,
  UserCog,
  Users,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import priscilaLogo from "@/assets/priscila-logo.png";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "./AuthContext";
import { useDashboard } from "./hooks";

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAdminAuth();
  const { data } = useDashboard();

  const items = [
    { to: "/admin", label: "Visão geral", icon: LayoutDashboard, end: true },
    { to: "/admin/banners", label: "Banners da Home", icon: Images },
    { to: "/admin/projetos", label: "Projetos", icon: FolderKanban },
    { to: "/admin/comentarios", label: "Comentários", icon: MessageSquare, badge: data?.comments.pending },
    { to: "/admin/sugestoes", label: "Sugestões", icon: MessagesSquare, badge: data?.suggestions.pending },
    ...(user?.can_view_reports
      ? [{ to: "/admin/denuncias", label: "Denúncias", icon: FileWarning, badge: data?.reports?.pending, danger: true }]
      : []),
    ...(user?.is_admin ? [{ to: "/admin/equipe", label: "Equipe", icon: Users }] : []),
    { to: "/admin/conta", label: "Minha conta", icon: UserCog },
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-5 py-5">
        <Link to="/" className="block" onClick={onNavigate}>
          <img src={priscilaLogo} alt="Priscila Rogério" className="h-11 w-auto" />
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Painel do Mandato</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {!!item.badge && (
                  <span
                    className={cn(
                      "min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold",
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "danger" in item && item.danger
                          ? "bg-destructive text-destructive-foreground"
                          : "bg-secondary text-secondary-foreground",
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-1 border-t border-border p-3">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ExternalLink className="h-4 w-4" /> Ver o site
        </a>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <LogOut className="h-4 w-4" /> Sair
        </button>
        <div className="px-3 pt-2 text-xs text-muted-foreground">
          <p className="truncate font-medium text-foreground">{user?.name}</p>
          <p className="truncate">{user?.is_admin ? "Administradora" : "Equipe"}</p>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { user, loading } = useAdminAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-card lg:block">
        <SidebarContent />
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Menu do painel</SheetTitle>
          <SidebarContent onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 hover:bg-muted"
            aria-label="Abrir menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold tracking-tight">Painel do Mandato</span>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
