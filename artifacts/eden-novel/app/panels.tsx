import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList, Platform
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useNovel } from "@/contexts/NovelContext";
import { GENRE_MAP } from "@/constants/genres";
import { RARITY_COLORS } from "@/constants/bubbleColors";
import { Feather } from "@expo/vector-icons";

type Tab = "characters" | "status" | "world" | "skills" | "chapters";

export default function PanelsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { activeNovel, characters, progression, worldState } = useNovel();
  const [activeTab, setActiveTab] = useState<Tab>("characters");

  const genreDef = activeNovel ? GENRE_MAP[activeNovel.genre] : null;
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const TABS: { id: Tab; icon: string; label: string }[] = [
    { id: "characters", icon: "users", label: "Characters" },
    { id: "status", icon: "activity", label: "Status" },
    { id: "world", icon: "globe", label: "World" },
    { id: "skills", icon: "zap", label: "Skills" },
    { id: "chapters", icon: "book", label: "Chapters" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPad }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="chevron-left" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.gold }]}>
          {activeNovel?.title ?? "Novel"}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tab bar */}
      <View style={[styles.tabBar, { borderBottomColor: colors.border, backgroundColor: colors.surface1 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[
                styles.tab,
                activeTab === tab.id && { borderBottomColor: colors.gold, borderBottomWidth: 2 }
              ]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Feather name={tab.icon as any} size={16} color={activeTab === tab.id ? colors.gold : colors.mutedForeground} />
              <Text style={[styles.tabLabel, { color: activeTab === tab.id ? colors.gold : colors.mutedForeground }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={[styles.content, { paddingBottom: botPad + 20 }]}>
        {/* CHARACTERS */}
        {activeTab === "characters" && (
          characters.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="users" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                Characters will appear here as the story unfolds.
              </Text>
            </View>
          ) : (
            characters.map((char) => (
              <View key={char.id} style={[styles.charCard, { backgroundColor: colors.surface2, borderColor: colors.border, borderLeftColor: char.bubbleColor || colors.gold }]}>
                <View style={[styles.charAvatar, { backgroundColor: char.bubbleColor || colors.surface3, borderColor: colors.border }]}>
                  <Text style={[styles.charAvatarLetter, { color: colors.gold }]}>
                    {char.name[0]?.toUpperCase() ?? "?"}
                  </Text>
                </View>
                <View style={styles.charInfo}>
                  <Text style={[styles.charName, { color: colors.foreground }]}>{char.name}</Text>
                  <Text style={[styles.charRole, { color: colors.gold }]}>{char.role}</Text>
                  <Text style={[styles.charDetail, { color: colors.mutedForeground }]}>
                    {char.affiliation} · {char.status}
                  </Text>
                  {char.traits.length > 0 && (
                    <View style={styles.traitRow}>
                      {char.traits.slice(0, 3).map((t, i) => (
                        <View key={i} style={[styles.trait, { backgroundColor: colors.surface3, borderColor: colors.border }]}>
                          <Text style={[styles.traitText, { color: colors.mutedForeground }]}>{t}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            ))
          )
        )}

        {/* STATUS */}
        {activeTab === "status" && progression && (
          <View style={styles.section}>
            <View style={[styles.rankBanner, { backgroundColor: colors.surface2, borderColor: colors.goldDim }]}>
              <Text style={[styles.rankLabel, { color: colors.mutedForeground }]}>Current Rank</Text>
              <Text style={[styles.rankValue, { color: colors.gold }]}>{progression.rank}</Text>
              <Text style={[styles.levelLabel, { color: colors.mutedForeground }]}>Level {progression.level}</Text>
              <View style={[styles.xpBar, { backgroundColor: colors.border }]}>
                <View style={[styles.xpFill, {
                  backgroundColor: colors.gold,
                  width: `${Math.min(100, Math.round((progression.xp / progression.xpToNext) * 100))}%` as any
                }]} />
              </View>
              <Text style={[styles.xpText, { color: colors.mutedForeground }]}>
                {progression.xp} / {progression.xpToNext} XP
              </Text>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.gold }]}>Stats</Text>
            {genreDef?.stats.map((stat) => {
              const val = progression.stats[stat.key] ?? 0;
              const pct = Math.min(100, (val / stat.max) * 100);
              return (
                <View key={stat.key} style={styles.statItem}>
                  <View style={styles.statHeader}>
                    <Text style={[styles.statName, { color: colors.foreground }]}>{stat.label}</Text>
                    <Text style={[styles.statValue, { color: colors.gold }]}>{val}</Text>
                  </View>
                  <View style={[styles.statBar, { backgroundColor: colors.border }]}>
                    <View style={[styles.statFill, { backgroundColor: colors.jade, width: `${pct}%` as any }]} />
                  </View>
                </View>
              );
            })}

            {progression.activePath && (
              <View style={[styles.pathBox, { backgroundColor: colors.surface2, borderColor: colors.goldDim }]}>
                <Text style={[styles.pathLabel, { color: colors.mutedForeground }]}>Active Path</Text>
                <Text style={[styles.pathValue, { color: colors.gold }]}>{progression.activePath}</Text>
              </View>
            )}
          </View>
        )}

        {/* WORLD */}
        {activeTab === "world" && (
          <View style={styles.section}>
            {[
              { label: "Current Arc", value: worldState.currentArc as string },
              { label: "Location", value: worldState.currentLocation as string },
              { label: "Day", value: `Day ${worldState.dayNumber}` },
              { label: "Time", value: worldState.timeOfDay as string },
              { label: "Weather", value: worldState.weather as string },
              { label: "Mood", value: worldState.emotionalState as string },
              { label: "Pacing", value: worldState.narrativePacing as string },
            ].map(({ label, value }) => value ? (
              <View key={label} style={[styles.worldRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.worldLabel, { color: colors.mutedForeground }]}>{label}</Text>
                <Text style={[styles.worldValue, { color: colors.foreground }]}>{value}</Text>
              </View>
            ) : null)}

            {((worldState.establishedLocations as string[]) ?? []).length > 0 && (
              <View style={styles.locationSection}>
                <Text style={[styles.sectionTitle, { color: colors.gold }]}>Known Locations</Text>
                {(worldState.establishedLocations as string[]).map((loc, i) => (
                  <View key={i} style={[styles.locationItem, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                    <Feather name="map-pin" size={14} color={colors.gold} />
                    <Text style={[styles.locationText, { color: colors.foreground }]}>{loc}</Text>
                  </View>
                ))}
              </View>
            )}

            {((worldState.worldEvents as string[]) ?? []).length > 0 && (
              <View style={styles.locationSection}>
                <Text style={[styles.sectionTitle, { color: colors.gold }]}>World Events</Text>
                {(worldState.worldEvents as string[]).map((ev, i) => (
                  <View key={i} style={[styles.locationItem, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                    <Feather name="alert-circle" size={14} color={colors.crimson} />
                    <Text style={[styles.locationText, { color: colors.foreground }]}>{ev}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* SKILLS */}
        {activeTab === "skills" && (
          <View style={styles.section}>
            {progression?.unlockedSkills.length === 0 ? (
              <View style={styles.emptyState}>
                <Feather name="zap" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  Skills unlock as you level up and make story decisions.
                </Text>
              </View>
            ) : (
              (progression?.unlockedSkills ?? []).map((skill, i) => (
                <View key={i} style={[styles.skillCard, { backgroundColor: colors.surface2, borderColor: colors.purple }]}>
                  <Feather name="zap" size={16} color={colors.purple} />
                  <Text style={[styles.skillName, { color: colors.foreground }]}>{skill}</Text>
                </View>
              ))
            )}
            {genreDef && (
              <View style={styles.pathSection}>
                <Text style={[styles.sectionTitle, { color: colors.gold }]}>Available Paths</Text>
                {genreDef.skillPaths.map((path, i) => (
                  <View key={i} style={[styles.pathItem, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
                    <Feather name="git-branch" size={14} color={colors.gold} />
                    <Text style={[styles.pathItemText, { color: colors.foreground }]}>{path}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {/* CHAPTERS */}
        {activeTab === "chapters" && (
          <View style={styles.emptyState}>
            <Feather name="book" size={40} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Chapters are generated automatically every 10 scenes or when the story reaches a natural break.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 16, fontFamily: "Inter_700Bold", letterSpacing: 2 },
  tabBar: { borderBottomWidth: 1 },
  tabScroll: { paddingHorizontal: 8 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  tabLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  content: { padding: 16, gap: 12 },
  section: { gap: 12 },
  emptyState: { alignItems: "center", paddingTop: 60, gap: 14, paddingHorizontal: 20 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  charCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 14,
    gap: 12,
  },
  charAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    flexShrink: 0,
  },
  charAvatarLetter: { fontSize: 18, fontFamily: "Inter_700Bold" },
  charInfo: { flex: 1, gap: 4 },
  charName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  charRole: { fontSize: 12, fontFamily: "Inter_500Medium", letterSpacing: 0.5 },
  charDetail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  traitRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  trait: { borderRadius: 6, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3 },
  traitText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  rankBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 20,
    alignItems: "center",
    gap: 6,
  },
  rankLabel: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 2, textTransform: "uppercase" },
  rankValue: { fontSize: 32, fontFamily: "Inter_700Bold" },
  levelLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  xpBar: { width: "100%", height: 6, borderRadius: 3, marginTop: 8 },
  xpFill: { height: 6, borderRadius: 3 },
  xpText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sectionTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 8 },
  statItem: { gap: 6 },
  statHeader: { flexDirection: "row", justifyContent: "space-between" },
  statName: { fontSize: 13, fontFamily: "Inter_400Regular" },
  statValue: { fontSize: 13, fontFamily: "Inter_700Bold" },
  statBar: { height: 5, borderRadius: 3 },
  statFill: { height: 5, borderRadius: 3 },
  pathBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 4,
    marginTop: 8,
  },
  pathLabel: { fontSize: 11, fontFamily: "Inter_500Medium", letterSpacing: 2, textTransform: "uppercase" },
  pathValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  worldRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  worldLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  worldValue: { fontSize: 13, fontFamily: "Inter_400Regular" },
  locationSection: { gap: 8, marginTop: 8 },
  locationItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  locationText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  skillCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  skillName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  pathSection: { gap: 8, marginTop: 8 },
  pathItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  pathItemText: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
