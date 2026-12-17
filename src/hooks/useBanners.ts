import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface Banner {
  id: string;
  title: string;
  link_url: string | null;
  image_desktop_url: string;
  image_mobile_url: string;
}

export function useBanners() {
  return useQuery({
    queryKey: ["banners"],
    queryFn: () => api<{ data: Banner[] }>("/banners").then((r) => r.data),
    staleTime: 5 * 60_000,
  });
}
