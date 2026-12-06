// hooks/useHandlePayoutRequest.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface PayoutRequestResponseResult {
  success: boolean;
  message: string;
}

export interface PayoutRequestResponseData {
  payout_request_id: string;
  responce_type: "approved" | "rejected";
  reviewer_id: string;
}

export function useHandlePayoutRequestResponse() {
  const queryClient = useQueryClient();

  return useMutation<
    PayoutRequestResponseResult,
    Error,
    PayoutRequestResponseData
  >({
    mutationFn: async (input) => {
      const { data, error } = await supabaseRotations.rpc(
        "handle_payout_request_response",
        {
          p_payout_request_id: input.payout_request_id,
          p_response_type: input.responce_type,
          p_reviewer_id: input.reviewer_id,
        }
      );

      if (error) throw new Error(error.message);
      if (!data?.success) {
        throw new Error(data?.message ?? "Payout response rejected by server");
      }

      return data as PayoutRequestResponseResult;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payout_requests"] });
      queryClient.invalidateQueries({ queryKey: ["rotation_plan_schedules"] });
      queryClient.invalidateQueries({
        queryKey: ["group_member_rotation_plans"],
      });
    },
  });
}
