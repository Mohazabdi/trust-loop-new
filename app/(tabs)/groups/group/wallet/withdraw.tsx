import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, Info } from "lucide-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  amber: "#C08A3E",
  amberSoft: "#F7EAD8",
} as const;

/* ------------------------------------------------------------------ */
/*  Screen                                                            */
/* ------------------------------------------------------------------ */

export default function GroupWithdrawScreen() {
  const router = useRouter();
  const { group_id } = useLocalSearchParams<{ group_id?: string }>();
  const tabBarInset = useTabBarBottomInset();

  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/groups");
  };

  const handleSubmit = () => {
    toast("Withdrawal flow coming soon", {
      position: "top-center",
      icon: <Info size={18} color={ACCENT.amber} />,
    });
  };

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
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={{ paddingBottom: tabBarInset + 110 }}
            keyboardShouldPersistTaps="handled"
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

            {/* Intro */}
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>WITHDRAWAL</Text>
              <Text style={styles.title}>Withdraw from group</Text>
              <Text style={styles.sub}>
                Request a withdrawal from the group wallet. Requests are
                reviewed by the group admin before funds are released.
              </Text>
            </View>

            {/* Info banner */}
            <View style={styles.infoWrap}>
              <View style={styles.infoBanner}>
                <Info size={18} color={ACCENT.amber} strokeWidth={2.4} />
                <Text style={styles.infoBannerText}>
                  This flow is not yet connected to the backend. Fields below
                  are ready — submission is disabled until the withdrawal RPC is
                  wired.
                </Text>
              </View>
            </View>

            {/* Form */}
            <View style={styles.formWrap}>
              <Text style={styles.fieldLabel}>Amount (KES)</Text>
              <TextInput
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={CLAY.inkFaint}
                value={amount}
                onChangeText={setAmount}
                style={styles.input}
              />

              <Text style={[styles.fieldLabel, { marginTop: SPACING.lg }]}>
                Reason
              </Text>
              <TextInput
                multiline
                numberOfLines={4}
                placeholder="e.g. Emergency medical fund for a member"
                placeholderTextColor={CLAY.inkFaint}
                value={reason}
                onChangeText={setReason}
                style={[styles.input, styles.textarea]}
                textAlignVertical="top"
              />

              <TouchableOpacity
                onPress={handleSubmit}
                activeOpacity={0.85}
                style={{ marginTop: SPACING.xxl }}
              >
                <View
                  style={[styles.primaryBtn, { backgroundColor: CLAY.sunken }]}
                >
                  <Text
                    style={[styles.primaryBtnText, { color: CLAY.inkFaint }]}
                  >
                    Submit request (coming soon)
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            <Text style={styles.footerNote}>
              Group ID: {group_id ?? "unknown"}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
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

  /* Intro */
  intro: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, gap: 4 },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    color: CLAY.inkFaint,
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: CLAY.ink,
    letterSpacing: -0.8,
    marginTop: 4,
  },
  sub: {
    fontSize: 13,
    color: CLAY.inkSoft,
    lineHeight: 19,
    fontWeight: "500",
    marginTop: 6,
    maxWidth: 340,
  },

  /* Info banner */
  infoWrap: { paddingHorizontal: SPACING.xl, marginTop: SPACING.lg },
  infoBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: ACCENT.amberSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(192, 138, 62, 0.30)",
  },
  infoBannerText: {
    flex: 1,
    color: ACCENT.amber,
    fontSize: 12.5,
    fontWeight: "600",
    lineHeight: 17,
  },

  /* Form */
  formWrap: { paddingHorizontal: SPACING.xl, marginTop: SPACING.xl },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: CLAY.inkSoft,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: SPACING.sm,
  },
  input: {
    backgroundColor: CLAY.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: CLAY.hairline,
    borderRadius: RADIUS.md,
    padding: 14,
    fontSize: 14.5,
    color: CLAY.ink,
    fontWeight: "600",
  },
  textarea: { minHeight: 100 },

  primaryBtn: {
    paddingVertical: 15,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontSize: 15, fontWeight: "800", letterSpacing: -0.2 },

  footerNote: {
    textAlign: "center",
    fontSize: 11,
    color: CLAY.inkFaint,
    marginTop: SPACING.xl,
    paddingHorizontal: SPACING.xl,
    fontWeight: "500",
  },
});
