// hooks/useHandleRotationInviteResponse.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase"; // ← changed
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface RotationInviteResponseResult {
  success: boolean;
  message: string;
}
export interface RotationInviteResponseData {
  plan_invite_id: string;
  responce_type: "accepted" | "declined";
}

export function useHandleRotationInviteResponse() {
  const queryClient = useQueryClient(); // ← now used
  return useMutation<
    RotationInviteResponseResult,
    Error,
    RotationInviteResponseData
  >({
    mutationFn: async (input) => {
      const { data, error } = await supabaseRotations.rpc(
        // ← changed
        "handle_rotation_plan_invite_response",
        {
          p_rotation_plan_invite_id: input.plan_invite_id,
          p_response_type: input.responce_type,
        }
      );
      if (error) throw new Error(error.message);
      return data as RotationInviteResponseResult;
    },
    onSuccess: () => {
      // acceptance creates a plan_members row, so plans change too
      queryClient.invalidateQueries({ queryKey: ["member_rotation_invites"] });
      queryClient.invalidateQueries({
        queryKey: ["group_member_rotation_plans"],
      });
    },
  });
}
