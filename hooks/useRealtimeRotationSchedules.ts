// hooks/useRealtimeRotationSchedules.ts
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/mysupabase/supabase";

export function useRealtimeRotationSchedules(rotationPlanId?: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!rotationPlanId) return;

    const channel = supabase
      .channel(`rotation:${rotationPlanId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "rotations",
          table: "rotation_schedule",
        },
        () => {
          qc.invalidateQueries({
            queryKey: ["rotation_plan_schedules", rotationPlanId],
          });
          qc.invalidateQueries({
            queryKey: ["rotation_progress", rotationPlanId],
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [rotationPlanId, qc]);
}
