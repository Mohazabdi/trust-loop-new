import { supabase } from "@/lib/mysupabase/supabase"; // base client, schema-agnostic
import { useQuery } from "@tanstack/react-query";

export interface GroupMemberRotationPlans {
  rotation_plan_id: string;
  rotation_name: string;
  rotation_description?: string;
  start_date: string;
  rotation_status: "active" | "dormant" | "completed" | "deleted";
  rotation_plan_member_id: string;
}

export function useGetGroupMemberRotationPlans(group_member_id?: string) {
  return useQuery<GroupMemberRotationPlans[]>({
    queryKey: ["group_member_rotation_plans", group_member_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .schema("rotations") // ← THE FIX
        .rpc("get_group_member_rotation_plans", {
          p_group_member_id: group_member_id,
        });
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.message || "Unknown error");
      return data.data.group_member_rotation_plans ?? [];
    },
    enabled: !!group_member_id, // ← don't fire with undefined id
    staleTime: 5 * 60 * 1000,
  });
}
