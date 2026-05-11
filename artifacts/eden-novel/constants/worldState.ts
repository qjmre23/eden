export interface WorldState {
  genre: string;
  activeNovelId: string;
  activeTimelineId: string;
  currentChapter: number;
  currentScene: number;
  sceneCountSinceChapter: number;
  currentLocation: string;
  currentArc: string;
  timeOfDay: string;
  dayNumber: number;
  weather: string;
  allowedFields: string[];
  forbiddenFields: string[];
  enabledSystems: string[];
  establishedLocations: string[];
  activeFactions: string[];
  worldEvents: string[];
  emotionalState: string;
  narrativePacing: string;
  pilotModeActive: boolean;
  progressionState: {
    currentLevel: number;
    currentRank: string;
    unspentPoints: number;
    activePath: string;
    stats: Record<string, number>;
  };
  activeCharacterUids: string[];
}

export const DEFAULT_WORLD_STATE: Omit<WorldState, "genre" | "activeNovelId" | "activeTimelineId"> = {
  currentChapter: 1,
  currentScene: 0,
  sceneCountSinceChapter: 0,
  currentLocation: "Unknown",
  currentArc: "Beginning",
  timeOfDay: "Day",
  dayNumber: 1,
  weather: "Clear",
  allowedFields: [],
  forbiddenFields: [],
  enabledSystems: ["leveling", "relationships"],
  establishedLocations: [],
  activeFactions: [],
  worldEvents: [],
  emotionalState: "neutral",
  narrativePacing: "steady",
  pilotModeActive: false,
  progressionState: {
    currentLevel: 1,
    currentRank: "Rank F",
    unspentPoints: 0,
    activePath: "",
    stats: {},
  },
  activeCharacterUids: [],
};
