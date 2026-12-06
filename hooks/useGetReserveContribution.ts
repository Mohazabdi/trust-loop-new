// hooks/useGetReserveContribution.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase"; // ← changed
import { useQuery } from "@tanstack/react-query";

export interface RotationPlanMembers {
  id: string;
  transaction_id: string;
  trans_amount: number;
  date_of_transaction: string;
}

export function useGetReserveContributions(rotation_plan_member_id?: string) {
  return useQuery<RotationPlanMembers[] | []>({
    queryKey: ["rotation_reserve_amounts", rotation_plan_member_id],
    queryFn: async () => {
      const { data, error } = await supabaseRotations.rpc(
        // ← changed
        "get_reserve_contributions",
        { p_rotation_plan_member_id: rotation_plan_member_id }
      );
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.message || "Unknown error");
      return data.data.rotation_reserve_amounts ?? [];
    },
    enabled: !!rotation_plan_member_id, // ← was `true`
    staleTime: 10 * 60 * 1000,
  });
}
