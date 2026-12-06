// hooks/useRecordRotationReservation.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase"; // ← changed
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface RotationInviteResponseResult {
  success: boolean;
  message: string;
}
export interface RotationRservationResponseData {
  rotation_plan_member_id: string;
  transaction_id: string;
}

export function useRecordRotationReservation() {
  const queryClient = useQueryClient(); // ← now used
  return useMutation<
    RotationInviteResponseResult,
    Error,
    RotationRservationResponseData
  >({
    mutationFn: async (input) => {
      const { data, error } = await supabaseRotations.rpc(
        // ← changed
        "record_rotation_reservation_amount",
        {
          p_rotation_plan_member_id: input.rotation_plan_member_id,
          p_transaction_id: input.transaction_id,
        }
      );
      if (error) throw new Error(error.message);
      return data as RotationInviteResponseResult;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["rotation_reserve_amounts"],
      });
      queryClient.invalidateQueries({
        queryKey: ["member_cycle_progress"],
      });
    },
  });
}
