import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { toast } from "sonner-native";
import {
  Banknote,
  BellIcon,
  Calendar,
  CheckCircle,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  LogOut,
  PlusCircle,
  Settings2,
  User,
  UserPlus,
  Users,
} from "lucide-react-native";
import BottomSheet from "@gorhom/bottom-sheet";

import CustomBottomSheet from "@/components/CustomBottomSheet";
import CircularProgress from "@/components/myGroups/PieProgress";
import RotationPlanSettings from "@/components/myGroups/PlanSettings";
import { TruncatedText } from "@/utils/TruncateText";

import { useDeleteRotationInvite } from "@/hooks/useDeleteRotationInvite";
import { useGetRotationMemberId } from "@/hooks/useGetRotationMemberId";
import { useGetRotationPlan } from "@/hooks/useGetRotationPlan";
import {
  RotationPlanMembers,
  useGetRotationPlanMemberInvites,
} from "@/hooks/useGetRotationPlanMembers";
import {
  Rotationcycles,
  useGetRotationPlanSchedules,
} from "@/hooks/useGetRotationPlanSchedules";
import { useGetReserveContributions } from "@/hooks/useGetReserveContribution";
import { useGetMemberCycleProgress } from "@/hooks/useGetMemberCycleProgress";
import { useGetRotationProgress } from "@/hooks/useGetRotationProgress";

import { useGlobalStorage } from "@/store/useGlobalStorage";
import { useGroupStorage } from "@/store/useGroupStorage";

/* ─────────────── Tokens — matched to groups tab ─────────────── */
const CLAY = {
  canvas: "#F5F7FA",
  surface: "#FFFFFF",
  sunken: "#EDF1F7",
  ink: "#1E293B",
  inkSoft: "#64748B",
  inkFaint: "#94A3B8",
  skeleton: "#E2E8F0",
  hairline: "rgba(100, 116, 139, 0.14)",
} as const;

const ACCENT = {
  green: "#3E9B62",
  greenSoft: "#DBEFE1",
  greenDeep: "#256B3F",
  navy: "#4B6FA6",
  navySoft: "#E1E9F5",
  red: "#CF6B6B",
  redSoft: "#FAE3E3",
  amber: "#C08A3E",
  amberSoft: "#F7EAD8",
  neutral: "#64748B",
  neutralSoft: "#EDF1F7",
} as const;

const RADIUS = { sm: 10, md: 14, lg: 20, xl: 26 } as const;
const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
const TYPE = {
  caption: 11,
  label: 12,
  body: 14,
  h3: 16,
  h2: 20,
  h1: 26,
} as const;

const STATUS_COLORS = {
  active: ACCENT.green,
  dormant: ACCENT.neutral,
  completed: ACCENT.navy,
  deleted: ACCENT.red,
} as const;

type RotationStatus = keyof typeof STATUS_COLORS;

const formatDate = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

/* ─────────────── Screen ─────────────── */
export default function RotationDetailScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{
    plan_id: string;
    group_member_id: string;
  }>();
  const { theme, setIsNotificationOpen, setIsRotationInviteesSheetOpen } =
    useGlobalStorage();
  const {
    setRotationPlanId,
    setIsAdmin,
    setPlanIsActive,
    setGroupMemberId,
    setRotationMemberId,
    setRotationCycles,
  } = useGroupStorage();

  const settingsSheetRef = useRef<BottomSheet>(null);
  const openSettings = () => settingsSheetRef.current?.snapToIndex(0);
  const closeSettings = () => settingsSheetRef.current?.close();

  const { data: rotationPlan, refetch: refetchPlan } = useGetRotationPlan(
    params.plan_id
  );
  const { data: memberRotationPlanId, refetch: refetchRotationMember } =
    useGetRotationMemberId(
      params.group_member_id,
      rotationPlan?.rotation_plan_id
    );
  const { data: schedules, refetch: refetchSchedules } =
    useGetRotationPlanSchedules(params.plan_id);
  const { data: invitedMembers, refetch: refetchInvited } =
    useGetRotationPlanMemberInvites(params.plan_id);
  const { data: contributionRecords, refetch: refetchContributions } =
    useGetReserveContributions(memberRotationPlanId);
  const { data: cycleProgress, refetch: refetchCycleProgress } =
    useGetMemberCycleProgress(memberRotationPlanId);
  const { data: rotationProgress, refetch: refetchRotationProgress } =
    useGetRotationProgress(params.plan_id);

  const deleteInviteMutation = useDeleteRotationInvite();

  const rotationStatus: RotationStatus =
    (rotationPlan?.rotation_status as RotationStatus) ?? "dormant";

  const acceptedCount = useMemo(
    () =>
      (invitedMembers ?? []).filter((m) => m.invitation_status === "accepted")
        .length,
    [invitedMembers]
  );

  const totalContributed = useMemo(
    () =>
      (contributionRecords ?? []).reduce(
        (sum, r) => sum + (r.trans_amount ?? 0),
        0
      ),
    [contributionRecords]
  );

  const overallPercentage = rotationProgress?.progress_percentage ?? 0;

  const {
    net_balance = 0,
    amount_collectable = 0,
    total_cycles = 0,
    current_cycle = 0,
    progress_percentage = 0,
  } = cycleProgress ?? {};

  const createdBy = rotationPlan?.created_by;
  const isCreator = params.group_member_id === createdBy;

  useEffect(() => {
    setPlanIsActive(rotationStatus === "active");
  }, [rotationStatus, setPlanIsActive]);

  useEffect(() => {
    setIsAdmin(isCreator);
    setGroupMemberId(params.group_member_id);
  }, [isCreator, params.group_member_id, setIsAdmin, setGroupMemberId]);

  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        refetchPlan(),
        refetchRotationMember(),
        refetchSchedules(),
        refetchInvited(),
        refetchContributions(),
        refetchCycleProgress(),
        refetchRotationProgress(),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [
    refetchPlan,
    refetchRotationMember,
    refetchSchedules,
    refetchInvited,
    refetchContributions,
    refetchCycleProgress,
    refetchRotationProgress,
  ]);

  const handleBack = useCallback(() => router.back(), [router]);
  const handleNotifications = useCallback(
    () => setIsNotificationOpen(true),
    [setIsNotificationOpen]
  );

  const handleOpenSettings = useCallback(() => {
    setRotationMemberId(memberRotationPlanId ?? "");
    setRotationCycles(schedules?.length ?? 0);
    setRotationPlanId(rotationPlan?.rotation_plan_id ?? "");
    openSettings();
  }, [
    memberRotationPlanId,
    schedules?.length,
    rotationPlan?.rotation_plan_id,
    setRotationMemberId,
    setRotationCycles,
    setRotationPlanId,
  ]);

  const handleAddMembers = useCallback(() => {
    setIsRotationInviteesSheetOpen(true);
    setRotationPlanId(rotationPlan?.rotation_plan_id ?? "");
    setRotationMemberId(memberRotationPlanId ?? "");
  }, [
    setIsRotationInviteesSheetOpen,
    rotationPlan?.rotation_plan_id,
    memberRotationPlanId,
    setRotationPlanId,
    setRotationMemberId,
  ]);

  const handleContribute = useCallback(() => {
    setRotationPlanId(rotationPlan?.rotation_plan_id ?? "");
    setRotationMemberId(memberRotationPlanId ?? "");
    router.push("/(tabs)/groups/group/contribute");
  }, [
    rotationPlan?.rotation_plan_id,
    memberRotationPlanId,
    setRotationPlanId,
    setRotationMemberId,
    router,
  ]);

  const handleDeleteInvite = useCallback(
    async (inviteId: string, planId: string) => {
      try {
        await deleteInviteMutation.mutateAsync({
          rotation_plan_invite_id: inviteId,
        });
        queryClient.invalidateQueries({
          queryKey: ["group_member_rotation_invites", planId],
        });
        toast.success("Member removed from plan");
      } catch (err: any) {
        toast.error(err?.message ?? "Could not remove member");
      }
    },
    [deleteInviteMutation, queryClient]
  );

  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const toggleExpanded = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const data: (RotationPlanMembers | Rotationcycles)[] =
    rotationStatus === "dormant" ? invitedMembers ?? [] : schedules ?? [];

  /* ── Pending member row ── */
  const renderPendingMember = useCallback(
    ({ item }: { item: RotationPlanMembers }) => {
      const itemIsCreator = item.group_member_id === createdBy;
      const isYou = params.group_member_id === item.group_member_id;
      const isPending = item.invitation_status === "pending";
      const canDelete = isCreator && !itemIsCreator;

      return (
        <View style={styles.listRowWrap}>
          <View
            style={[
              styles.row,
              isYou && {
                backgroundColor: ACCENT.greenSoft,
                borderColor: ACCENT.green,
              },
            ]}
          >
            <View
              style={[
                styles.avatar,
                { backgroundColor: isYou ? ACCENT.green : CLAY.sunken },
              ]}
            >
              <User
                size={16}
                color={isYou ? "#FFFFFF" : CLAY.inkSoft}
                strokeWidth={2.2}
              />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.rowTitle} numberOfLines={1}>
                {item.member_first_name} {item.member_last_name}
                {isYou ? " · you" : ""}
              </Text>
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: isPending ? ACCENT.amber : ACCENT.green,
                    },
                  ]}
                />
                <Text style={styles.metaText}>
                  {isPending ? "Pending invite" : "Accepted"}
                </Text>
                {itemIsCreator && (
                  <>
                    <View style={styles.metaDot} />
                    <Text style={styles.metaTextAccent}>creator</Text>
                  </>
                )}
              </View>
            </View>
            {canDelete && (
              <TouchableOpacity
                onPress={() =>
                  handleDeleteInvite(
                    item.rotation_plan_invite_id,
                    item.rotation_plan_id
                  )
                }
                hitSlop={8}
                activeOpacity={0.85}
              >
                <View style={styles.rowAction}>
                  <Text style={styles.rowActionText}>Remove</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>
      );
    },
    [createdBy, params.group_member_id, handleDeleteInvite]
  );

  /* ── Cycle card ── */
  const renderCycle = useCallback(
    ({ item }: { item: Rotationcycles }) => {
      const isCollapsed = !expandedIds.has(item.id);
      const isUpcoming = item.cycle_status === "upcoming";

      return (
        <View style={styles.listRowWrap}>
          <View style={styles.cycleCard}>
            <TouchableOpacity
              onPress={() => toggleExpanded(item.id)}
              activeOpacity={0.85}
              style={styles.cycleHeader}
            >
              <View style={styles.cycleLeft}>
                <View style={styles.cycleIndex}>
                  <Text style={styles.cycleIndexText}>
                    {item.cycleName.replace(/[^0-9]/g, "") || "•"}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.cycleTitle} numberOfLines={1}>
                    {item.cycleName}
                  </Text>
                  <View style={styles.metaRow}>
                    <Calendar
                      size={11}
                      color={CLAY.inkSoft}
                      strokeWidth={2.4}
                    />
                    <Text style={styles.metaText}>
                      {formatDate(item.date_scheduled)}
                    </Text>
                  </View>
                </View>
              </View>
              <View
                style={[
                  styles.cycleStatusPill,
                  {
                    backgroundColor: isUpcoming
                      ? CLAY.sunken
                      : ACCENT.greenSoft,
                  },
                ]}
              >
                {isUpcoming ? (
                  <Clock size={11} color={CLAY.inkSoft} strokeWidth={2.4} />
                ) : (
                  <CheckCircle
                    size={11}
                    color={ACCENT.greenDeep}
                    strokeWidth={2.4}
                  />
                )}
                <Text
                  style={[
                    styles.cycleStatusText,
                    {
                      color: isUpcoming ? CLAY.inkSoft : ACCENT.greenDeep,
                    },
                  ]}
                >
                  {item.cycle_status}
                </Text>
              </View>
              <View style={styles.chevronBtn}>
                {isCollapsed ? (
                  <ChevronDown
                    size={16}
                    color={CLAY.inkSoft}
                    strokeWidth={2.4}
                  />
                ) : (
                  <ChevronUp size={16} color={CLAY.inkSoft} strokeWidth={2.4} />
                )}
              </View>
            </TouchableOpacity>

            {!isCollapsed && (
              <View style={styles.cycleEvents}>
                {item.members.map((member) => {
                  const isYou = params.group_member_id === member.member_id;
                  const isDebit = member.amountType === "debit";
                  const isDone = member.status !== "upcoming";
                  return (
                    <View
                      key={member.id}
                      style={[
                        styles.cycleEvent,
                        isYou && { backgroundColor: ACCENT.greenSoft },
                      ]}
                    >
                      <View
                        style={[
                          styles.avatarSmall,
                          {
                            backgroundColor: isYou ? ACCENT.green : CLAY.sunken,
                          },
                        ]}
                      >
                        <User
                          size={13}
                          color={isYou ? "#FFFFFF" : CLAY.inkSoft}
                          strokeWidth={2.2}
                        />
                      </View>
                      <Text style={styles.eventName} numberOfLines={1}>
                        {member.names}
                        {isYou ? " · you" : ""}
                      </Text>
                      <Text
                        style={[
                          styles.eventAmount,
                          {
                            color: isDebit ? ACCENT.amber : ACCENT.greenDeep,
                          },
                        ]}
                      >
                        {isDebit ? "−" : "+"} {member.amount}
                      </Text>
                      <View
                        style={[
                          styles.eventStatusDot,
                          {
                            backgroundColor: isDone
                              ? ACCENT.green
                              : ACCENT.amber,
                          },
                        ]}
                      />
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      );
    },
    [expandedIds, toggleExpanded, params.group_member_id]
  );

  const renderItem = useCallback(
    ({ item }: { item: RotationPlanMembers | Rotationcycles }) =>
      rotationStatus === "dormant"
        ? renderPendingMember({ item: item as RotationPlanMembers })
        : renderCycle({ item: item as Rotationcycles }),
    [rotationStatus, renderPendingMember, renderCycle]
  );

  const keyExtractor = useCallback(
    (item: any) =>
      item.rotation_plan_invite_id ?? item.id ?? item.rotation_plan_id,
    []
  );

  const statusColor = STATUS_COLORS[rotationStatus];

  /* ── List header ── */
  const ListHeader = (
    <View>
      <View style={styles.backRow}>
        <TouchableOpacity
          onPress={handleBack}
          activeOpacity={0.7}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <View style={styles.backBtn}>
            <ChevronLeft size={22} color={CLAY.ink} strokeWidth={2.6} />
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.titleBlock}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.eyebrow}>ROTATION PLAN</Text>
          <Text style={styles.screenTitle} numberOfLines={2}>
            {rotationPlan?.rotation_name ?? "Rotation"}
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleNotifications}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
          style={styles.bellWrap}
        >
          <View style={styles.bellBody}>
            <BellIcon size={20} color={CLAY.ink} strokeWidth={2.4} />
          </View>
        </TouchableOpacity>
      </View>

      {/* Summary card — single flat View */}
      <View style={[styles.summaryWrap, styles.summaryCard]}>
        <View style={styles.summaryTopRow}>
          <View style={styles.statusPill}>
            <View
              style={[styles.statusDot, { backgroundColor: statusColor }]}
            />
            <Text style={styles.statusText}>{rotationStatus}</Text>
          </View>
          <Text style={styles.cycleCount}>
            {rotationStatus === "dormant"
              ? "Not started"
              : `${schedules?.length ?? 0} cycles`}
          </Text>
        </View>

        <View style={styles.summaryBody}>
          <View style={styles.ringWrap}>
            <CircularProgress
              percentage={rotationStatus === "dormant" ? 0 : overallPercentage}
              size={118}
              strokeWidth={12}
              color={statusColor}
              backgroundColor={CLAY.sunken}
            />
          </View>
          <View style={styles.summaryDetails}>
            <DetailRow
              icon={Calendar}
              label="Starts"
              value={formatDate(rotationPlan?.start_date)}
            />
            <DetailRow
              icon={Users}
              label="Members"
              value={`${acceptedCount} accepted`}
            />
            <DetailRow
              icon={Banknote}
              label="Contribution"
              value={`${rotationPlan?.amount_collectable ?? 0} ${
                rotationPlan?.currency_code ?? ""
              }`}
            />
          </View>
        </View>

        {rotationPlan?.rotation_description ? (
          <TruncatedText
            text={rotationPlan.rotation_description}
            maxLines={2}
            style={styles.description}
          />
        ) : null}
      </View>

      <View style={styles.actionRow}>
        <View style={{ flex: 1 }}>
          {rotationStatus === "dormant" ? (
            isCreator ? (
              <PrimaryAction
                label="Add members"
                icon={UserPlus}
                color={ACCENT.green}
                onPress={handleAddMembers}
              />
            ) : (
              <PrimaryAction
                label="Opt out of rotation"
                icon={LogOut}
                color={ACCENT.red}
                onPress={() => {}}
              />
            )
          ) : rotationStatus === "active" ? (
            <PrimaryAction
              label={`Contribute · cycle ${current_cycle}/${total_cycles}`}
              icon={PlusCircle}
              color={ACCENT.green}
              onPress={handleContribute}
            />
          ) : null}
        </View>
        <TouchableOpacity
          onPress={handleOpenSettings}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="Plan settings"
        >
          <View style={styles.settingsBtn}>
            <Settings2 size={18} color={CLAY.ink} strokeWidth={2.2} />
          </View>
        </TouchableOpacity>
      </View>

      {rotationStatus === "active" && (
        <View style={[styles.progressWrap, styles.progressCard]}>
          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${Math.min(Math.max(progress_percentage, 0), 100)}%`,
                  backgroundColor: ACCENT.green,
                },
              ]}
            />
          </View>
          <View style={styles.progressStats}>
            <StatBlock label="My contribution" value={`${net_balance}`} />
            <StatBlock
              label="Remaining"
              value={`${Math.max(
                amount_collectable * total_cycles - net_balance,
                0
              )}`}
            />
            <StatBlock
              label="Complete"
              value={`${progress_percentage}%`}
              highlight
            />
          </View>
        </View>
      )}

      <View style={styles.sectionLabelRow}>
        <Text style={styles.sectionLabel}>
          {rotationStatus === "dormant" ? "Invited members" : "Schedule"}
        </Text>
        <Text style={styles.sectionCount}>
          {rotationStatus === "dormant"
            ? `${invitedMembers?.length ?? 0}`
            : `${schedules?.length ?? 0} cycles`}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <StatusBar style="dark" translucent backgroundColor="transparent" />
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <FlatList
          data={data}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={ListHeader}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.sm }} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={ACCENT.green}
              colors={[ACCENT.green]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>
                  {rotationStatus === "dormant"
                    ? "No members invited yet"
                    : "Schedule coming soon"}
                </Text>
                <Text style={styles.emptyBody}>
                  {rotationStatus === "dormant"
                    ? "Invite members to begin building the plan."
                    : "Cycles will appear here once the plan starts."}
                </Text>
              </View>
            </View>
          }
        />
      </SafeAreaView>

      <CustomBottomSheet
        ref={settingsSheetRef}
        title="Plan settings"
        snapPoints={["85%"]}
      >
        <RotationPlanSettings closeBottomSheet={closeSettings} />
      </CustomBottomSheet>
    </View>
  );
}

/* ─────────────── Small components ─────────────── */

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Icon size={12} color={CLAY.inkSoft} strokeWidth={2.4} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function PrimaryAction({
  label,
  icon: Icon,
  color,
  onPress,
}: {
  label: string;
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  color: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.primaryAction, { backgroundColor: color }]}>
        <Text style={styles.primaryActionText} numberOfLines={1}>
          {label}
        </Text>
        <Icon size={18} color="#FFFFFF" strokeWidth={2.4} />
      </View>
    </TouchableOpacity>
  );
}

function StatBlock({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View style={styles.statBlock}>
      <Text
        style={[
          styles.statValue,
          { color: highlight ? ACCENT.greenDeep : CLAY.ink },
        ]}
      >
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

/* ─────────────── Styles ─────────────── */

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CLAY.canvas },
  safe: { flex: 1 },
  listContent: { paddingBottom: 40 },

  backRow: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.sm },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },

  titleBlock: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.md,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    color: CLAY.inkFaint,
    letterSpacing: 1.4,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: "900",
    color: CLAY.ink,
    letterSpacing: -1,
    marginTop: 4,
    lineHeight: 34,
  },
  bellWrap: { position: "relative" },
  bellBody: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },

  /* Summary card — flat */
  summaryWrap: {
    marginHorizontal: SPACING.xl,
    marginTop: SPACING.sm,
  },
  summaryCard: {
    padding: SPACING.lg,
    borderRadius: RADIUS.xl,
    gap: SPACING.md,
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  summaryTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: {
    fontSize: TYPE.caption,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: CLAY.inkSoft,
  },
  cycleCount: {
    fontSize: TYPE.label,
    fontWeight: "700",
    color: CLAY.inkSoft,
  },
  summaryBody: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.lg,
  },
  ringWrap: {
    width: 118,
    height: 118,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryDetails: { flex: 1, gap: SPACING.sm },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  detailLabel: {
    fontSize: TYPE.caption,
    fontWeight: "800",
    color: CLAY.inkFaint,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  detailValue: {
    flex: 1,
    fontSize: TYPE.label,
    fontWeight: "700",
    color: CLAY.ink,
    textAlign: "right",
  },
  description: {
    fontSize: 12.5,
    color: CLAY.inkSoft,
    lineHeight: 18,
    fontWeight: "500",
  },

  actionRow: {
    flexDirection: "row",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.lg,
  },
  primaryAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingVertical: 15,
    borderRadius: RADIUS.lg,
  },
  primaryActionText: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.1,
  },
  settingsBtn: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },

  /* Progress — flat */
  progressWrap: {
    marginHorizontal: SPACING.xl,
    marginTop: SPACING.lg,
  },
  progressCard: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    gap: SPACING.md,
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: CLAY.sunken,
    overflow: "hidden",
  },
  progressBarFill: { height: "100%", borderRadius: 3 },
  progressStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statBlock: { flex: 1, alignItems: "center", gap: 2 },
  statValue: {
    fontSize: TYPE.h3,
    fontWeight: "800",
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: CLAY.inkFaint,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },

  sectionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.xxl,
    marginBottom: SPACING.md,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: CLAY.inkSoft,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  sectionCount: {
    fontSize: TYPE.label,
    fontWeight: "600",
    color: CLAY.inkFaint,
  },

  listRowWrap: { paddingHorizontal: SPACING.xl },

  /* Member row — flat card */
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md + 2,
    borderRadius: RADIUS.lg,
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarSmall: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontSize: 14, fontWeight: "700", color: CLAY.ink },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: {
    fontSize: 11.5,
    color: CLAY.inkSoft,
    fontWeight: "500",
  },
  metaTextAccent: { fontSize: 11.5, fontWeight: "800", color: ACCENT.navy },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: CLAY.inkFaint,
    opacity: 0.6,
  },
  rowAction: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: ACCENT.redSoft,
  },
  rowActionText: {
    color: ACCENT.red,
    fontSize: 11,
    fontWeight: "800",
  },

  /* Cycle card — flat */
  cycleCard: {
    borderRadius: RADIUS.lg,
    overflow: "hidden",
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  cycleHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md + 2,
  },
  cycleLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  cycleIndex: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CLAY.sunken,
  },
  cycleIndexText: {
    fontSize: 13,
    fontWeight: "800",
    color: CLAY.inkSoft,
  },
  cycleTitle: { fontSize: 13.5, fontWeight: "700", color: CLAY.ink },
  cycleStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  cycleStatusText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  chevronBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  cycleEvents: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    gap: 6,
  },
  cycleEvent: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    backgroundColor: CLAY.sunken,
  },
  eventName: { flex: 1, fontSize: 12.5, fontWeight: "600", color: CLAY.ink },
  eventAmount: {
    fontSize: 12,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  eventStatusDot: { width: 6, height: 6, borderRadius: 3 },

  /* Empty — flat */
  emptyWrap: {
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.md,
  },
  emptyCard: {
    padding: SPACING.xl,
    borderRadius: RADIUS.lg,
    alignItems: "center",
    gap: 6,
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  emptyTitle: { fontSize: 14, fontWeight: "800", color: CLAY.ink },
  emptyBody: {
    fontSize: 12.5,
    color: CLAY.inkSoft,
    textAlign: "center",
    lineHeight: 18,
    fontWeight: "500",
  },
});
