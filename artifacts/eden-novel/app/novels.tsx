import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, TextInput, Alert, Platform
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useColors } from "@/hooks/useColors";
import { useNovel } from "@/contexts/NovelContext";
import { GENRES } from "@/constants/genres";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import type { Novel } from "@/services/storageService";

type CreateStep = "title" | "genre" | "seed";

export default function NovelsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { novels, createNovel, deleteNovel, setActiveNovel } = useNovel();

  const [showCreate, setShowCreate] = useState(false);
  const [createStep, setCreateStep] = useState<CreateStep>("title");
  const [title, setTitle] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("");
  const [seed, setSeed] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const openNovel = async (novel: Novel) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await setActiveNovel(novel);
    router.push("/story");
  };

  const handleDelete = (novel: Novel) => {
    if (Platform.OS === "web") {
      if (confirm(`Delete "${novel.title}"? This cannot be undone.`)) {
        deleteNovel(novel.id);
      }
      return;
    }
    Alert.alert("Delete Novel", `Delete "${novel.title}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteNovel(novel.id) },
    ]);
  };

  const handleCreate = async () => {
    if (!title.trim() || !selectedGenre) return;
    setIsCreating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const novel = await createNovel(title.trim(), selectedGenre, seed.trim());
      setShowCreate(false);
      setTitle(""); setSelectedGenre(""); setSeed(""); setCreateStep("title");
      await setActiveNovel(novel);
      router.push("/story");
    } finally {
      setIsCreating(false);
    }
  };

  const formatDate = (ts: number) => new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPad }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.gold }]}>EDEN NOVEL</Text>
        <TouchableOpacity
          style={[styles.newBtn, { backgroundColor: colors.gold }]}
          onPress={() => { setShowCreate(true); setCreateStep("title"); }}
          activeOpacity={0.8}
        >
          <Feather name="plus" size={20} color={colors.background} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={novels}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: botPad + 20 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="book-open" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Novels Yet</Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
              Create your first story to begin your adventure.
            </Text>
            <TouchableOpacity
              style={[styles.emptyBtn, { backgroundColor: colors.gold }]}
              onPress={() => { setShowCreate(true); setCreateStep("title"); }}
            >
              <Text style={[styles.emptyBtnText, { color: colors.background }]}>Create Novel</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => {
          const genre = GENRES.find((g) => g.id === item.genre);
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.surface2, borderColor: colors.border, borderLeftColor: item.coverColor }]}
              onPress={() => openNovel(item)}
              onLongPress={() => handleDelete(item)}
              activeOpacity={0.85}
            >
              <View style={[styles.cardAccent, { backgroundColor: item.coverColor }]} />
              <View style={styles.cardContent}>
                <Text style={[styles.cardTitle, { color: colors.foreground }]}>{item.title}</Text>
                <Text style={[styles.cardGenre, { color: colors.gold }]}>{genre?.name ?? item.genre}</Text>
                <Text style={[styles.cardDate, { color: colors.mutedForeground }]}>{formatDate(item.updatedAt)}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          );
        }}
      />

      <Modal visible={showCreate} animationType="slide" transparent presentationStyle="overFullScreen">
        <View style={[styles.modalOverlay]}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface1, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.gold }]}>
                {createStep === "title" ? "Novel Title" : createStep === "genre" ? "Choose Genre" : "Story Seed"}
              </Text>
              <TouchableOpacity onPress={() => setShowCreate(false)}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            {createStep === "title" && (
              <View style={styles.modalStep}>
                <TextInput
                  style={[styles.modalInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.surface2 }]}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Enter your story title..."
                  placeholderTextColor={colors.mutedForeground}
                  autoFocus
                />
                <TouchableOpacity
                  style={[styles.nextBtn, { backgroundColor: colors.gold }, !title.trim() && { opacity: 0.4 }]}
                  onPress={() => title.trim() && setCreateStep("genre")}
                  disabled={!title.trim()}
                >
                  <Text style={[styles.nextBtnText, { color: colors.background }]}>Choose Genre →</Text>
                </TouchableOpacity>
              </View>
            )}

            {createStep === "genre" && (
              <View style={styles.modalStep}>
                <FlatList
                  data={GENRES}
                  keyExtractor={(g) => g.id}
                  numColumns={2}
                  columnWrapperStyle={{ gap: 8 }}
                  contentContainerStyle={{ gap: 8 }}
                  style={{ maxHeight: 340 }}
                  renderItem={({ item: g }) => (
                    <TouchableOpacity
                      style={[
                        styles.genreChip,
                        { backgroundColor: colors.surface2, borderColor: selectedGenre === g.id ? g.colorAccent : colors.border, flex: 1 }
                      ]}
                      onPress={() => { setSelectedGenre(g.id); Haptics.selectionAsync(); }}
                    >
                      <View style={[styles.genreDot, { backgroundColor: g.colorAccent }]} />
                      <Text style={[styles.genreName, { color: selectedGenre === g.id ? colors.foreground : colors.mutedForeground }]}>
                        {g.name}
                      </Text>
                    </TouchableOpacity>
                  )}
                />
                <View style={styles.rowBtns}>
                  <TouchableOpacity style={[styles.backBtn2, { borderColor: colors.border }]} onPress={() => setCreateStep("title")}>
                    <Text style={[styles.backBtnText, { color: colors.mutedForeground }]}>← Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.nextBtn, { flex: 1, backgroundColor: colors.gold }, !selectedGenre && { opacity: 0.4 }]}
                    onPress={() => selectedGenre && setCreateStep("seed")}
                    disabled={!selectedGenre}
                  >
                    <Text style={[styles.nextBtnText, { color: colors.background }]}>Story Seed →</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {createStep === "seed" && (
              <View style={styles.modalStep}>
                <Text style={[styles.seedHint, { color: colors.mutedForeground }]}>
                  Optionally describe your story premise. Leave blank for a random beginning.
                </Text>
                <TextInput
                  style={[styles.modalTextarea, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.surface2 }]}
                  value={seed}
                  onChangeText={setSeed}
                  placeholder="I wake up in a world overrun by..."
                  placeholderTextColor={colors.mutedForeground}
                  multiline
                  numberOfLines={4}
                />
                <View style={styles.rowBtns}>
                  <TouchableOpacity style={[styles.backBtn2, { borderColor: colors.border }]} onPress={() => setCreateStep("genre")}>
                    <Text style={[styles.backBtnText, { color: colors.mutedForeground }]}>← Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.nextBtn, { flex: 1, backgroundColor: colors.gold }, isCreating && { opacity: 0.6 }]}
                    onPress={handleCreate}
                    disabled={isCreating}
                  >
                    <Text style={[styles.nextBtnText, { color: colors.background }]}>
                      {isCreating ? "Creating..." : "Begin Story"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: 4 },
  newBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  list: { padding: 16, gap: 12 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 4,
    overflow: "hidden",
  },
  cardAccent: { width: 4, alignSelf: "stretch" },
  cardContent: { flex: 1, paddingHorizontal: 14, paddingVertical: 14, gap: 4 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  cardGenre: { fontSize: 12, fontFamily: "Inter_500Medium", letterSpacing: 1 },
  cardDate: { fontSize: 11, fontFamily: "Inter_400Regular" },
  empty: { alignItems: "center", paddingTop: 80, gap: 14 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", maxWidth: 260 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 12 },
  emptyBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 24,
    paddingBottom: 40,
    gap: 20,
    maxHeight: "88%",
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  modalStep: { gap: 14 },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  modalTextarea: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 100,
    textAlignVertical: "top",
  },
  nextBtn: {
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  nextBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  rowBtns: { flexDirection: "row", gap: 10 },
  backBtn2: {
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  genreChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  genreDot: { width: 10, height: 10, borderRadius: 5 },
  genreName: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
  seedHint: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
});
