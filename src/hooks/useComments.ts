import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Comment {
  id: string;
  content: string;
  author_name: string | null;
  is_anonymous: boolean | null;
  created_at: string;
}

export type ItemType = "project" | "suggestion";

export function useComments(itemType: ItemType, itemId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["comments", itemType, itemId],
    enabled,
    queryFn: async (): Promise<Comment[]> => {
      const res = await api<{ data: Comment[] }>(`/comments/${itemType}/${itemId}`);
      return res.data;
    },
  });
}

/** O comentário entra como pendente: só aparece depois de aprovado no painel. */
export function useCreateComment() {
  return useMutation({
    mutationFn: async ({
      itemType,
      itemId,
      content,
      authorName,
    }: {
      itemType: ItemType;
      itemId: string;
      content: string;
      authorName?: string;
    }) => {
      const trimmed = content.trim();
      if (trimmed.length < 3) throw new Error("Comentário muito curto");
      if (trimmed.length > 1000) throw new Error("Comentário muito longo (máx. 1000 caracteres)");

      return api<{ message: string }>("/comments", {
        method: "POST",
        body: {
          item_type: itemType,
          item_id: itemId,
          content: trimmed,
          author_name: authorName?.trim() || null,
        },
      });
    },
  });
}
