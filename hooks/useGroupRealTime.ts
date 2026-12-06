import { supabase } from "@/lib/mysupabase/supabase"; // ← base client, has .channel()
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

export function useGroupRealtime(group_member_id?: string) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!group_member_id) return;

    const channel = supabase
      .channel(`group-${group_member_id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "groups",
          table: "plan_invite", // ← was "rotation_plan_invite"
          filter: `group_member_id=eq.${group_member_id}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: ["member_rotation_invites", group_member_id],
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "rotations", // ← was "groups"
          table: "payout_request",
          filter: `requested_to=eq.${group_member_id}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: ["payout_requests", group_member_id],
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel); // ← was supabaseGroups.removeChannel
    };
  }, [group_member_id, queryClient]);
}
