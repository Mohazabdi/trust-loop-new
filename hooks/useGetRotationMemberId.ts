// hooks/useGetRotationMemberId.ts
import { supabaseRotations } from "@/lib/mysupabase/supabase"; // ← changed
import { useQuery } from "@tanstack/react-query";

export type RotationMemberIdResponse = string;

export function useGetRotationMemberId(
  group_member_id?: string,
  rotation_plan_id?: string
) {
  return useQuery<RotationMemberIdResponse>({
    queryKey: ["RotationMemberId", group_member_id, rotation_plan_id],
    queryFn: async () => {
      const { data, error } = await supabaseRotations.rpc(
        "getrotationmemberid",
        {
          p_group_member_id: group_member_id,
          p_rotation_plan_id: rotation_plan_id,
        }
      );
      if (error) throw new Error(error.message);
      return data ?? "";
    },
    enabled: !!group_member_id && !!rotation_plan_id,
    staleTime: 10 * 60 * 1000,
  });
}
