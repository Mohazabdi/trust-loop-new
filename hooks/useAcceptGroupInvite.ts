import { supabase } from "@/lib/mysupabase/supabase";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export function useAcceptGroupInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inviteId: string) => {
      const { data, error } = await supabase
        .schema("groups")
        .rpc("accept_group_invite", { p_invite_id: inviteId });
      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.message ?? "Rejected");
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["member_group_invites"] });
      qc.invalidateQueries({ queryKey: ["member_groups"] });
    },
  });
}
