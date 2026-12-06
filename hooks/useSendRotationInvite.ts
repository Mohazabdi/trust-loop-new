// hooks/useSendRotationInvite.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase"; // ← changed
import { useMutation, useQueryClient } from "@tanstack/react-query";

/* ✅ fixed: matches build_response(true, { rotation_plan_invite_ids }) */
interface RotationInviteSendResult {
  success: boolean;
  data: {
    rotation_plan_invite_ids: string[];
  };
}

export interface RotationInviteSendData {
  group_member_ids: string[];
  rotation_plan_id: string;
}

export function useSendRotationInvite() {
  const queryClient = useQueryClient();
  return useMutation<RotationInviteSendResult, Error, RotationInviteSendData>({
    mutationFn: async (input) => {
      const { data, error } = await supabaseRotations.rpc(
        // ← changed
        "send_rotation_invites",
        {
          p_group_member_id: input.group_member_ids,
          p_rotation_plan_id: input.rotation_plan_id,
        }
      );
      if (error) throw new Error(error.message);
      return data as RotationInviteSendResult;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["rotation_plan_invitees", variables.rotation_plan_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["group_member_rotation_invites", variables.rotation_plan_id],
      });
    },
  });
}
