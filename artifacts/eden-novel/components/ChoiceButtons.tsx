import React, { useRef, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Animated, ScrollView } from "react-native";
import { useColors } from "@/hooks/useColors";
import * as Haptics from "expo-haptics";

interface ChoiceButtonsProps {
  choices: string[];
  onChoice: (choice: string) => void;
  disabled?: boolean;
}

export function ChoiceButtons({ choices, onChoice, disabled }: ChoiceButtonsProps) {
  const colors = useColors();
  const slideAnim = useRef(new Animated.Value(60)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  }, []);

  const handlePress = (choice: string) => {
    if (disabled) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onChoice(choice);
  };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {choices.map((choice, i) => (
          <TouchableOpacity
            key={i}
            style={[
              styles.button,
              { backgroundColor: colors.surface2, borderColor: colors.border },
              i === choices.length - 1 && { borderColor: colors.goldDim },
            ]}
            onPress={() => handlePress(choice)}
            disabled={disabled}
            activeOpacity={0.7}
          >
            <View style={[styles.choiceNumber, { backgroundColor: colors.accent }]}>
              <Text style={[styles.numberText, { color: colors.gold }]}>
                {i === choices.length - 1 ? "✦" : `${i + 1}`}
              </Text>
            </View>
            <Text style={[
              styles.choiceText,
              { color: i === choices.length - 1 ? colors.gold : colors.foreground }
            ]}>
              {choice}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    maxHeight: 240,
  },
  divider: {
    height: 1,
    marginHorizontal: 16,
    marginBottom: 10,
  },
  scroll: {
    paddingHorizontal: 14,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
    gap: 12,
  },
  choiceNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  numberText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  choiceText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 20,
  },
});
