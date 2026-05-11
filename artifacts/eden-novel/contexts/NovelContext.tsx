import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { StorageService, type Novel, type Character, type ProgressionData } from "@/services/storageService";
import { InferenceService } from "@/services/inferenceService";
import { GENRE_MAP } from "@/constants/genres";
import { DEFAULT_WORLD_STATE } from "@/constants/worldState";

interface NovelContextType {
  novels: Novel[];
  activeNovel: Novel | null;
  characters: Character[];
  progression: ProgressionData | null;
  worldState: Record<string, unknown>;
  modelLoaded: boolean;
  modelPath: string | null;
  isLoading: boolean;
  setActiveNovel: (novel: Novel) => Promise<void>;
  createNovel: (title: string, genre: string, seed: string) => Promise<Novel>;
  deleteNovel: (id: string) => Promise<void>;
  refreshCharacters: () => Promise<void>;
  refreshProgression: () => Promise<void>;
  refreshWorldState: () => Promise<void>;
  updateProgression: (data: ProgressionData) => Promise<void>;
  setModelPath: (path: string) => Promise<void>;
  reload: () => Promise<void>;
}

const NovelContext = createContext<NovelContextType | null>(null);

export function NovelProvider({ children }: { children: ReactNode }) {
  const [novels, setNovels] = useState<Novel[]>([]);
  const [activeNovel, setActiveNovelState] = useState<Novel | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [progression, setProgression] = useState<ProgressionData | null>(null);
  const [worldState, setWorldState] = useState<Record<string, unknown>>({});
  const [modelLoaded, setModelLoaded] = useState(false);
  const [modelPath, setModelPathState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      const [allNovels, activeId, path] = await Promise.all([
        StorageService.getNovels(),
        StorageService.getActiveNovelId(),
        StorageService.getModelPath(),
      ]);
      setNovels(allNovels);
      setModelPathState(path);

      if (path) {
        const loaded = await InferenceService.initialize();
        setModelLoaded(loaded);
      }

      if (activeId) {
        const found = allNovels.find((n) => n.id === activeId);
        if (found) {
          setActiveNovelState(found);
          const [chars, prog, ws] = await Promise.all([
            StorageService.getCharacters(found.id),
            StorageService.getProgression(found.id),
            StorageService.getWorldState(found.id),
          ]);
          setCharacters(chars);
          setProgression(prog);
          setWorldState(ws ?? {});
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const setActiveNovel = useCallback(async (novel: Novel) => {
    await StorageService.setActiveNovelId(novel.id);
    setActiveNovelState(novel);
    const [chars, prog, ws] = await Promise.all([
      StorageService.getCharacters(novel.id),
      StorageService.getProgression(novel.id),
      StorageService.getWorldState(novel.id),
    ]);
    setCharacters(chars);
    setProgression(prog);
    setWorldState(ws ?? {});
  }, []);

  const createNovel = useCallback(async (title: string, genre: string, seed: string): Promise<Novel> => {
    const genreDef = GENRE_MAP[genre];
    const id = StorageService.uid();
    const timelineId = StorageService.uid();
    const novel: Novel = {
      id,
      title,
      genre,
      seed,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      activeTimelineId: timelineId,
      coverColor: genreDef?.colorAccent ?? "#2A2118",
    };
    await StorageService.saveNovel(novel);
    await StorageService.saveTimeline({
      id: timelineId,
      novelId: id,
      parentId: null,
      branchPoint: "origin",
      label: "Main Timeline",
      isActive: true,
      createdAt: Date.now(),
    });
    const stats = genreDef
      ? Object.fromEntries(genreDef.stats.map((s) => [s.key, 10]))
      : {};
    const prog: ProgressionData = {
      novelId: id,
      level: 1,
      rank: "Rank F",
      xp: 0,
      xpToNext: 100,
      unspentPoints: 0,
      activePath: genreDef?.skillPaths[0] ?? "",
      stats,
      unlockedSkills: [],
    };
    await StorageService.saveProgression(prog);
    const ws = {
      genre,
      activeNovelId: id,
      activeTimelineId: timelineId,
      ...DEFAULT_WORLD_STATE,
      progressionState: {
        currentLevel: 1,
        currentRank: "Rank F",
        unspentPoints: 0,
        activePath: prog.activePath,
        stats,
      },
    };
    await StorageService.saveWorldState(id, ws);
    setNovels((prev) => [...prev, novel]);
    return novel;
  }, []);

  const deleteNovel = useCallback(async (id: string) => {
    await StorageService.deleteNovel(id);
    setNovels((prev) => prev.filter((n) => n.id !== id));
    if (activeNovel?.id === id) {
      setActiveNovelState(null);
      setCharacters([]);
      setProgression(null);
      setWorldState({});
    }
  }, [activeNovel]);

  const refreshCharacters = useCallback(async () => {
    if (!activeNovel) return;
    setCharacters(await StorageService.getCharacters(activeNovel.id));
  }, [activeNovel]);

  const refreshProgression = useCallback(async () => {
    if (!activeNovel) return;
    setProgression(await StorageService.getProgression(activeNovel.id));
  }, [activeNovel]);

  const refreshWorldState = useCallback(async () => {
    if (!activeNovel) return;
    const ws = await StorageService.getWorldState(activeNovel.id);
    setWorldState(ws ?? {});
  }, [activeNovel]);

  const updateProgression = useCallback(async (data: ProgressionData) => {
    await StorageService.saveProgression(data);
    setProgression(data);
  }, []);

  const setModelPath = useCallback(async (path: string) => {
    await StorageService.setModelPath(path);
    setModelPathState(path);
    const loaded = await InferenceService.initialize();
    setModelLoaded(loaded);
  }, []);

  return (
    <NovelContext.Provider value={{
      novels, activeNovel, characters, progression, worldState,
      modelLoaded, modelPath, isLoading,
      setActiveNovel, createNovel, deleteNovel,
      refreshCharacters, refreshProgression, refreshWorldState,
      updateProgression, setModelPath, reload,
    }}>
      {children}
    </NovelContext.Provider>
  );
}

export function useNovel() {
  const ctx = useContext(NovelContext);
  if (!ctx) throw new Error("useNovel must be used within NovelProvider");
  return ctx;
}
