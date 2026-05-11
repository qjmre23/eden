import React, { createContext, useContext, useState, useCallback, useRef, type ReactNode } from "react";
import { StorageService, type Novel } from "@/services/storageService";
import { OrchestrationService } from "@/services/orchestrationService";
import { type ParsedScene, type ParsedBubble } from "@/services/tagParser";
import { BUBBLE_COLORS } from "@/constants/bubbleColors";

export interface StoryBubble extends ParsedBubble {
  id: string;
  characterName?: string;
  characterColor?: string;
  portraitPath?: string;
  isStreaming?: boolean;
}

export interface LevelUpEvent {
  rankBefore: string;
  rankAfter: string;
  statIncreases: Record<string, number>;
  unlockedSkill: string | null;
  bonusChoices: number;
}

interface StoryContextType {
  bubbles: StoryBubble[];
  interactionMode: "cinematic" | "decision" | "roleplay" | "passive";
  choices: string[];
  isGenerating: boolean;
  pilotMode: boolean;
  pendingLevelUp: LevelUpEvent | null;
  pendingSkillUnlock: string | null;
  currentLocation: string;
  submitAction: (action: string) => Promise<void>;
  submitChoice: (choice: string) => Promise<void>;
  togglePilot: () => void;
  dismissLevelUp: () => void;
  dismissSkillUnlock: () => void;
  initializeStory: (novel: Novel, worldState: Record<string, unknown>) => Promise<void>;
  askEden: (question: string) => Promise<string>;
  clearStory: () => void;
}

const StoryContext = createContext<StoryContextType | null>(null);

export function StoryProvider({ children }: { children: ReactNode }) {
  const [bubbles, setBubbles] = useState<StoryBubble[]>([]);
  const [interactionMode, setInteractionMode] = useState<StoryBubble["type"] extends "choice" ? never : "cinematic" | "decision" | "roleplay" | "passive">("cinematic");
  const [choices, setChoices] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [pilotMode, setPilotMode] = useState(false);
  const [pendingLevelUp, setPendingLevelUp] = useState<LevelUpEvent | null>(null);
  const [pendingSkillUnlock, setPendingSkillUnlock] = useState<string | null>(null);
  const [currentLocation, setCurrentLocation] = useState("Unknown");
  const orchestrationRef = useRef<OrchestrationService | null>(null);
  const novelRef = useRef<Novel | null>(null);

  const initializeStory = useCallback(async (novel: Novel, worldState: Record<string, unknown>) => {
    novelRef.current = novel;
    orchestrationRef.current = new OrchestrationService(novel, worldState);
    setBubbles([]);
    setChoices([]);
    setInteractionMode("cinematic");
    setCurrentLocation((worldState.currentLocation as string) ?? "Unknown");
  }, []);

  const processScene = useCallback(async (scene: ParsedScene) => {
    const novelId = novelRef.current?.id ?? "";
    const colorMap = await StorageService.getBubbleColors(novelId);
    const characters = await StorageService.getCharacters(novelId);
    const charMap = Object.fromEntries(characters.map((c) => [c.uid, c]));

    setCurrentLocation(scene.location);
    setInteractionMode(scene.interactionMode as typeof interactionMode);
    setChoices(scene.choices);

    const newBubbles: StoryBubble[] = scene.bubbles
      .filter((b) => b.type !== "choice")
      .map((b) => ({
        ...b,
        id: StorageService.uid(),
        characterName: b.speakerUid ? (charMap[b.speakerUid]?.name ?? b.speakerUid) : undefined,
        characterColor: b.speakerUid ? (colorMap[b.speakerUid] ?? BUBBLE_COLORS[0]) : undefined,
        portraitPath: b.speakerUid ? charMap[b.speakerUid]?.portraitPath : undefined,
      }));

    for (const bubble of newBubbles) {
      await new Promise<void>((r) => setTimeout(r, 300));
      setBubbles((prev) => [...prev, bubble]);
    }

    if (scene.levelUp && scene.levelUpData) {
      const data = scene.levelUpData;
      setPendingLevelUp({
        rankBefore: (data.rank_before as string) ?? "",
        rankAfter: (data.rank_after as string) ?? "",
        statIncreases: (data.stat_increases as Record<string, number>) ?? {},
        unlockedSkill: (data.unlocked_skill as string) ?? null,
        bonusChoices: (data.bonus_choices as number) ?? 3,
      });
    }

    if (scene.skillUnlock) {
      setPendingSkillUnlock(scene.skillUnlock);
    }
  }, []);

  const submitAction = useCallback(async (action: string) => {
    if (!orchestrationRef.current || isGenerating) return;
    setIsGenerating(true);
    setChoices([]);
    setInteractionMode("cinematic");

    try {
      const scene = await orchestrationRef.current.generateScene(action);
      if (scene) await processScene(scene);
    } finally {
      setIsGenerating(false);
    }
  }, [isGenerating, processScene]);

  const submitChoice = useCallback(async (choice: string) => {
    const userBubble: StoryBubble = {
      id: StorageService.uid(),
      type: "character",
      speakerUid: "player",
      text: choice,
      style: "normal",
      characterName: "You",
      characterColor: "#2D3A50",
    };
    setBubbles((prev) => [...prev, userBubble]);
    await submitAction(choice);
  }, [submitAction]);

  const togglePilot = useCallback(() => {
    setPilotMode((prev) => !prev);
  }, []);

  const dismissLevelUp = useCallback(() => setPendingLevelUp(null), []);
  const dismissSkillUnlock = useCallback(() => setPendingSkillUnlock(null), []);
  const clearStory = useCallback(() => {
    setBubbles([]);
    setChoices([]);
  }, []);

  const askEden = useCallback(async (question: string): Promise<string> => {
    if (!orchestrationRef.current) return "No active story.";
    return orchestrationRef.current.answerAskEden(question);
  }, []);

  return (
    <StoryContext.Provider value={{
      bubbles, interactionMode, choices, isGenerating, pilotMode,
      pendingLevelUp, pendingSkillUnlock, currentLocation,
      submitAction, submitChoice, togglePilot,
      dismissLevelUp, dismissSkillUnlock, initializeStory, askEden, clearStory,
    }}>
      {children}
    </StoryContext.Provider>
  );
}

export function useStory() {
  const ctx = useContext(StoryContext);
  if (!ctx) throw new Error("useStory must be used within StoryProvider");
  return ctx;
}
