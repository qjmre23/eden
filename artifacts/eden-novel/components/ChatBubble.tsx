import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { StoryBubble } from "@/contexts/StoryContext";

interface ChatBubbleProps {
  bubble: StoryBubble;
  index: number;
}

export function ChatBubble({ bubble, index }: ChatBubbleProps) {
  const colors = useColors();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 250, delay: 0, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 250, delay: 0, useNativeDriver: true }),
    ]).start();
  }, []);

  if (bubble.type === "narrator") {
    return (
      <Animated.View style={[styles.narratorWrapper, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <View style={[styles.narratorBar, { backgroundColor: colors.narratorBg, borderLeftColor: colors.gold }]}>
          <Text style={[styles.narratorText, { color: colors.mutedForeground }]}>{bubble.text}</Text>
        </View>
      </Animated.View>
    );
  }

  const isPlayer = bubble.speakerUid === "player";
  const bubbleColor = bubble.characterColor ?? colors.bubbleNPC;

  return (
    <Animated.View style={[
      styles.bubbleRow,
      isPlayer && styles.bubbleRowPlayer,
      { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
    ]}>
      {!isPlayer && (
        <View style={[styles.avatar, { backgroundColor: bubbleColor, borderColor: colors.border }]}>
          <Text style={styles.avatarLetter}>
            {(bubble.characterName ?? "?")[0].toUpperCase()}
          </Text>
        </View>
      )}
      <View style={styles.bubbleColumn}>
        {bubble.characterName && !isPlayer && (
          <Text style={[styles.characterName, { color: colors.gold }]}>
            {bubble.characterName}
          </Text>
        )}
        <View style={[
          styles.bubble,
          { backgroundColor: isPlayer ? colors.bubbleMC : bubbleColor, borderColor: colors.border }
        ]}>
          <Text style={[
            styles.bubbleText,
            { color: colors.foreground },
            bubble.style === "italic" && styles.italic,
            bubble.style === "whisper" && styles.whisper,
            bubble.style === "thought" && styles.italic,
            bubble.style === "bold" && styles.bold,
          ]}>
            {bubble.style === "whisper" ? `"${bubble.text}"` : bubble.text}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  narratorWrapper: {
    marginVertical: 6,
    marginHorizontal: 16,
  },
  narratorBar: {
    borderLeftWidth: 3,
    paddingLeft: 12,
    paddingVertical: 8,
    paddingRight: 8,
    borderRadius: 4,
  },
  narratorText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    fontStyle: "italic",
    lineHeight: 20,
  },
  bubbleRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginVertical: 5,
    marginHorizontal: 14,
    gap: 8,
  },
  bubbleRowPlayer: {
    flexDirection: "row-reverse",
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    flexShrink: 0,
  },
  avatarLetter: {
    color: "#C8A96E",
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  bubbleColumn: {
    maxWidth: "78%",
    gap: 3,
  },
  characterName: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
    marginLeft: 2,
  },
  bubble: {
    borderRadius: 14,
    borderTopLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
  },
  bubbleText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  italic: { fontStyle: "italic" },
  whisper: { fontStyle: "italic", opacity: 0.75, fontSize: 13 },
  bold: { fontFamily: "Inter_700Bold" },
});
