import { useCallback, useMemo, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Layers,
  MessageCircle,
  PiggyBank,
  Plus,
  RefreshCcw,
  Users2,
  Wallet2,
} from "lucide-react-native";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";

import GroupTakeActionSection from "@/components/myGroups/groupTakeActionSection";
import { GroupAvatar } from "@/components/myGroups/GroupAvatar";
import { useGroupMemberDetail } from "@/hooks/custom/useGroupMemberDetail";
import { useGroupRealtime } from "@/hooks/useGroupRealTime";
import { useMemberData } from "@/hooks/useMemberData";
import { useGetMemberGroups } from "@/hooks/Usegetmembergroups";
import { useGetGroupMemberRotationPlans } from "@/hooks/useGetGroupMemberRotationPlans";
import { useSavingsStorage } from "@/store/useSavingsStorage";
import { useTabBarBottomInset } from "@/lib/layout/tabBar";

/* ------------------------------------------------------------------ */
/*  Design tokens — identical to groups/index.tsx                     */
/* ------------------------------------------------------------------ */

const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  huge: 40,
} as const;
const RADIUS = { sm: 10, md: 14, lg: 20, xl: 26 } as const;

const CLAY = {
  canvas: "#F5F7FA",
  surface: "#FFFFFF",
  sunken: "#EDF1F7",
  ink: "#1E293B",
  inkSoft: "#64748B",
  inkFaint: "#94A3B8",
  skeleton: "#E2E8F0",
} as const;

const ACCENT = {
  green: "#3E9B62",
  greenSoft: "#DBEFE1",
  red: "#CF6B6B",
  redSoft: "#FAE3E3",
  navy: "#4B6FA6",
  navySoft: "#E1E9F5",
  amber: "#C08A3E",
  amberSoft: "#F7EAD8",
} as const;

const TABLE_ACCENT = ACCENT.amber;
const TABLE_SOFT = ACCENT.amberSoft;

/* ------------------------------------------------------------------ */
/*  Clay primitive — flat card                                        */
/* ------------------------------------------------------------------ */

function Clay({
  children,
  color = CLAY.surface,
  radius = RADIUS.lg,
  style,
  bodyStyle,
}: {
  children: ReactNode;
  color?: string;
  radius?: number;
  highlight?: string;
  shade?: string;
  depth?: number;
  style?: StyleProp<ViewStyle>;
  bodyStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          backgroundColor: color,
          borderRadius: radius,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: "rgba(100, 116, 139, 0.14)",
        },
        style,
      ]}
    >
      <View style={[{ borderRadius: radius }, bodyStyle]}>{children}</View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Tab config                                                        */
/* ------------------------------------------------------------------ */

type TabKey = "overview" | "plans";

const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "plans", label: "Plans" },
];

/* ------------------------------------------------------------------ */
/*  Sub-components                                                    */
/* ------------------------------------------------------------------ */

type PlanCardProps = {
  accent: string;
  accentSoft: string;
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  label: string;
  status?: string;
  onPress: () => void;
  disabled?: boolean;
};

function PlanCard({
  accent,
  accentSoft,
  icon: Icon,
  label,
  status,
  onPress,
  disabled = false,
}: PlanCardProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Clay bodyStyle={[styles.planCard, disabled && styles.planCardDisabled]}>
        <View style={[styles.planIcon, { backgroundColor: accentSoft }]}>
          <Icon size={22} color={accent} strokeWidth={2.4} />
        </View>
        <Text style={styles.planLabel} numberOfLines={1}>
          {label}
        </Text>
        {status ? (
          <View style={[styles.statusPill, { backgroundColor: accentSoft }]}>
            <Text
              style={[styles.statusText, { color: accent }]}
              numberOfLines={1}
            >
              {status}
            </Text>
          </View>
        ) : null}
        <ChevronRight size={18} color={CLAY.inkFaint} strokeWidth={2.2} />
      </Clay>
    </TouchableOpacity>
  );
}

type QuickLinkProps = {
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  label: string;
  onPress: () => void;
};

function QuickLink({ icon: Icon, label, onPress }: QuickLinkProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ flex: 1 }}
    >
      <Clay bodyStyle={styles.quickTile}>
        <View style={styles.quickIconWrap}>
          <Icon size={18} color={ACCENT.navy} strokeWidth={2.2} />
        </View>
        <Text style={styles.quickLabel}>{label}</Text>
      </Clay>
    </TouchableOpacity>
  );
}

function StatCell({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.statCell}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SummaryCard({
  rotationCount,
  savingsCount,
  memberCount,
}: {
  rotationCount: number;
  savingsCount: number;
  memberCount: number;
}) {
  return (
    <Clay style={styles.summaryWrap} bodyStyle={styles.summaryBody}>
      <StatCell
        value={rotationCount}
        label={rotationCount === 1 ? "Rotation" : "Rotations"}
      />
      <View style={styles.summaryDivider} />
      <StatCell value={savingsCount} label="Savings" />
      <View style={styles.summaryDivider} />
      <StatCell value={memberCount} label="Members" />
    </Clay>
  );
}

/* ─── Identity — avatar + enlarged group name ────────────────────── */

function IdentitySection({
  groupName,
  groupId,
  memberRole,
  memberCount,
}: {
  groupName?: string;
  groupId?: string;
  memberRole?: string;
  memberCount: number;
}) {
  return (
    <View style={styles.identityBlock}>
      <Text style={styles.eyebrow}>YOUR GROUP</Text>

      <View style={styles.identityRow}>
        <GroupAvatar
          name={groupName ?? "Group"}
          seed={groupId ?? "group"}
          size={56}
        />

        <View style={styles.identityText}>
          <Text style={styles.groupName} numberOfLines={2}>
            {groupName ?? "Group"}
          </Text>
          <View style={styles.metaRow}>
            <Users2 size={13} color={CLAY.inkSoft} strokeWidth={2.2} />
            <Text style={styles.metaText}>
              {memberCount} {memberCount === 1 ? "member" : "members"}
            </Text>
            {memberRole ? (
              <>
                <View style={styles.metaDot} />
                <Text style={[styles.metaText, styles.metaRole]}>
                  {memberRole}
                </Text>
              </>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

function SectionHeader({
  title,
  count,
  hint,
  accent = ACCENT.navy,
}: {
  title: string;
  count?: number;
  hint?: string;
  accent?: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionTitleRow}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {count !== undefined && count > 0 ? (
            <View
              style={[
                styles.sectionCountPill,
                { backgroundColor: `${accent}22` },
              ]}
            >
              <Text style={[styles.sectionCountText, { color: accent }]}>
                {count}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen                                                            */
/* ------------------------------------------------------------------ */

export default function GroupHomeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ group_id: string }>();
  const tabBarInset = useTabBarBottomInset();

  const { data: member, refetch, isRefetching } = useMemberData();
  const { data: groupMemberDetail } = useGroupMemberDetail(
    params.group_id,
    member?.id
  );
  useGroupRealtime(groupMemberDetail?.id);

  const { groups: myGroups, refetch: refetchGroups } = useGetMemberGroups();
  const { data: rotationPlans, refetch: refetchRotations } =
    useGetGroupMemberRotationPlans(groupMemberDetail?.id);

  const savingsPlans = useSavingsStorage((s) => s.plans);

  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const currentGroup = useMemo(
    () => myGroups?.find((g: any) => g.group_id === params.group_id),
    [myGroups, params.group_id]
  );

  const memberCount: number = currentGroup?.number_of_members ?? 0;
  const rotationCount: number = rotationPlans?.length ?? 0;

  const activeRotations = useMemo(
    () =>
      (rotationPlans ?? []).filter((p: any) => p.rotation_status === "active"),
    [rotationPlans]
  );

  const savingsCount: number = useMemo(
    () => savingsPlans.filter((p) => p.group_id === params.group_id).length,
    [savingsPlans, params.group_id]
  );

  const isAdmin = useMemo(() => {
    const role = groupMemberDetail?.member_role;
    return role === "admin" || role === "chairperson" || role === "treasurer";
  }, [groupMemberDetail?.member_role]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/groups");
  }, [router]);

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetch(), refetchGroups(), refetchRotations()]);
  }, [refetch, refetchGroups, refetchRotations]);

  const goTo = useCallback(
    (
      pathname: string,
      extraParams: Record<string, string | undefined> = {}
    ) => {
      router.push({
        pathname: pathname as never,
        params: { group_id: params.group_id, ...extraParams },
      });
    },
    [router, params.group_id]
  );

  const rotationStatusLabel =
    rotationCount > 0 ? `${activeRotations.length} active` : "Not started";

  const savingsStatusLabel =
    savingsCount > 0
      ? `${savingsCount} plan${savingsCount === 1 ? "" : "s"}`
      : "Not started";

  return (
    <View style={styles.root}>
      <StatusBar style="dark" translucent backgroundColor="transparent" />
      <LinearGradient
        colors={["#E8F5E9", "#F5F7FA"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.5 }}
        style={StyleSheet.absoluteFillObject}
      />

      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: tabBarInset + 110 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={handleRefresh}
              tintColor={ACCENT.green}
              colors={[ACCENT.green]}
            />
          }
        >
          {/* Back row */}
          <View style={styles.headerRow}>
            <TouchableOpacity
              onPress={handleBack}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={8}
            >
              <View style={styles.backBtn}>
                <ChevronLeft size={22} color={CLAY.ink} strokeWidth={2.6} />
              </View>
            </TouchableOpacity>
          </View>

          {/* 1. Identity — avatar + enlarged group name */}
          <IdentitySection
            groupName={groupMemberDetail?.group_name}
            groupId={params.group_id}
            memberRole={groupMemberDetail?.member_role}
            memberCount={memberCount}
          />

          {/* 2. Quick links */}
          <View style={styles.quickRow}>
            <QuickLink
              icon={Wallet2}
              label="Wallet"
              onPress={() => goTo("/(tabs)/groups/group/wallet")}
            />
            <QuickLink
              icon={Users2}
              label="Members"
              onPress={() =>
                goTo("/(tabs)/groups/group/members", {
                  groupName: groupMemberDetail?.group_name,
                })
              }
            />
          </View>

          {/* 3. Action items */}
          <SectionHeader
            title="Action items"
            hint="Pending invites and payouts that need your response"
            accent={ACCENT.green}
          />

          {groupMemberDetail?.id ? (
            <View style={styles.actionSectionWrap}>
              <GroupTakeActionSection group_member_id={groupMemberDetail.id} />
            </View>
          ) : null}

          {/* 4. Tab bar */}
          <View style={styles.tabBarWrap}>
            <View style={styles.tabBar}>
              {TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    onPress={() => setActiveTab(tab.key)}
                    activeOpacity={0.85}
                    style={styles.tabButton}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={`${tab.label} tab`}
                  >
                    <View
                      style={[styles.tabPill, isActive && styles.tabPillActive]}
                    >
                      <Text
                        style={[
                          styles.tabText,
                          isActive && styles.tabTextActive,
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 5. Tab content */}

          {/* Overview tab */}
          {activeTab === "overview" && (
            <>
              <SummaryCard
                rotationCount={rotationCount}
                savingsCount={savingsCount}
                memberCount={memberCount}
              />

              <SectionHeader title="Recent activity" />
              <View style={styles.emptyWrap}>
                <View style={styles.emptyBlock}>
                  <View style={styles.emptyIcon}>
                    <Activity size={22} color={ACCENT.navy} strokeWidth={2.2} />
                  </View>
                  <Text style={styles.emptyTitle}>Nothing to show yet</Text>
                  <Text style={styles.emptyBody}>
                    Group contributions, plan updates and member activity will
                    appear here as they happen.
                  </Text>
                </View>
              </View>
            </>
          )}

          {/* Plans tab */}
          {activeTab === "plans" && (
            <>
              <SectionHeader
                title="Plan types"
                hint="Choose what you'd like to view or manage for this group"
                accent={ACCENT.green}
              />
              <View style={styles.planList}>
                <PlanCard
                  accent={ACCENT.green}
                  accentSoft={ACCENT.greenSoft}
                  icon={RefreshCcw}
                  label="Rotation"
                  status={rotationStatusLabel}
                  onPress={() =>
                    goTo("/(tabs)/groups/group/plans/rotation/myRotations", {
                      group_member_id: groupMemberDetail?.id,
                      member_role: groupMemberDetail?.member_role,
                    })
                  }
                />

                <PlanCard
                  accent={ACCENT.navy}
                  accentSoft={ACCENT.navySoft}
                  icon={PiggyBank}
                  label="Savings"
                  status={savingsStatusLabel}
                  onPress={() =>
                    goTo("/(tabs)/groups/group/plans/savings/mySavings", {
                      group_member_id: groupMemberDetail?.id,
                      member_role: groupMemberDetail?.member_role,
                    })
                  }
                />

                <PlanCard
                  accent={TABLE_ACCENT}
                  accentSoft={TABLE_SOFT}
                  icon={Layers}
                  label="Table Banking"
                  status="Coming soon"
                  onPress={() => {}}
                  disabled
                />

                {isAdmin ? (
                  <TouchableOpacity
                    onPress={() => goTo("/(tabs)/groups/group/plans/picker")}
                    activeOpacity={0.9}
                    accessibilityRole="button"
                    accessibilityLabel="Create a new plan"
                    style={styles.createPlanWrap}
                  >
                    <View style={styles.createPlanBody}>
                      <View style={styles.createPlanIcon}>
                        <Plus size={16} color="#FFFFFF" strokeWidth={3} />
                      </View>
                      <Text style={styles.createPlanText}>
                        Create a new plan
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : null}
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Chat FAB */}
      <TouchableOpacity
        onPress={() => goTo("/(tabs)/groups/group/chat")}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Open group chat"
        style={[styles.chatFab, { bottom: tabBarInset + SPACING.md }]}
      >
        <MessageCircle size={24} color="#fff" strokeWidth={2.4} />
      </TouchableOpacity>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Styles                                                            */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CLAY.canvas },
  safe: { flex: 1 },
  scroll: { flex: 1 },

  /* Back row */
  headerRow: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(100, 116, 139, 0.14)",
  },

  /* Identity — avatar + enlarged group name */
  identityBlock: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    color: CLAY.inkFaint,
    letterSpacing: 1.5,
    marginBottom: SPACING.sm,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.lg,
  },
  identityText: { flex: 1 },
  groupName: {
    fontSize: 30,
    fontWeight: "900",
    color: CLAY.ink,
    letterSpacing: -0.9,
    lineHeight: 36,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.xs + 2,
    marginTop: SPACING.xs + 2,
  },
  metaText: {
    fontSize: 13,
    fontWeight: "600",
    color: CLAY.inkSoft,
  },
  metaRole: { color: ACCENT.navy, fontWeight: "800" },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: CLAY.inkFaint,
    opacity: 0.8,
    marginHorizontal: 2,
  },

  /* Quick links */
  quickRow: {
    flexDirection: "row",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.md,
  },
  quickTile: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
  },
  quickIconWrap: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    backgroundColor: CLAY.sunken,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: CLAY.ink,
    letterSpacing: -0.1,
  },

  /* Section header */
  sectionHeader: {
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.xxl,
    marginBottom: SPACING.sm,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: CLAY.ink,
    letterSpacing: -0.3,
  },
  sectionCountPill: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  sectionCountText: { fontSize: 12, fontWeight: "700" },
  sectionHint: {
    fontSize: 13,
    color: CLAY.inkSoft,
    marginTop: 2,
    fontWeight: "500",
  },

  /* Action section wrapper */
  actionSectionWrap: {
    paddingHorizontal: SPACING.xl,
  },

  /* Tab bar */
  tabBarWrap: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.md,
  },
  tabBar: {
    flexDirection: "row",
    padding: 4,
    backgroundColor: CLAY.sunken,
    borderRadius: RADIUS.md,
    gap: 4,
  },
  tabButton: { flex: 1 },
  tabPill: {
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  tabPillActive: {
    backgroundColor: CLAY.surface,
    shadowColor: "rgba(0,0,0,0.08)",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 3,
    elevation: 1,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "700",
    color: CLAY.inkSoft,
    letterSpacing: -0.1,
  },
  tabTextActive: { color: CLAY.ink, fontWeight: "800" },

  /* Summary card */
  summaryWrap: {
    marginHorizontal: SPACING.xl,
    marginTop: SPACING.sm,
  },
  summaryBody: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
  },
  statCell: { flex: 1, alignItems: "center", gap: 2 },
  statValue: {
    fontSize: 22,
    fontWeight: "800",
    color: CLAY.ink,
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: CLAY.inkSoft,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(100, 116, 139, 0.14)",
  },

  /* Empty state */
  emptyWrap: { paddingHorizontal: SPACING.xl },
  emptyBlock: {
    alignItems: "center",
    paddingVertical: SPACING.xxl,
    gap: 6,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: ACCENT.navySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.xs,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: CLAY.ink,
    textAlign: "center",
  },
  emptyBody: {
    fontSize: 13,
    color: CLAY.inkSoft,
    textAlign: "center",
    lineHeight: 19,
    maxWidth: 260,
    fontWeight: "500",
  },

  /* Plan cards */
  planList: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
    gap: SPACING.sm,
  },
  planCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
  },
  planCardDisabled: { opacity: 0.6 },
  planIcon: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  planLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: CLAY.ink,
    letterSpacing: -0.2,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    maxWidth: 130,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

  /* Create plan CTA */
  createPlanWrap: { marginTop: SPACING.sm },
  createPlanBody: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md,
    backgroundColor: ACCENT.navy,
  },
  createPlanIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  createPlanText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.1,
  },

  /* Chat FAB */
  chatFab: {
    position: "absolute",
    right: SPACING.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: ACCENT.navy,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: ACCENT.navy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
    zIndex: 10,
  },
});
