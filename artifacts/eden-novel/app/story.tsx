import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  View, FlatList, StyleSheet, TouchableOpacity, TextInput, Text, Platform
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useColors } from "@/hooks/useColors";
import { useNovel } from "@/contexts/NovelContext";
import { useStory } from "@/contexts/StoryContext";
import { ChatBubble } from "@/components/ChatBubble";
import { ChoiceButtons } from "@/components/ChoiceButtons";
import { TypingIndicator } from "@/components/TypingIndicator";
import { LevelUpOverlay } from "@/components/LevelUpOverlay";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

export default function StoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { activeNovel, worldState } = useNovel();
  const {
    bubbles, interactionMode, choices, isGenerating, pilotMode,
    pendingLevelUp, currentLocation,
    submitAction, submitChoice, togglePilot, dismissLevelUp, initializeStory, askEden,
  } = useStory();

  const [customInput, setCustomInput] = useState("");
  const [initialized, setInitialized] = useState(false);
  const [showEden, setShowEden] = useState(false);
  const [edenQuestion, setEdenQuestion] = useState("");
  const [edenAnswer, setEdenAnswer] = useState("");
  const [edenLoading, setEdenLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (activeNovel && !initialized) {
      setInitialized(true);
      initializeStory(activeNovel, worldState).then(() => {
        submitAction(activeNovel.seed || "Begin the story.");
      });
    }
  }, [activeNovel, initialized]);

  const handleSend = useCallback(() => {
    if (!customInput.trim() || isGenerating) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    submitChoice(customInput.trim());
    setCustomInput("");
  }, [customInput, isGenerating, submitChoice]);

  const handleAskEden = useCallback(async () => {
    if (!edenQuestion.trim()) return;
    setEdenLoading(true);
    const answer = await askEden(edenQuestion.trim());
    setEdenAnswer(answer);
    setEdenLoading(false);
  }, [edenQuestion, askEden]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (!activeNovel) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={[styles.noNovel, { color: colors.mutedForeground }]}>No active novel</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPad }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Feather name="chevron-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>
            {activeNovel.title}
          </Text>
          <Text style={[styles.headerSub, { color: colors.gold }]}>{currentLocation}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.headerBtn, pilotMode && { backgroundColor: colors.goldDim, borderRadius: 8 }]}
            onPress={() => { togglePilot(); Haptics.selectionAsync(); }}
          >
            <Feather name={pilotMode ? "radio" : "play-circle"} size={22} color={pilotMode ? colors.gold : colors.mutedForeground} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={() => setShowEden(true)}>
            <Feather name="help-circle" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn} onPress={() => router.push("/panels")}>
            <Feather name="menu" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }} keyboardVerticalOffset={0}>
        {/* Chat area - inverted FlatList */}
        <FlatList
          ref={flatListRef}
          data={[...bubbles].reverse()}
          keyExtractor={(item) => item.id}
          inverted
          style={styles.chatList}
          contentContainerStyle={{ paddingVertical: 12 }}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={isGenerating ? <TypingIndicator /> : null}
          renderItem={({ item, index }) => (
            <ChatBubble bubble={item} index={index} />
          )}
        />

        {/* Interaction Area */}
        <View style={[styles.inputArea, { borderTopColor: colors.border, paddingBottom: botPad + 8 }]}>
          {interactionMode === "decision" && choices.length > 0 && !isGenerating && (
            <ChoiceButtons choices={choices} onChoice={submitChoice} disabled={isGenerating} />
          )}

          {interactionMode === "roleplay" && (
            <View style={styles.roleplayRow}>
              <TextInput
                style={[styles.roleplayInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.surface2 }]}
                value={customInput}
                onChangeText={setCustomInput}
                placeholder="What do you do?"
                placeholderTextColor={colors.mutedForeground}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                style={[styles.sendBtn, { backgroundColor: colors.gold }, (!customInput.trim() || isGenerating) && { opacity: 0.4 }]}
                onPress={handleSend}
                disabled={!customInput.trim() || isGenerating}
              >
                <Feather name="send" size={18} color={colors.background} />
              </TouchableOpacity>
            </View>
          )}

          {interactionMode === "cinematic" && !isGenerating && (
            <TouchableOpacity
              style={[styles.tapContinue, { borderColor: colors.border }]}
              onPress={() => submitAction("Continue.")}
              activeOpacity={0.7}
            >
              <Text style={[styles.tapContinueText, { color: colors.mutedForeground }]}>Tap to continue</Text>
              <Feather name="chevrons-right" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Level Up Overlay */}
      {pendingLevelUp && (
        <LevelUpOverlay event={pendingLevelUp} onDismiss={dismissLevelUp} />
      )}

      {/* Ask Eden Modal */}
      {showEden && (
        <View style={[styles.edenOverlay, { backgroundColor: "rgba(0,0,0,0.8)" }]}>
          <View style={[styles.edenPanel, { backgroundColor: colors.surface1, borderColor: colors.border }]}>
            <View style={styles.edenHeader}>
              <Text style={[styles.edenTitle, { color: colors.gold }]}>Ask Eden</Text>
              <TouchableOpacity onPress={() => { setShowEden(false); setEdenAnswer(""); setEdenQuestion(""); }}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.edenDesc, { color: colors.mutedForeground }]}>
              Eden knows the story. Ask anything about characters, events, or the world.
            </Text>
            <TextInput
              style={[styles.edenInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.surface2 }]}
              value={edenQuestion}
              onChangeText={setEdenQuestion}
              placeholder="What happened to...?"
              placeholderTextColor={colors.mutedForeground}
              multiline
            />
            <TouchableOpacity
              style={[styles.edenBtn, { backgroundColor: colors.gold }, edenLoading && { opacity: 0.6 }]}
              onPress={handleAskEden}
              disabled={edenLoading}
            >
              <Text style={[styles.edenBtnText, { color: colors.background }]}>
                {edenLoading ? "Thinking..." : "Ask"}
              </Text>
            </TouchableOpacity>
            {edenAnswer ? (
              <View style={[styles.edenAnswer, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                <Text style={[styles.edenAnswerText, { color: colors.foreground }]}>{edenAnswer}</Text>
              </View>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  noNovel: { fontSize: 16, fontFamily: "Inter_400Regular" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 4,
  },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  headerSub: { fontSize: 11, fontFamily: "Inter_400Regular", letterSpacing: 0.5 },
  headerActions: { flexDirection: "row" },
  chatList: { flex: 1 },
  inputArea: { borderTopWidth: 1, paddingTop: 8 },
  roleplayRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: "flex-end",
  },
  roleplayInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    maxHeight: 100,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  tapContinue: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    gap: 6,
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 4,
  },
  tapContinueText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  edenOverlay: {
    position: "absolute",
    top: 0, bottom: 0, left: 0, right: 0,
    justifyContent: "center",
    padding: 20,
  },
  edenPanel: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  edenHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  edenTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  edenDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  edenInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 70,
    textAlignVertical: "top",
  },
  edenBtn: { borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  edenBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  edenAnswer: { borderRadius: 12, borderWidth: 1, padding: 14 },
  edenAnswerText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 22 },
});
