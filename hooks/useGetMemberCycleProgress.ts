// hooks/useGetMemberCycleProgress.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase";
import { useQuery } from "@tanstack/react-query";

export function useGetMemberCycleProgress(memberRotationPlanId?: string) {
  return useQuery({
    queryKey: ["member_cycle_progress", memberRotationPlanId],
    queryFn: async () => {
      const { data, error } = await supabaseRotations.rpc(
        "get_member_cycle_progress",
        { p_rotation_plan_member_id: memberRotationPlanId }
      );
      if (error) throw new Error(error.message); // ← added
      if (!data?.success) throw new Error(data?.message); // ← now reachable
      return data.data;
    },
    enabled: !!memberRotationPlanId,
  });
}
