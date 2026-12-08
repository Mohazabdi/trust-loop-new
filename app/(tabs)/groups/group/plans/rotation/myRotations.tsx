import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import {
  BellIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCcw,
  Search,
  X,
} from "lucide-react-native";

import { useGetGroupMemberRotationPlans } from "@/hooks/useGetGroupMemberRotationPlans";
import { useGetRotationProgress } from "@/hooks/useGetRotationProgress";
import { useGroupMemberDetail } from "@/hooks/custom/useGroupMemberDetail";
import { useMemberData } from "@/hooks/useMemberData";
import { useGlobalStorage } from "@/store/useGlobalStorage";
import { useGroupStorage } from "@/store/useGroupStorage";
import { useTabBarBottomInset } from "@/lib/layout/tabBar";

/* ─── Tokens — matched to groups tab ────────────────────────────── */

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
  red: "#CF6B6B",
  redSoft: "#FAE3E3",
  navy: "#4B6FA6",
  navySoft: "#E1E9F5",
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
  h1: 28,
} as const;

const STATUS_COLORS = {
  active: ACCENT.green,
  dormant: ACCENT.neutral,
  completed: ACCENT.navy,
  deleted: ACCENT.red,
} as const;

const STATUS_SOFT: Record<keyof typeof STATUS_COLORS, string> = {
  active: ACCENT.greenSoft,
  dormant: ACCENT.neutralSoft,
  completed: ACCENT.navySoft,
  deleted: ACCENT.redSoft,
};

type StatusKey = keyof typeof STATUS_COLORS;
type FilterKey = "all" | Exclude<StatusKey, "deleted">;

/* ─── Screen ─────────────────────────────────────────────────────── */

export default function MyRotationsScreen() {
  const router = useRouter();
  const tabBarInset = useTabBarBottomInset();
  const { setIsNotificationOpen } = useGlobalStorage();
  const { groupMemberId: storedGroupMemberId } = useGroupStorage();
  const params = useLocalSearchParams<{
    group_member_id: string;
    group_id: string;
    member_role: string;
  }>();

  const { data: member } = useMemberData();
  const { data: groupMemberDetail } = useGroupMemberDetail(
    params.group_id,
    member?.id
  );

  const resolvedGroupMemberId =
    params.group_member_id ||
    storedGroupMemberId ||
    groupMemberDetail?.id ||
    undefined;
  const resolvedGroupId = params.group_id;

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [refreshing, setRefreshing] = useState(false);

  const {
    data: rotations,
    refetch,
    isRefetching,
    isLoading: queryLoading,
    isError,
    error,
  } = useGetGroupMemberRotationPlans(resolvedGroupMemberId);

  const isAdmin = params.member_role === "admin";

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/groups");
  }, [router]);

  const handleNotifications = useCallback(
    () => setIsNotificationOpen(true),
    [setIsNotificationOpen]
  );

  const handleCreate = useCallback(() => {
    if (!resolvedGroupMemberId || !resolvedGroupId) return;
    router.push({
      pathname: "/(tabs)/groups/group/plans/rotation/create",
      params: {
        group_member_id: resolvedGroupMemberId,
        group_id: resolvedGroupId,
      },
    });
  }, [router, resolvedGroupMemberId, resolvedGroupId]);

  const handleOpenRotation = useCallback(
    (rotation: any) => {
      if (!resolvedGroupMemberId) return;
      router.push({
        pathname: "/(tabs)/groups/group/plans/rotation",
        params: {
          plan_id: rotation.rotation_plan_id,
          group_member_id: resolvedGroupMemberId,
        },
      });
    },
    [router, resolvedGroupMemberId]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const allRotations = useMemo(() => {
    const list = rotations ?? [];
    return list.filter((r: any) => r.rotation_status !== "deleted");
  }, [rotations]);

  const counts = useMemo(
    () => ({
      total: allRotations.length,
      active: allRotations.filter((r: any) => r.rotation_status === "active")
        .length,
      dormant: allRotations.filter((r: any) => r.rotation_status === "dormant")
        .length,
      completed: allRotations.filter(
        (r: any) => r.rotation_status === "completed"
      ).length,
    }),
    [allRotations]
  );

  const filteredRotations = useMemo(() => {
    let list = allRotations;
    if (filter !== "all")
      list = list.filter((r: any) => r.rotation_status === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (r: any) =>
          r.rotation_name?.toLowerCase().includes(q) ||
          r.rotation_description?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allRotations, filter, search]);

  const grouped = useMemo(() => {
    const byStatus: Record<string, any[]> = {};
    for (const r of filteredRotations) {
      const raw = r.rotation_status;
      const key: StatusKey =
        raw === "active" || raw === "dormant" || raw === "completed"
          ? raw
          : "dormant";
      (byStatus[key] ??= []).push(r);
    }
    return byStatus;
  }, [filteredRotations]);

  const sectionOrder: StatusKey[] = ["active", "dormant", "completed"];

  /* ─── FilterChip — flat pill ──────────────────────────────────── */

  const FilterChip = ({
    label,
    value,
    count,
  }: {
    label: string;
    value: FilterKey;
    count?: number;
  }) => {
    const selected = filter === value;
    return (
      <TouchableOpacity onPress={() => setFilter(value)} activeOpacity={0.85}>
        <View
          style={[
            styles.chip,
            selected && {
              backgroundColor: ACCENT.green,
              borderColor: ACCENT.green,
            },
          ]}
        >
          <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
            {label}
          </Text>
          {count !== undefined && count > 0 ? (
            <View
              style={[styles.chipCount, selected && styles.chipCountSelected]}
            >
              <Text
                style={[
                  styles.chipCountText,
                  selected && styles.chipCountTextSelected,
                ]}
              >
                {count}
              </Text>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  /* ─── RotationCard — flat ─────────────────────────────────────── */

  const RotationCard = ({ rotation }: { rotation: any }) => {
    const rawStatus = rotation.rotation_status;
    const status: StatusKey =
      rawStatus === "active" ||
      rawStatus === "dormant" ||
      rawStatus === "completed"
        ? rawStatus
        : "dormant";
    const statusColor = STATUS_COLORS[status];
    const statusSoft = STATUS_SOFT[status];

    const { data: progress } = useGetRotationProgress(
      rotation.rotation_plan_id
    );
    const pct = Math.round(progress?.progress_percentage ?? 0);

    let contextLine = "";
    if (status === "dormant") contextLine = "Waiting for members to join";
    else if (status === "completed") contextLine = "Cycle finished";
    else contextLine = `${pct}% complete`;

    return (
      <TouchableOpacity
        onPress={() => handleOpenRotation(rotation)}
        activeOpacity={0.85}
      >
        <View style={styles.card}>
          <View style={styles.cardTopRow}>
            <View style={[styles.typeBadge, { backgroundColor: statusSoft }]}>
              <RefreshCcw size={11} color={statusColor} strokeWidth={2.6} />
              <Text style={[styles.typeBadgeText, { color: statusColor }]}>
                Rotation
              </Text>
            </View>
            <View style={styles.statusGroup}>
              <View
                style={[styles.statusDot, { backgroundColor: statusColor }]}
              />
              <Text style={styles.statusText}>{status}</Text>
            </View>
          </View>

          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {rotation.rotation_name ?? "Untitled rotation"}
            </Text>
            <ChevronRight size={16} color={CLAY.inkFaint} strokeWidth={2.4} />
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(Math.max(pct, 0), 100)}%`,
                  backgroundColor: statusColor,
                },
              ]}
            />
          </View>

          <View style={styles.cardFooterRow}>
            <Text style={styles.cardContext}>{contextLine}</Text>
            {rotation.amount_collectable ? (
              <Text style={styles.cardAmount}>
                {rotation.currency_code ?? "KES"} {rotation.amount_collectable}
              </Text>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  /* ─── Empty state — flat ──────────────────────────────────────── */

  const EmptyState = () => (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyCard}>
        <View style={styles.emptyIcon}>
          <RefreshCcw size={26} color={ACCENT.navy} strokeWidth={1.8} />
        </View>
        <Text style={styles.emptyTitle}>
          {search || filter !== "all"
            ? "Nothing matches your filter"
            : "No rotations yet"}
        </Text>
        <Text style={styles.emptyBody}>
          {search || filter !== "all"
            ? "Try a different search or clear the filter."
            : isAdmin
            ? "Create your first rotation to start a merry-go-round with your group."
            : "Your admin hasn't started a rotation yet. Check back soon."}
        </Text>
        {isAdmin && !search && filter === "all" ? (
          <TouchableOpacity
            onPress={handleCreate}
            activeOpacity={0.85}
            style={{ marginTop: SPACING.md }}
          >
            <View style={styles.emptyCta}>
              <Plus size={16} color="#fff" strokeWidth={2.6} />
              <Text style={styles.emptyCtaText}>Create rotation</Text>
            </View>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );

  /* ─── Error state — flat ──────────────────────────────────────── */

  const ErrorState = () => (
    <View style={styles.errorWrap}>
      <View style={styles.errorCard}>
        <Text style={styles.errorTitle}>Couldn't load rotations</Text>
        <Text style={styles.errorBody}>
          {error instanceof Error ? error.message : String(error)}
        </Text>
        <TouchableOpacity
          onPress={() => refetch()}
          activeOpacity={0.85}
          style={{ marginTop: SPACING.sm }}
        >
          <View style={styles.errorRetry}>
            <Text style={styles.errorRetryText}>Retry</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );

  const isLoading =
    !!resolvedGroupMemberId && (queryLoading || (!rotations && !isError));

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
          contentContainerStyle={{ paddingBottom: tabBarInset + 110 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing || isRefetching}
              onRefresh={handleRefresh}
              tintColor={ACCENT.green}
              colors={[ACCENT.green]}
            />
          }
        >
          {/* Back row */}
          <View style={styles.backRow}>
            <TouchableOpacity
              onPress={handleBack}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Back"
              hitSlop={8}
            >
              <View style={styles.backBtn}>
                <ChevronLeft size={22} color={CLAY.ink} strokeWidth={2.6} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.eyebrow}>MERRY-GO-ROUND</Text>
              <Text style={styles.title}>Your rotations</Text>
              {counts.total > 0 ? (
                <Text style={styles.subtitle}>
                  {counts.total} {counts.total === 1 ? "rotation" : "rotations"}
                  {counts.active > 0 ? ` · ${counts.active} active` : ""}
                </Text>
              ) : null}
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

          {/* Create action */}
          {isAdmin ? (
            <View style={styles.createWrap}>
              <TouchableOpacity
                onPress={handleCreate}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Create rotation plan"
              >
                <View style={styles.createBtn}>
                  <Plus size={16} color="#fff" strokeWidth={2.6} />
                  <Text style={styles.createBtnText}>Create rotation</Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Search */}
          <View style={styles.searchWrap}>
            <Search size={16} color={CLAY.inkSoft} strokeWidth={2.4} />
            <TextInput
              inputMode="text"
              value={search}
              onChangeText={setSearch}
              placeholder="Find a rotation"
              placeholderTextColor={CLAY.inkFaint}
              style={styles.searchInput}
            />
            {search.length > 0 ? (
              <TouchableOpacity onPress={() => setSearch("")} hitSlop={8}>
                <X size={15} color={CLAY.inkSoft} strokeWidth={2.4} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <FilterChip label="All" value="all" count={counts.total} />
            <FilterChip label="Active" value="active" count={counts.active} />
            <FilterChip
              label="Dormant"
              value="dormant"
              count={counts.dormant}
            />
            <FilterChip
              label="Completed"
              value="completed"
              count={counts.completed}
            />
          </ScrollView>

          {/* Content */}
          {isError ? (
            <ErrorState />
          ) : isLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator color={ACCENT.green} />
            </View>
          ) : filteredRotations.length === 0 ? (
            <EmptyState />
          ) : (
            sectionOrder.map((statusKey) => {
              const items = grouped[statusKey];
              if (!items || items.length === 0) return null;
              return (
                <View key={statusKey} style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionHeaderLeft}>
                      <View
                        style={[
                          styles.sectionDot,
                          { backgroundColor: STATUS_COLORS[statusKey] },
                        ]}
                      />
                      <Text style={styles.sectionTitle}>
                        {statusKey.charAt(0).toUpperCase() + statusKey.slice(1)}
                      </Text>
                    </View>
                    <Text style={styles.sectionCount}>{items.length}</Text>
                  </View>
                  <View style={{ gap: SPACING.sm }}>
                    {items.map((rotation) => (
                      <RotationCard
                        key={rotation.rotation_plan_id}
                        rotation={rotation}
                      />
                    ))}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

/* ─── Styles ─────────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CLAY.canvas },
  safe: { flex: 1 },
  scroll: { flex: 1 },

  /* Back row */
  backRow: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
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

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    color: CLAY.inkFaint,
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 32,
    fontWeight: "900",
    color: CLAY.ink,
    letterSpacing: -1,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: "500",
    color: CLAY.inkSoft,
    marginTop: 2,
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

  /* Create action */
  createWrap: { paddingHorizontal: SPACING.xl, marginTop: SPACING.xs },
  createBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: SPACING.md + 2,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: ACCENT.green,
  },
  createBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.1,
  },

  /* Search */
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: SPACING.xl,
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.md + 2,
    height: 48,
    borderRadius: RADIUS.md,
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  searchInput: {
    flex: 1,
    color: CLAY.ink,
    fontSize: 14.5,
    fontWeight: "600",
  },

  /* Filter chips — flat pill */
  chipsRow: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.xl,
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  chipText: { fontSize: 12.5, fontWeight: "700", color: CLAY.inkSoft },
  chipTextSelected: { color: "#FFFFFF", fontWeight: "800" },
  chipCount: {
    minWidth: 20,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    backgroundColor: CLAY.sunken,
    alignItems: "center",
    justifyContent: "center",
  },
  chipCountSelected: { backgroundColor: "rgba(255,255,255,0.25)" },
  chipCountText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: CLAY.inkSoft,
  },
  chipCountTextSelected: { color: "#FFFFFF" },

  /* Sections */
  section: { marginTop: SPACING.lg, paddingHorizontal: SPACING.xl },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  sectionDot: { width: 8, height: 8, borderRadius: 4 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: CLAY.inkSoft,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: "800",
    color: CLAY.inkFaint,
  },

  /* Rotation card — flat */
  card: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    gap: SPACING.sm,
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  typeBadgeText: {
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  statusGroup: { flexDirection: "row", alignItems: "center", gap: 5 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
    color: CLAY.inkFaint,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: CLAY.ink,
    letterSpacing: -0.3,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: CLAY.sunken,
    overflow: "hidden",
    marginTop: SPACING.xs,
  },
  progressFill: { height: "100%", borderRadius: 3 },
  cardFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.xs,
  },
  cardContext: {
    fontSize: 11.5,
    color: CLAY.inkSoft,
    fontWeight: "600",
    letterSpacing: 0.1,
  },
  cardAmount: {
    fontSize: 12,
    color: CLAY.ink,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },

  /* Loading */
  loadingWrap: { paddingVertical: 60, alignItems: "center" },

  /* Empty */
  emptyWrap: { marginTop: SPACING.xxl, paddingHorizontal: SPACING.xl },
  emptyCard: {
    padding: SPACING.xxl,
    borderRadius: RADIUS.xl,
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.sm,
    backgroundColor: ACCENT.navySoft,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    color: CLAY.ink,
    textAlign: "center",
    letterSpacing: -0.2,
  },
  emptyBody: {
    fontSize: 12.5,
    color: CLAY.inkSoft,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: SPACING.md,
    fontWeight: "500",
  },
  emptyCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: ACCENT.green,
  },
  emptyCtaText: { fontSize: 13, fontWeight: "800", color: "#FFFFFF" },

  /* Error */
  errorWrap: { paddingHorizontal: SPACING.xl, paddingVertical: 60 },
  errorCard: {
    backgroundColor: ACCENT.redSoft,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: "center",
    gap: SPACING.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(207, 107, 107, 0.30)",
  },
  errorTitle: {
    color: ACCENT.red,
    fontWeight: "800",
    fontSize: 14,
  },
  errorBody: {
    color: CLAY.ink,
    textAlign: "center",
    fontSize: 12,
    paddingHorizontal: SPACING.md,
    lineHeight: 18,
  },
  errorRetry: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: ACCENT.green,
  },
  errorRetryText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
});
