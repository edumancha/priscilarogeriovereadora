export interface PanelUser {
  id: number;
  name: string;
  email: string;
  role: "admin" | "equipe";
  is_admin: boolean;
  can_view_reports: boolean;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface AdminProject {
  id: string;
  title: string;
  description: string;
  category: string;
  area: string | null;
  official_url: string | null;
  status: "rascunho" | "andamento" | "concluido";
  is_published: boolean;
  allow_votes: boolean;
  allow_comments: boolean;
  order_index: number;
  votes_up: number;
  votes_down: number;
  comments_count: number;
  pending_comments_count?: number;
  created_at: string;
  updated_at: string;
}

export interface AdminComment {
  id: string;
  item_type: "project" | "suggestion";
  item_id: string;
  item_title: string;
  author_name: string | null;
  is_anonymous: boolean;
  content: string;
  status: "pendente" | "aprovado" | "rejeitado";
  moderated_at: string | null;
  moderated_by: string | null;
  created_at: string;
}

export interface AdminSuggestion {
  id: string;
  title: string;
  description: string;
  category: string;
  neighborhood: string | null;
  author_name: string | null;
  is_anonymous: boolean;
  moderation: "pendente" | "aprovada" | "rejeitada";
  status: string;
  admin_response: string | null;
  votes_up: number;
  votes_down: number;
  comments_count: number;
  pending_comments: number;
  created_at: string;
}

export interface AdminReport {
  id: string;
  protocol: string;
  reporter_name: string;
  reporter_contact: string;
  category: string;
  title: string;
  description: string;
  location: string | null;
  neighborhood: string | null;
  status: "pending" | "in_review" | "resolved" | "archived";
  priority: "low" | "medium" | "high" | "urgent";
  internal_notes: string | null;
  assigned_to: number | null;
  assignee?: { id: number; name: string } | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardData {
  projects: { total: number; published: number; drafts: number; votes: number };
  comments: { pending: number; approved: number };
  suggestions: { pending: number; approved: number; open: number };
  reports: { pending: number; in_review: number; urgent: number; total: number } | null;
  top_projects: { id: string; title: string; votes_up: number; votes_down: number; comments_count: number }[];
  latest_pending_comments: {
    id: string;
    item_type: "project" | "suggestion";
    author_name: string | null;
    is_anonymous: boolean;
    content: string;
    created_at: string;
  }[];
}

export interface AdminBanner {
  id: string;
  title: string;
  link_url: string | null;
  image_desktop: string;
  image_mobile: string | null;
  image_desktop_url: string;
  image_mobile_url: string | null;
  is_active: boolean;
  order_index: number;
  created_at: string;
  updated_at: string;
}
