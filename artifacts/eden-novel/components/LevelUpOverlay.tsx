import React, { useRef, useEffect, useState } from "react";
import {
  View, Text, StyleSheet, Modal, TouchableOpacity, Animated, ScrollView
} from "react-native";
import { useColors } from "@/hooks/useColors";
import { useNovel } from "@/contexts/NovelContext";
import { GENRE_MAP } from "@/constants/genres";
import { RARITY_COLORS } from "@/constants/bubbleColors";
import type { LevelUpEvent } from "@/contexts/StoryContext";
import * as Haptics from "expo-haptics";

interface LevelUpOverlayProps {
  event: LevelUpEvent;
  onDismiss: () => void;
}

export function LevelUpOverlay({ event, onDismiss }: LevelUpOverlayProps) {
  const colors = useColors();
  const { activeNovel, progression, updateProgression } = useNovel();
  const [remainingPoints, setRemainingPoints] = useState(event.bonusChoices);
  const [allocations, setAllocations] = useState<Record<string, number>>({});

  const overlayFade = useRef(new Animated.Value(0)).current;
  const titleSlide = useRef(new Animated.Value(-40)).current;
  const titleScale = useRef(new Animated.Value(0.5)).current;
  const contentFade = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.sequence([
      Animated.timing(overlayFade, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.parallel([
        Animated.spring(titleSlide, { toValue: 0, tension: 80, friction: 8, useNativeDriver: true }),
        Animated.spring(titleScale, { toValue: 1, tension: 80, friction: 8, useNativeDriver: true }),
      ]),
      Animated.timing(contentFade, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.5, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const genreDef = activeNovel ? GENRE_MAP[activeNovel.genre] : null;

  const allocate = (stat: string, delta: number) => {
    const current = allocations[stat] ?? 0;
    const newVal = current + delta;
    if (newVal < 0) return;
    if (delta > 0 && remainingPoints <= 0) return;
    Haptics.selectionAsync();
    setAllocations((prev) => ({ ...prev, [stat]: newVal }));
    setRemainingPoints((prev) => prev - delta);
  };

  const confirm = async () => {
    if (!progression || !activeNovel) { onDismiss(); return; }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const newStats = { ...progression.stats };
    for (const [k, v] of Object.entries(event.statIncreases)) {
      newStats[k] = (newStats[k] ?? 0) + v;
    }
    for (const [k, v] of Object.entries(allocations)) {
      newStats[k] = (newStats[k] ?? 0) + v;
    }
    await updateProgression({
      ...progression,
      level: progression.level + 1,
      rank: event.rankAfter || progression.rank,
      xp: 0,
      xpToNext: Math.floor(progression.xpToNext * 1.4),
      stats: newStats,
      unspentPoints: 0,
    });
    onDismiss();
  };

  return (
    <Modal transparent animationType="none" visible>
      <Animated.View style={[styles.overlay, { opacity: overlayFade }]}>
        <View style={styles.content}>
          <Animated.View style={[
            styles.titleContainer,
            { transform: [{ translateY: titleSlide }, { scale: titleScale }], opacity: glowAnim }
          ]}>
            <Text style={[styles.levelUpText, { color: colors.gold }]}>LEVEL UP</Text>
          </Animated.View>

          <Animated.View style={[styles.rankContainer, { opacity: contentFade }]}>
            <Text style={[styles.rankLabel, { color: colors.mutedForeground }]}>Rank Achieved</Text>
            <Text style={[styles.rankText, { color: colors.gold }]}>{event.rankAfter}</Text>
            {event.rankBefore && (
              <Text style={[styles.rankBefore, { color: colors.mutedForeground }]}>
                {event.rankBefore} → {event.rankAfter}
              </Text>
            )}
          </Animated.View>

          <Animated.View style={{ opacity: contentFade, flex: 1 }}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {Object.entries(event.statIncreases).map(([key, delta]) => (
                <View key={key} style={[styles.statRow, { borderColor: colors.border }]}>
                  <Text style={[styles.statLabel, { color: colors.foreground }]}>
                    {key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                  </Text>
                  <Text style={[styles.statDelta, { color: colors.jade }]}>+{delta}</Text>
                </View>
              ))}

              {remainingPoints > 0 && genreDef && (
                <View style={[styles.allocSection, { borderColor: colors.goldDim }]}>
                  <Text style={[styles.allocTitle, { color: colors.gold }]}>
                    Allocate Points: {remainingPoints} remaining
                  </Text>
                  {genreDef.stats.map((stat) => (
                    <View key={stat.key} style={styles.allocRow}>
                      <Text style={[styles.allocLabel, { color: colors.foreground }]}>{stat.label}</Text>
                      <View style={styles.allocControls}>
                        <TouchableOpacity
                          style={[styles.allocBtn, { backgroundColor: colors.surface3, borderColor: colors.border }]}
                          onPress={() => allocate(stat.key, -1)}
                        >
                          <Text style={[styles.allocBtnText, { color: colors.foreground }]}>−</Text>
                        </TouchableOpacity>
                        <Text style={[styles.allocValue, { color: colors.gold }]}>
                          {allocations[stat.key] ?? 0}
                        </Text>
                        <TouchableOpacity
                          style={[styles.allocBtn, { backgroundColor: colors.surface3, borderColor: colors.border }]}
                          onPress={() => allocate(stat.key, 1)}
                        >
                          <Text style={[styles.allocBtnText, { color: colors.foreground }]}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {event.unlockedSkill && (
                <View style={[styles.skillBox, { backgroundColor: colors.purpleDim, borderColor: colors.purple }]}>
                  <Text style={[styles.skillLabel, { color: colors.mutedForeground }]}>Skill Unlocked</Text>
                  <Text style={[styles.skillName, { color: colors.purple }]}>{event.unlockedSkill}</Text>
                </View>
              )}
            </ScrollView>
          </Animated.View>

          <Animated.View style={{ opacity: contentFade }}>
            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: colors.gold }]}
              onPress={confirm}
            >
              <Text style={[styles.confirmText, { color: colors.background }]}>Confirm</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  content: {
    width: "100%",
    maxWidth: 400,
    maxHeight: "85%",
    gap: 16,
  },
  titleContainer: {
    alignItems: "center",
    paddingVertical: 8,
  },
  levelUpText: {
    fontSize: 42,
    fontFamily: "Inter_700Bold",
    letterSpacing: 8,
    textShadowColor: "#C8A96E",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  rankContainer: {
    alignItems: "center",
    gap: 4,
  },
  rankLabel: { fontSize: 12, fontFamily: "Inter_500Medium", letterSpacing: 2, textTransform: "uppercase" },
  rankText: { fontSize: 28, fontFamily: "Inter_700Bold" },
  rankBefore: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  statLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  statDelta: { fontSize: 16, fontFamily: "Inter_700Bold" },
  allocSection: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    gap: 10,
  },
  allocTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  allocRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  allocLabel: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  allocControls: { flexDirection: "row", alignItems: "center", gap: 10 },
  allocBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  allocBtnText: { fontSize: 18, fontFamily: "Inter_700Bold" },
  allocValue: { fontSize: 16, fontFamily: "Inter_700Bold", minWidth: 24, textAlign: "center" },
  skillBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    alignItems: "center",
  },
  skillLabel: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 2, textTransform: "uppercase" },
  skillName: { fontSize: 20, fontFamily: "Inter_700Bold", marginTop: 4 },
  confirmBtn: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  confirmText: { fontSize: 16, fontFamily: "Inter_700Bold", letterSpacing: 1 },
});
