// hooks/useGenerateRotationSchedules.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface RotationResult {
  message: string;
  total_schedules: number;
  plan_end_date: string;
}

export interface RotationData {
  rotation_plan_id: string;
}

export function useGenerateRotationSchedule() {
  const queryClient = useQueryClient();

  return useMutation<RotationResult, Error, RotationData>({
    mutationFn: async (input: RotationData) => {
      const { data, error } = await supabaseRotations.rpc(
        "generate_rotation_schedules",
        { p_rotation_plan_id: input.rotation_plan_id }
      );

      if (error) throw new Error(error.message);
      if (!data?.success) {
        throw new Error(data?.message ?? "Schedule generation failed");
      }

      return data.data as RotationResult;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["rotation_plan_schedules", variables.rotation_plan_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["rotation_plan", variables.rotation_plan_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["rotation_progress", variables.rotation_plan_id],
      });
    },
  });
}
