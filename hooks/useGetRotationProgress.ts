// hooks/useGetRotationProgress.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase"; // ← changed
import { useQuery } from "@tanstack/react-query";

export function useGetRotationProgress(rotation_plan_id?: string) {
  return useQuery({
    queryKey: ["rotation_progress", rotation_plan_id],
    queryFn: async () => {
      const { data, error } = await supabaseRotations.rpc(
        "get_rotation_progress",
        {
          // ← changed
          p_rotation_plan_id: rotation_plan_id,
        }
      );
      if (error) throw new Error(error.message); // ← added
      if (!data?.success) throw new Error(data?.message);
      return data.data;
    },
    enabled: !!rotation_plan_id,
  });
}
