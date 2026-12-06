import { useGetGroupMemberPlanInvites } from "@/hooks/useGetGroupMemberPlanInvites";
import { useGetPayoutRequests } from "@/hooks/useGetPayoutRequests";
import { useHandlePayoutRequestResponse } from "@/hooks/useHandlePayoutRequest";
import { useHandleRotationInviteResponse } from "@/hooks/useHandleRotationInviteResponse";
import { useProcessPayout } from "@/hooks/useProcessPayout";
import { formatDate } from "@/utils/custom_functions";
import { useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  Calendar,
  CheckCircle,
  CircleX,
  Clock,
  Inbox,
  TrendingUp,
  User2,
} from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { toast } from "sonner-native";

/* ------------------------------------------------------------------ */
/*  Tokens — matched to groups-tab light theme + sunlight legibility  */
/* ------------------------------------------------------------------ */

const CLAY = {
  surface: "#FFFFFF",
  surfaceSoft: "#F7FAFE",
  sunken: "#EDF1F7",
  ink: "#1E293B", // ~13.6:1 on white
  inkSoft: "#475569", // ~7.5:1 on white
  inkFaint: "#64748B", // ~4.8:1 on white — minimum for small text
  hairline: "rgba(100, 116, 139, 0.18)",
  hairlineStrong: "rgba(100, 116, 139, 0.28)",
} as const;

const ACCENT = {
  green: "#3E9B62",
  greenSoft: "#DBEFE1",
  greenDeep: "#256B3F", // for text on greenSoft
  amber: "#C08A3E",
  amberSoft: "#F7EAD8",
  amberDeep: "#8A5B1F", // for text on amberSoft
  amberCream: "#FFFBF5", // card background
  red: "#CF6B6B",
  redSoft: "#FAE3E3",
  redDeep: "#A33A3A",
} as const;

/* ------------------------------------------------------------------ */
/*  Sub-section header                                                */
/* ------------------------------------------------------------------ */

function SubSectionHeader({
  title,
  count,
  tone,
  icon: Icon,
}: {
  title: string;
  count: number;
  tone: "green" | "amber";
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}) {
  const palette =
    tone === "green"
      ? { bg: ACCENT.greenSoft, fg: ACCENT.greenDeep }
      : { bg: ACCENT.amberSoft, fg: ACCENT.amberDeep };

  return (
    <View style={s.subHeader}>
      <View style={s.subHeaderLeft}>
        <View style={[s.subHeaderIcon, { backgroundColor: palette.bg }]}>
          <Icon size={16} color={palette.fg} strokeWidth={2.6} />
        </View>
        <Text style={s.subHeaderTitle}>{title}</Text>
      </View>
      <View
        style={[
          s.subHeaderBadge,
          { backgroundColor: count > 0 ? palette.bg : CLAY.sunken },
        ]}
      >
        <Text
          style={[
            s.subHeaderBadgeText,
            { color: count > 0 ? palette.fg : CLAY.inkSoft },
          ]}
        >
          {count}
        </Text>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Empty state                                                       */
/* ------------------------------------------------------------------ */

function CompactEmpty({
  icon: Icon,
  title,
  body,
  tone,
}: {
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  title: string;
  body: string;
  tone: "green" | "amber";
}) {
  const palette =
    tone === "green"
      ? { bg: ACCENT.greenSoft, fg: ACCENT.greenDeep }
      : { bg: ACCENT.amberSoft, fg: ACCENT.amberDeep };

  return (
    <View style={s.emptyCard}>
      <View style={[s.emptyIcon, { backgroundColor: palette.bg }]}>
        <Icon size={22} color={palette.fg} strokeWidth={2.4} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.emptyTitle}>{title}</Text>
        <Text style={s.emptyBody}>{body}</Text>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Loading row                                                       */
/* ------------------------------------------------------------------ */

function LoadingRow() {
  return (
    <View style={s.emptyCard}>
      <View style={[s.emptyIcon, { backgroundColor: CLAY.sunken }]} />
      <View style={{ flex: 1, gap: 8 }}>
        <View
          style={{
            height: 13,
            width: "55%",
            backgroundColor: CLAY.sunken,
            borderRadius: 4,
          }}
        />
        <View
          style={{
            height: 11,
            width: "85%",
            backgroundColor: CLAY.sunken,
            borderRadius: 4,
          }}
        />
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Meta row (icon + label + value) — used in both card types        */
/* ------------------------------------------------------------------ */

function MetaRow({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  label: string;
  value: string;
  tone: "green" | "amber";
}) {
  const color = tone === "green" ? ACCENT.greenDeep : ACCENT.amberDeep;
  return (
    <View style={s.metaRow}>
      <Icon size={14} color={color} strokeWidth={2.4} />
      <Text style={s.metaLabel}>{label}</Text>
      <Text style={s.metaValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Rotation invite card                                              */
/* ------------------------------------------------------------------ */

function RotationInviteCard({
  item,
  onAccept,
  onDecline,
  busy,
}: {
  item: any;
  onAccept: () => void;
  onDecline: () => void;
  busy: boolean;
}) {
  const expiry = new Date(item.expires_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <View style={s.inviteCard}>
      <View style={s.cardTopRow}>
        <View style={[s.cardBadge, { backgroundColor: ACCENT.greenSoft }]}>
          <Text style={[s.cardBadgeText, { color: ACCENT.greenDeep }]}>
            ROTATION INVITE
          </Text>
        </View>
        <Text style={s.cardDate}>
          {formatDate(item.created_at, "medium_date")}
        </Text>
      </View>

      <Text style={s.cardPlanName} numberOfLines={2}>
        {item.plan_name}
      </Text>
      <Text style={s.cardSubtitle} numberOfLines={1}>
        Invited by {item.invited_by}
      </Text>

      <View style={s.metaBlock}>
        <MetaRow
          icon={TrendingUp}
          label="Contribution"
          value={`${item.amount_collectable} KES`}
          tone="green"
        />
        <MetaRow
          icon={Calendar}
          label="Interval"
          value={`Every ${item.days_in_interval} days (${item.interval_name})`}
          tone="green"
        />
        <MetaRow icon={Clock} label="Expires" value={expiry} tone="green" />
      </View>

      <View style={s.actionsRow}>
        <TouchableOpacity
          style={[s.actionBtn, s.actionGhost]}
          onPress={onDecline}
          disabled={busy}
          activeOpacity={0.75}
        >
          <CircleX size={16} color={ACCENT.redDeep} strokeWidth={2.4} />
          <Text style={[s.actionText, { color: ACCENT.redDeep }]}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.actionBtn, s.actionPrimary]}
          onPress={onAccept}
          disabled={busy}
          activeOpacity={0.75}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <CheckCircle size={16} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={[s.actionText, { color: "#FFFFFF" }]}>Accept</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Payout request card                                               */
/* ------------------------------------------------------------------ */

function PayoutRequestCard({
  item,
  onApprove,
  onReject,
  busy,
}: {
  item: any;
  onApprove: () => void;
  onReject: () => void;
  busy: boolean;
}) {
  return (
    <View style={s.payoutCard}>
      <View style={s.cardTopRow}>
        <View style={[s.cardBadge, { backgroundColor: ACCENT.amberSoft }]}>
          <Text style={[s.cardBadgeText, { color: ACCENT.amberDeep }]}>
            PAYOUT REQUEST
          </Text>
        </View>
        <Text style={s.cardDate}>
          {formatDate(item.created_at, "medium_date")}
        </Text>
      </View>

      <Text style={s.cardPlanName} numberOfLines={2}>
        {item.plan_name}
      </Text>
      <Text style={s.cardSubtitle} numberOfLines={1}>
        Requested for {item.member_name}
      </Text>

      <View style={s.metaBlock}>
        <MetaRow
          icon={User2}
          label="Beneficiary"
          value={item.member_name}
          tone="amber"
        />
        <MetaRow
          icon={Banknote}
          label="Amount"
          value={`${item.requested_amount} KES`}
          tone="amber"
        />
      </View>

      <View style={s.actionsRow}>
        <TouchableOpacity
          style={[s.actionBtn, s.actionGhost]}
          onPress={onReject}
          disabled={busy}
          activeOpacity={0.75}
        >
          <CircleX size={16} color={ACCENT.redDeep} strokeWidth={2.4} />
          <Text style={[s.actionText, { color: ACCENT.redDeep }]}>Reject</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.actionBtn, s.actionAmber]}
          onPress={onApprove}
          disabled={busy}
          activeOpacity={0.75}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <CheckCircle size={16} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={[s.actionText, { color: "#FFFFFF" }]}>Approve</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                    */
/* ------------------------------------------------------------------ */

interface GroupTakeActionProps {
  group_member_id?: string;
}

export default function GroupTakeActionSection({
  group_member_id,
}: GroupTakeActionProps) {
  const { data: RotationInvites } =
    useGetGroupMemberPlanInvites(group_member_id);
  const { data: PayoutRequests } = useGetPayoutRequests(group_member_id);

  const [isLoadingInvite, setIsLoadingInvite] = useState(false);
  const [isLoadingPayout, setIsLoadingPayout] = useState(false);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [busyPayoutId, setBusyPayoutId] = useState<string | null>(null);

  const mutation = useHandleRotationInviteResponse();
  const processPayoutMutation = useProcessPayout();
  const queryClient = useQueryClient();
  const payoutRequestsMutation = useHandlePayoutRequestResponse();

  const handleInviteResponse = async (
    response: "accepted" | "declined",
    plan_invite_id: string
  ) => {
    setIsLoadingInvite(true);
    setBusyInviteId(plan_invite_id);
    try {
      const result = await mutation.mutateAsync({
        plan_invite_id,
        responce_type: response,
      });
      toast.success(result.message || `Invite ${response}`);
      queryClient.invalidateQueries({
        queryKey: ["member_rotation_invites", group_member_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["group_member_rotation_plans", group_member_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["group_member_rotation_invites"],
      });
    } catch (e: any) {
      toast.error(e.message ?? "Something went wrong");
    } finally {
      setIsLoadingInvite(false);
      setBusyInviteId(null);
    }
  };

  const handlePayoutResponse = async (
    response: "approved" | "rejected",
    payout_request_id: string,
    reviewer_id: string,
    recipientName: string,
    amount: string
  ) => {
    setIsLoadingPayout(true);
    setBusyPayoutId(payout_request_id);
    try {
      await payoutRequestsMutation.mutateAsync({
        payout_request_id,
        responce_type: response,
        reviewer_id,
      });
      queryClient.invalidateQueries({
        queryKey: ["payout_requests", group_member_id],
      });
      queryClient.invalidateQueries({
        queryKey: ["group_member_rotation_plans", group_member_id],
      });
      toast.success(`Payout ${response}`);

      if (response === "approved") {
        try {
          await processPayoutMutation.mutateAsync({ payout_request_id });
          toast.success(`Payout of ${amount} transferred to ${recipientName}`);
        } catch (e: any) {
          toast.error(`Payout failed: ${e.message}`);
        }
      }
    } catch (e: any) {
      toast.error(`Something went wrong: ${e.message}`);
    } finally {
      setIsLoadingPayout(false);
      setBusyPayoutId(null);
    }
  };

  const hasInvites = !!RotationInvites && RotationInvites.length > 0;
  const hasPayouts = !!PayoutRequests && PayoutRequests.length > 0;

  return (
    <View style={{ gap: 24 }}>
      {/* Rotation invitations */}
      <View>
        <SubSectionHeader
          title="Rotation invitations"
          count={RotationInvites?.length ?? 0}
          tone="green"
          icon={TrendingUp}
        />

        {RotationInvites === undefined ? (
          <LoadingRow />
        ) : hasInvites ? (
          <View style={{ gap: 12 }}>
            {RotationInvites.map((item) => (
              <RotationInviteCard
                key={item.id}
                item={item}
                busy={busyInviteId === item.id || isLoadingInvite}
                onAccept={() => handleInviteResponse("accepted", item.id)}
                onDecline={() => handleInviteResponse("declined", item.id)}
              />
            ))}
          </View>
        ) : (
          <CompactEmpty
            icon={Inbox}
            title="No rotation invites"
            body="Invitations from group admins will land here"
            tone="green"
          />
        )}
      </View>

      {/* Payout requests */}
      <View>
        <SubSectionHeader
          title="Payout requests"
          count={PayoutRequests?.length ?? 0}
          tone="amber"
          icon={Banknote}
        />

        {PayoutRequests === undefined ? (
          <LoadingRow />
        ) : hasPayouts ? (
          <View style={{ gap: 12 }}>
            {PayoutRequests.map((item) => (
              <PayoutRequestCard
                key={item.id}
                item={item}
                busy={busyPayoutId === item.id || isLoadingPayout}
                onApprove={() =>
                  handlePayoutResponse(
                    "approved",
                    item.id,
                    group_member_id ?? "",
                    item.member_name,
                    item.requested_amount
                  )
                }
                onReject={() =>
                  handlePayoutResponse(
                    "rejected",
                    item.id,
                    group_member_id ?? "",
                    item.member_name,
                    item.requested_amount
                  )
                }
              />
            ))}
          </View>
        ) : (
          <CompactEmpty
            icon={Banknote}
            title="No payout requests"
            body="Rotation payouts awaiting your approval will appear here"
            tone="amber"
          />
        )}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Styles                                                            */
/* ------------------------------------------------------------------ */

const s = StyleSheet.create({
  /* Sub-header */
  subHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  subHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  subHeaderIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  subHeaderTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: CLAY.ink,
    letterSpacing: -0.2,
  },
  subHeaderBadge: {
    minWidth: 26,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  subHeaderBadgeText: {
    fontSize: 12,
    fontWeight: "800",
  },

  /* Empty / loading card */
  emptyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: CLAY.surface,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: CLAY.ink,
    letterSpacing: -0.2,
  },
  emptyBody: {
    fontSize: 12.5,
    fontWeight: "500",
    color: CLAY.inkSoft,
    lineHeight: 17,
  },

  /* Card shared */
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  cardBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  cardBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  cardDate: {
    fontSize: 11.5,
    fontWeight: "600",
    color: CLAY.inkFaint,
  },
  cardPlanName: {
    fontSize: 17,
    fontWeight: "800",
    color: CLAY.ink,
    letterSpacing: -0.3,
    lineHeight: 22,
  },
  cardSubtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: CLAY.inkSoft,
    marginTop: 3,
  },

  /* Meta rows */
  metaBlock: {
    marginTop: 14,
    gap: 8,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: CLAY.hairline,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: CLAY.inkFaint,
    width: 92,
  },
  metaValue: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "700",
    color: CLAY.ink,
  },

  /* Actions */
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionGhost: {
    backgroundColor: CLAY.surfaceSoft,
    borderWidth: 1,
    borderColor: CLAY.hairlineStrong,
  },
  actionPrimary: {
    backgroundColor: ACCENT.green,
  },
  actionAmber: {
    backgroundColor: ACCENT.amber,
  },
  actionText: {
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.1,
  },

  /* Invite card — white with green left accent */
  inviteCard: {
    backgroundColor: CLAY.surface,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
    borderLeftWidth: 4,
    borderLeftColor: ACCENT.green,
  },

  /* Payout card — light amber cream with amber left accent */
  payoutCard: {
    backgroundColor: ACCENT.amberCream,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(192, 138, 62, 0.22)",
    borderLeftWidth: 4,
    borderLeftColor: ACCENT.amber,
  },
});
