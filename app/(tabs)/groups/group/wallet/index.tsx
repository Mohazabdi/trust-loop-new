import AccountsSection from "@/components/myWallet/home/userAccountsSection";
import RecentActivity from "@/components/myWallet/home/recentActivity";
import GroupFinanceSection from "@/components/myGroups/groupFinanceSection";
import { useUserWallet } from "@/hooks/useUserWallet";
import { useWalletAccounts } from "@/hooks/useWalletAccounts";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AlertCircle, ChevronLeft, RotateCcw } from "lucide-react-native";
import { useCallback, useState } from "react";
import type { ReactNode } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { toast } from "sonner-native";

import { useTabBarBottomInset } from "@/lib/layout/tabBar";

/* ------------------------------------------------------------------ */
/*  Design tokens — matched to groups tab                             */
/* ------------------------------------------------------------------ */

const SPACING = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
const RADIUS = { sm: 10, md: 14, lg: 20, xl: 26 } as const;

const CLAY = {
  canvas: "#F5F7FA",
  surface: "#FFFFFF",
  sunken: "#EDF1F7",
  ink: "#1E293B",
  inkSoft: "#64748B",
  inkFaint: "#94A3B8",
  hairline: "rgba(100, 116, 139, 0.14)",
} as const;

const ACCENT = {
  green: "#3E9B62",
  greenSoft: "#DBEFE1",
  red: "#CF6B6B",
  redSoft: "#FAE3E3",
  navy: "#4B6FA6",
  navySoft: "#E1E9F5",
} as const;

/* ------------------------------------------------------------------ */
/*  Section header                                                    */
/* ------------------------------------------------------------------ */

function SectionHeader({
  title,
  trailing,
}: {
  title: string;
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {trailing}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Screen                                                            */
/* ------------------------------------------------------------------ */

export default function GroupWalletScreen() {
  const params = useLocalSearchParams<{ group_id: string }>();
  const router = useRouter();
  const tabBarInset = useTabBarBottomInset();

  const {
    data: wallet,
    isLoading: walletLoading,
    error: walletError,
    refetch: walletRefetch,
  } = useUserWallet(params.group_id);

  const {
    data: accounts,
    isLoading: accountsLoading,
    error: accountsError,
    refetch: accountsRefetch,
  } = useWalletAccounts(wallet?.wallet_id);

  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([walletRefetch(), accountsRefetch()]);
      toast("Wallet up to date", {
        position: "top-center",
        icon: <RotateCcw size={20} color={ACCENT.green} />,
      });
    } finally {
      setRefreshing(false);
    }
  }, [walletRefetch, accountsRefetch]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/groups");
  }, [router]);

  // "See all" refreshes and confirms data is current — full activity page is not yet built
  const handleSeeAllActivity = useCallback(() => {
    handleRefresh();
  }, [handleRefresh]);

  const accountBalances = accounts?.map((a) => a.available_balance) ?? [];
  const accountHoldBalances = accounts?.map((a) => a.hold_balance) ?? [];
  const accountCurrentBalances = accounts?.map((a) => a.current_balance) ?? [];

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
              refreshing={refreshing || walletLoading || accountsLoading}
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

          {/* Intro — large, matches group index header */}
          <View style={styles.intro}>
            <Text style={styles.eyebrow}>GROUP WALLET</Text>
            <Text style={styles.title} numberOfLines={2}>
              {wallet?.wallet_name ?? "Group Wallet"}
            </Text>
            <Text style={styles.sub}>
              Balances, accounts and recent activity for this group's shared
              wallet.
            </Text>
          </View>

          {/* Error */}
          {walletError ? (
            <View style={styles.errorWrap}>
              <View style={styles.errorCard}>
                <AlertCircle size={22} color={ACCENT.red} strokeWidth={2.4} />
                <Text style={styles.errorText}>
                  {typeof walletError === "string"
                    ? walletError
                    : "Couldn't load the wallet. Pull down to retry."}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Balance hero */}
          <View style={styles.heroWrap}>
            <GroupFinanceSection
              balances={accountBalances}
              currency_symbol={accounts?.[0]?.currency_symbol ?? "ksh"}
              currency_code={accounts?.[0]?.currency_code ?? "KES"}
              walletColor={accounts?.[0]?.color_tag ?? "#406825"}
              onRefresh={handleRefresh}
              wallet_name={wallet?.wallet_name ?? "Group Wallet"}
              group_id={params.group_id}
            />
          </View>

          {/* Accounts */}
          <SectionHeader title="Accounts" />
          <AccountsSection
            accounts={accounts ?? []}
            isLoading={accountsLoading}
            error={accountsError}
          />

          {/* Recent activity */}
          <SectionHeader
            title="Recent activity"
            trailing={
              <TouchableOpacity
                hitSlop={8}
                onPress={handleSeeAllActivity}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Refresh activity"
              >
                <Text style={styles.link}>See all</Text>
              </TouchableOpacity>
            }
          />
          <RecentActivity
            entity_id={params.group_id}
            available_balances={accountBalances}
            hold_balances={accountHoldBalances}
            current_balances={accountCurrentBalances}
            wallet_number={wallet?.wallet_number ?? "Group Wallet"}
            wallet_name={wallet?.wallet_name ?? "Group Wallet"}
            currency_symbol={accounts?.[0]?.currency_symbol ?? "ksh"}
            currency_code={accounts?.[0]?.currency_code ?? "KES"}
            currency_name={accounts?.[0]?.currency_name ?? "Kenyan Shilling"}
          />
        </ScrollView>
      </SafeAreaView>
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
    borderColor: CLAY.hairline,
  },

  /* Intro — enlarged to match group index */
  intro: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    gap: 4,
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
    marginTop: 6,
  },
  sub: {
    fontSize: 13,
    color: CLAY.inkSoft,
    lineHeight: 19,
    fontWeight: "500",
    marginTop: 6,
    maxWidth: 340,
  },

  /* Error */
  errorWrap: { paddingHorizontal: SPACING.xl, marginTop: SPACING.lg },
  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    padding: SPACING.lg,
    borderRadius: 16,
    backgroundColor: ACCENT.redSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(207, 107, 107, 0.30)",
  },
  errorText: {
    flex: 1,
    color: ACCENT.red,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },

  /* Hero */
  heroWrap: { marginHorizontal: SPACING.xl, marginTop: SPACING.lg },

  /* Section header */
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.xl,
    marginTop: SPACING.xxl,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: CLAY.ink,
    letterSpacing: -0.3,
  },
  link: { fontSize: 12, fontWeight: "800", color: ACCENT.navy },
});
