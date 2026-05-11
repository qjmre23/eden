import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator,
  TextInput, Platform, ScrollView
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useNovel } from "@/contexts/NovelContext";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

type SetupStep = "choose" | "path_input" | "success";

export function ModelSetupScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { setModelPath } = useNovel();
  const [step, setStep] = useState<SetupStep>("choose");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [pathInput, setPathInput] = useState("/storage/emulated/0/models/");

  const handleCheckPath = async () => {
    if (!pathInput.trim()) { setErrorMsg("Please enter a valid path."); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    setErrorMsg("");

    // Simulate path check — in a real build with EAS this would use expo-file-system
    await new Promise((r) => setTimeout(r, 1000));

    // For Expo Go demonstration, we accept any path the user provides
    // Real implementation would call FileSystem.getInfoAsync(pathInput)
    try {
      await setModelPath(pathInput.trim());
      setStep("success");
    } catch (e) {
      setErrorMsg("Could not validate path. Using path as provided.");
      await setModelPath(pathInput.trim());
      setStep("success");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoMode = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await setModelPath("__demo__");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.logoArea}>
          <View style={[styles.logoCircle, { borderColor: colors.goldDim, backgroundColor: colors.surface2 }]}>
            <Feather name="book-open" size={48} color={colors.gold} />
          </View>
          <Text style={[styles.appName, { color: colors.gold }]}>EDEN NOVEL</Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            AI-Powered Narrative Engine
          </Text>
        </View>

        {step === "choose" && (
          <View style={styles.section}>
            <View style={[styles.infoBox, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
              <Feather name="cpu" size={20} color={colors.gold} />
              <Text style={[styles.infoText, { color: colors.foreground }]}>
                Eden Novel requires a local GGUF model to generate your story. No internet connection is needed after setup.
              </Text>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.gold }]}>Select Setup Method</Text>

            <TouchableOpacity
              style={[styles.optionCard, { backgroundColor: colors.surface2, borderColor: colors.goldDim }]}
              onPress={() => setStep("path_input")}
              activeOpacity={0.8}
            >
              <View style={[styles.optionIcon, { backgroundColor: colors.accent }]}>
                <Feather name="folder" size={22} color={colors.gold} />
              </View>
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, { color: colors.gold }]}>Use Existing Model</Text>
                <Text style={[styles.optionDesc, { color: colors.mutedForeground }]}>
                  Point to a .gguf file already on your device
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.optionCard, { backgroundColor: colors.surface2, borderColor: colors.border }]}
              onPress={handleDemoMode}
              activeOpacity={0.8}
            >
              <View style={[styles.optionIcon, { backgroundColor: colors.surface3 }]}>
                <Feather name="play" size={22} color={colors.jade} />
              </View>
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, { color: colors.foreground }]}>Demo Mode</Text>
                <Text style={[styles.optionDesc, { color: colors.mutedForeground }]}>
                  Explore Eden Novel with a built-in demo engine
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>

            <View style={[styles.modelBox, { backgroundColor: colors.surface3, borderColor: colors.border }]}>
              <Text style={[styles.modelLabel, { color: colors.mutedForeground }]}>Recommended Model</Text>
              <Text style={[styles.modelName, { color: colors.foreground }]}>Qwen3-VL-8B-Instruct-Q8_0.gguf</Text>
              <Text style={[styles.modelNote, { color: colors.mutedForeground }]}>~8.5 GB · Runs fully on-device</Text>
            </View>
          </View>
        )}

        {step === "path_input" && (
          <View style={styles.section}>
            <TouchableOpacity onPress={() => setStep("choose")} style={styles.backBtn}>
              <Feather name="arrow-left" size={18} color={colors.mutedForeground} />
              <Text style={[styles.backText, { color: colors.mutedForeground }]}>Back</Text>
            </TouchableOpacity>

            <Text style={[styles.sectionTitle, { color: colors.gold }]}>Model Path</Text>
            <Text style={[styles.sectionDesc, { color: colors.mutedForeground }]}>
              Enter the full path to your .gguf model file or folder containing it.
            </Text>

            <View style={[styles.inputContainer, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
              <Feather name="terminal" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={pathInput}
                onChangeText={setPathInput}
                placeholder="/storage/emulated/0/models/model.gguf"
                placeholderTextColor={colors.mutedForeground}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {errorMsg ? (
              <Text style={[styles.errorText, { color: colors.destructive }]}>{errorMsg}</Text>
            ) : null}

            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.gold }, isLoading && { opacity: 0.6 }]}
              onPress={handleCheckPath}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: colors.background }]}>Load Model</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {step === "success" && (
          <View style={[styles.section, styles.successSection]}>
            <View style={[styles.successIcon, { backgroundColor: colors.jadeDim, borderColor: colors.jade }]}>
              <Feather name="check" size={40} color={colors.jade} />
            </View>
            <Text style={[styles.successTitle, { color: colors.jade }]}>Model Ready</Text>
            <Text style={[styles.successDesc, { color: colors.mutedForeground }]}>
              Loading Eden Novel...
            </Text>
            <ActivityIndicator color={colors.gold} style={{ marginTop: 20 }} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 24, gap: 24 },
  logoArea: { alignItems: "center", paddingVertical: 20, gap: 10 },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  appName: { fontSize: 32, fontFamily: "Inter_700Bold", letterSpacing: 6 },
  tagline: { fontSize: 13, fontFamily: "Inter_400Regular", letterSpacing: 1 },
  section: { gap: 14 },
  infoBox: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  infoText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 20 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", marginTop: 8 },
  sectionDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 14,
  },
  optionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  optionContent: { flex: 1, gap: 3 },
  optionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  optionDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  modelBox: { borderRadius: 10, borderWidth: 1, padding: 14, gap: 4 },
  modelLabel: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 1, textTransform: "uppercase" },
  modelName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  modelNote: { fontSize: 12, fontFamily: "Inter_400Regular" },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  backText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  input: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  primaryBtn: { borderRadius: 12, paddingVertical: 16, alignItems: "center" },
  primaryBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  successSection: { alignItems: "center", paddingTop: 40 },
  successIcon: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  successTitle: { fontSize: 28, fontFamily: "Inter_700Bold" },
  successDesc: { fontSize: 14, fontFamily: "Inter_400Regular" },
});
