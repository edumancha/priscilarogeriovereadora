import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Suggestion {
  id: string;
  title: string;
  description: string;
  category: string;
  neighborhood?: string;
  author_name?: string;
  is_anonymous: boolean;
  votes_up: number;
  votes_down: number;
  comments_count: number;
  created_at: string;
  status?: string | null;
  admin_response?: string | null;
}

export interface CreateSuggestionInput {
  title: string;
  description: string;
  category: string;
  neighborhood?: string;
  author_name?: string;
  is_anonymous: boolean;
}

export function useSuggestions() {
  return useQuery({
    queryKey: ["suggestions"],
    queryFn: async (): Promise<Suggestion[]> => {
      const res = await api<{ data: Suggestion[] }>("/suggestions");
      return res.data;
    },
  });
}

export function useCreateSuggestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateSuggestionInput) =>
      api<{ message: string; id: string }>("/suggestions", { method: "POST", body: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suggestions"] });
    },
  });
}

export function useVote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ itemType, itemId, vote }: { itemType: "project" | "suggestion"; itemId: string; vote: "up" | "down" }) =>
      api<{ votes_up: number; votes_down: number; user_vote: "up" | "down" | null }>("/votes", {
        method: "POST",
        body: { item_type: itemType, item_id: itemId, vote },
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [variables.itemType === "project" ? "projects" : "suggestions"],
      });
    },
  });
}
