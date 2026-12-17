import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import About from "./pages/About";
import Commitments from "./pages/Commitments";
import Projects from "./pages/Projects";
import Forum from "./pages/Forum";
import Reports from "./pages/Reports";
import NotFound from "./pages/NotFound";
import Privacy from "./pages/Privacy";
import { AdminAuthProvider } from "./admin/AuthContext";
import AdminLayout from "./admin/AdminLayout";
import LoginPage from "./admin/pages/LoginPage";
import DashboardPage from "./admin/pages/DashboardPage";
import ProjectsPage from "./admin/pages/ProjectsPage";
import BannersPage from "./admin/pages/BannersPage";
import CommentsPage from "./admin/pages/CommentsPage";
import SuggestionsPage from "./admin/pages/SuggestionsPage";
import ReportsPage from "./admin/pages/ReportsPage";
import TeamPage from "./admin/pages/TeamPage";
import AccountPage from "./admin/pages/AccountPage";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/quem-sou" element={<About />} />
          <Route path="/compromissos" element={<Commitments />} />
          <Route path="/projetos" element={<Projects />} />
          <Route path="/forum" element={<Forum />} />
          <Route path="/denuncias" element={<Reports />} />
          <Route path="/auth" element={<Navigate to="/admin/login" replace />} />
          <Route path="/admin/login" element={<AdminAuthProvider><LoginPage /></AdminAuthProvider>} />
          <Route path="/admin" element={<AdminAuthProvider><AdminLayout /></AdminAuthProvider>}>
            <Route index element={<DashboardPage />} />
            <Route path="banners" element={<BannersPage />} />
            <Route path="projetos" element={<ProjectsPage />} />
            <Route path="comentarios" element={<CommentsPage />} />
            <Route path="sugestoes" element={<SuggestionsPage />} />
            <Route path="denuncias" element={<ReportsPage />} />
            <Route path="equipe" element={<TeamPage />} />
            <Route path="conta" element={<AccountPage />} />
          </Route>
          <Route path="/privacidade" element={<Privacy />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
