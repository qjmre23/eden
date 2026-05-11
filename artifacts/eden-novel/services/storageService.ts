import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  MODEL_PATH: "model_path",
  NOVELS: "eden_novels",
  ACTIVE_NOVEL: "eden_active_novel",
  CHARACTERS: "eden_characters",
  WORLD_STATES: "eden_world_states",
  SCENES: "eden_scenes",
  CHAPTERS: "eden_chapters",
  PROGRESSION: "eden_progression",
  SKILLS: "eden_skills",
  TIMELINES: "eden_timelines",
  MEMORIES: "eden_memories",
  RELATIONSHIPS: "eden_relationships",
  PORTRAIT_MAP: "eden_portrait_map",
  BUBBLE_COLORS: "eden_bubble_colors",
  PILOT_STATE: "eden_pilot_state",
};

export type Novel = {
  id: string;
  title: string;
  genre: string;
  seed: string;
  createdAt: number;
  updatedAt: number;
  activeTimelineId: string;
  coverColor: string;
};

export type Character = {
  id: string;
  novelId: string;
  uid: string;
  name: string;
  age: string;
  gender: string;
  role: string;
  status: string;
  affiliation: string;
  relationship: string;
  traits: string[];
  secrets: string[];
  firstAppeared: number;
  portraitPath: string;
  bubbleColor: string;
  metadata: Record<string, string>;
};

export type Scene = {
  id: string;
  novelId: string;
  timelineId: string;
  chapterId: string;
  index: number;
  content: string;
  rawOutput: string;
  location: string;
  interactionMode: string;
  choices: string[];
  userAction: string;
  createdAt: number;
};

export type Chapter = {
  id: string;
  novelId: string;
  timelineId: string;
  index: number;
  title: string;
  summary: string;
  sceneIds: string[];
  worldStateSnapshot: string;
  characterSnapshot: string;
  createdAt: number;
};

export type ProgressionData = {
  novelId: string;
  level: number;
  rank: string;
  xp: number;
  xpToNext: number;
  unspentPoints: number;
  activePath: string;
  stats: Record<string, number>;
  unlockedSkills: string[];
};

export type SkillEntry = {
  id: string;
  novelId: string;
  name: string;
  description: string;
  effects: string[];
  rarity: "common" | "rare" | "epic" | "legendary";
  evolutionHint: string;
  unlockedAt: number;
};

export type Timeline = {
  id: string;
  novelId: string;
  parentId: string | null;
  branchPoint: string;
  label: string;
  isActive: boolean;
  createdAt: number;
};

export type Memory = {
  id: string;
  novelId: string;
  timelineId: string;
  sceneIndex: number;
  summary: string;
  characters: string[];
  location: string;
  emotionalTone: string;
  createdAt: number;
};

export type Relationship = {
  id: string;
  novelId: string;
  characterUid: string;
  type: string;
  value: number;
  notes: string;
};

async function get<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function set<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export const StorageService = {
  uid,

  async getModelPath(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.MODEL_PATH);
  },
  async setModelPath(path: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.MODEL_PATH, path);
  },
  async clearModelPath(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.MODEL_PATH);
  },

  async getNovels(): Promise<Novel[]> {
    return (await get<Novel[]>(KEYS.NOVELS)) ?? [];
  },
  async saveNovel(novel: Novel): Promise<void> {
    const novels = await StorageService.getNovels();
    const idx = novels.findIndex((n) => n.id === novel.id);
    if (idx >= 0) novels[idx] = novel;
    else novels.push(novel);
    await set(KEYS.NOVELS, novels);
  },
  async deleteNovel(id: string): Promise<void> {
    const novels = await StorageService.getNovels();
    await set(KEYS.NOVELS, novels.filter((n) => n.id !== id));
  },
  async getActiveNovelId(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.ACTIVE_NOVEL);
  },
  async setActiveNovelId(id: string): Promise<void> {
    await AsyncStorage.setItem(KEYS.ACTIVE_NOVEL, id);
  },

  async getCharacters(novelId: string): Promise<Character[]> {
    const all = (await get<Character[]>(KEYS.CHARACTERS)) ?? [];
    return all.filter((c) => c.novelId === novelId);
  },
  async saveCharacter(char: Character): Promise<void> {
    const all = (await get<Character[]>(KEYS.CHARACTERS)) ?? [];
    const idx = all.findIndex((c) => c.id === char.id);
    if (idx >= 0) all[idx] = char;
    else all.push(char);
    await set(KEYS.CHARACTERS, all);
  },
  async getCharacterByUid(novelId: string, uid: string): Promise<Character | null> {
    const chars = await StorageService.getCharacters(novelId);
    return chars.find((c) => c.uid === uid) ?? null;
  },

  async getScenes(novelId: string, timelineId: string): Promise<Scene[]> {
    const all = (await get<Scene[]>(KEYS.SCENES)) ?? [];
    return all.filter((s) => s.novelId === novelId && s.timelineId === timelineId).sort((a, b) => a.index - b.index);
  },
  async saveScene(scene: Scene): Promise<void> {
    const all = (await get<Scene[]>(KEYS.SCENES)) ?? [];
    const idx = all.findIndex((s) => s.id === scene.id);
    if (idx >= 0) all[idx] = scene;
    else all.push(scene);
    await set(KEYS.SCENES, all);
  },

  async getChapters(novelId: string): Promise<Chapter[]> {
    const all = (await get<Chapter[]>(KEYS.CHAPTERS)) ?? [];
    return all.filter((c) => c.novelId === novelId).sort((a, b) => a.index - b.index);
  },
  async saveChapter(chapter: Chapter): Promise<void> {
    const all = (await get<Chapter[]>(KEYS.CHAPTERS)) ?? [];
    const idx = all.findIndex((c) => c.id === chapter.id);
    if (idx >= 0) all[idx] = chapter;
    else all.push(chapter);
    await set(KEYS.CHAPTERS, all);
  },

  async getProgression(novelId: string): Promise<ProgressionData | null> {
    const all = (await get<Record<string, ProgressionData>>(KEYS.PROGRESSION)) ?? {};
    return all[novelId] ?? null;
  },
  async saveProgression(data: ProgressionData): Promise<void> {
    const all = (await get<Record<string, ProgressionData>>(KEYS.PROGRESSION)) ?? {};
    all[data.novelId] = data;
    await set(KEYS.PROGRESSION, all);
  },

  async getSkills(novelId: string): Promise<SkillEntry[]> {
    const all = (await get<SkillEntry[]>(KEYS.SKILLS)) ?? [];
    return all.filter((s) => s.novelId === novelId);
  },
  async saveSkill(skill: SkillEntry): Promise<void> {
    const all = (await get<SkillEntry[]>(KEYS.SKILLS)) ?? [];
    const idx = all.findIndex((s) => s.id === skill.id);
    if (idx >= 0) all[idx] = skill;
    else all.push(skill);
    await set(KEYS.SKILLS, all);
  },

  async getTimelines(novelId: string): Promise<Timeline[]> {
    const all = (await get<Timeline[]>(KEYS.TIMELINES)) ?? [];
    return all.filter((t) => t.novelId === novelId);
  },
  async saveTimeline(timeline: Timeline): Promise<void> {
    const all = (await get<Timeline[]>(KEYS.TIMELINES)) ?? [];
    const idx = all.findIndex((t) => t.id === timeline.id);
    if (idx >= 0) all[idx] = timeline;
    else all.push(timeline);
    await set(KEYS.TIMELINES, all);
  },

  async getMemories(novelId: string, timelineId: string): Promise<Memory[]> {
    const all = (await get<Memory[]>(KEYS.MEMORIES)) ?? [];
    return all
      .filter((m) => m.novelId === novelId && m.timelineId === timelineId)
      .sort((a, b) => b.sceneIndex - a.sceneIndex);
  },
  async saveMemory(memory: Memory): Promise<void> {
    const all = (await get<Memory[]>(KEYS.MEMORIES)) ?? [];
    const idx = all.findIndex((m) => m.id === memory.id);
    if (idx >= 0) all[idx] = memory;
    else all.push(memory);
    await set(KEYS.MEMORIES, all);
  },

  async getRelationships(novelId: string): Promise<Relationship[]> {
    const all = (await get<Relationship[]>(KEYS.RELATIONSHIPS)) ?? [];
    return all.filter((r) => r.novelId === novelId);
  },
  async saveRelationship(rel: Relationship): Promise<void> {
    const all = (await get<Relationship[]>(KEYS.RELATIONSHIPS)) ?? [];
    const idx = all.findIndex((r) => r.id === rel.id);
    if (idx >= 0) all[idx] = rel;
    else all.push(rel);
    await set(KEYS.RELATIONSHIPS, all);
  },

  async getPortraitMap(novelId: string): Promise<Record<string, string>> {
    const all = (await get<Record<string, Record<string, string>>>(KEYS.PORTRAIT_MAP)) ?? {};
    return all[novelId] ?? {};
  },
  async setPortrait(novelId: string, characterUid: string, portraitPath: string): Promise<void> {
    const all = (await get<Record<string, Record<string, string>>>(KEYS.PORTRAIT_MAP)) ?? {};
    if (!all[novelId]) all[novelId] = {};
    all[novelId][characterUid] = portraitPath;
    await set(KEYS.PORTRAIT_MAP, all);
  },

  async getBubbleColors(novelId: string): Promise<Record<string, string>> {
    const all = (await get<Record<string, Record<string, string>>>(KEYS.BUBBLE_COLORS)) ?? {};
    return all[novelId] ?? {};
  },
  async setBubbleColor(novelId: string, characterUid: string, color: string): Promise<void> {
    const all = (await get<Record<string, Record<string, string>>>(KEYS.BUBBLE_COLORS)) ?? {};
    if (!all[novelId]) all[novelId] = {};
    all[novelId][characterUid] = color;
    await set(KEYS.BUBBLE_COLORS, all);
  },

  async getWorldState(novelId: string): Promise<Record<string, unknown> | null> {
    const all = (await get<Record<string, Record<string, unknown>>>(KEYS.WORLD_STATES)) ?? {};
    return all[novelId] ?? null;
  },
  async saveWorldState(novelId: string, state: Record<string, unknown>): Promise<void> {
    const all = (await get<Record<string, Record<string, unknown>>>(KEYS.WORLD_STATES)) ?? {};
    all[novelId] = state;
    await set(KEYS.WORLD_STATES, all);
  },
};
