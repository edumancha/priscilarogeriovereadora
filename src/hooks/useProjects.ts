import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  area?: string | null;
  official_url?: string | null;
  votes_up: number;
  votes_down: number;
  comments_count: number;
  created_at: string;
  status?: "rascunho" | "andamento" | "concluido";
  order_index?: number;
  allow_votes?: boolean;
  allow_comments?: boolean;
}

export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: async (): Promise<Project[]> => {
      const res = await api<{ data: Project[] }>("/projects");
      return res.data;
    },
  });
}
