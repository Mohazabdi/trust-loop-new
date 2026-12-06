import { supabase } from "@/lib/mysupabase/supabase";
import { useQuery } from "@tanstack/react-query";

export interface IntervalRow {
  id: string; // ← real UUID from groups.interval
  interval_name: string;
  no_of_days: number;
}

export function useGetIntervals() {
  return useQuery<IntervalRow[]>({
    queryKey: ["intervals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .schema("groups")
        .from("interval")
        .select("id, interval_name, no_of_days")
        .eq("interval_status", "active")
        .order("no_of_days", { ascending: true });

      if (error) throw new Error(error.message);
      return (data ?? []) as IntervalRow[];
    },
    staleTime: 30 * 60 * 1000,
  });
}
