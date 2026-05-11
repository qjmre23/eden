import React from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { Redirect } from "expo-router";
import { useNovel } from "@/contexts/NovelContext";
import { ModelSetupScreen } from "@/components/ModelSetupScreen";
import { useColors } from "@/hooks/useColors";

export default function IndexScreen() {
  const { modelLoaded, isLoading } = useNovel();
  const colors = useColors();

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  if (!modelLoaded) {
    return <ModelSetupScreen />;
  }

  return <Redirect href="/novels" />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
