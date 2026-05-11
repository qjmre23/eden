import { StorageService, type Novel, type Scene, type Memory, type ProgressionData } from "./storageService";
import { InferenceService } from "./inferenceService";
import { PresetService } from "./presetService";
import { parseModelOutput, type ParsedScene } from "./tagParser";
import { GENRE_MAP } from "@/constants/genres";
import { BUBBLE_COLORS } from "@/constants/bubbleColors";

const DEFAULT_STATS: Record<string, number> = {};

function buildStats(genre: string): Record<string, number> {
  const genreDef = GENRE_MAP[genre];
  if (!genreDef) return DEFAULT_STATS;
  return Object.fromEntries(genreDef.stats.map((s) => [s.key, 10]));
}

export class OrchestrationService {
  private novel: Novel;
  private worldState: Record<string, unknown>;

  constructor(novel: Novel, worldState: Record<string, unknown>) {
    this.novel = novel;
    this.worldState = worldState;
  }

  async generateScene(
    userAction: string,
    onToken?: (token: string) => void
  ): Promise<ParsedScene | null> {
    const memories = await StorageService.getMemories(this.novel.id, this.novel.activeTimelineId);
    const characters = await StorageService.getCharacters(this.novel.id);
    const progression = await StorageService.getProgression(this.novel.id);

    const systemPresets = PresetService.getOrchestratorPresets(this.novel.genre);
    const genreDef = GENRE_MAP[this.novel.genre];

    const genreInstructions = genreDef
      ? `GENRE: ${genreDef.name}\nGenre description: ${genreDef.description}\nStat system: ${genreDef.stats.map((s) => s.label).join(", ")}`
      : "";

    const worldStateStr = JSON.stringify(this.worldState, null, 2);
    const memorySummaries = memories
      .slice(0, 5)
      .map((m, i) => `[Scene ${m.sceneIndex}] ${m.summary}`)
      .join("\n");

    const charRoster = characters
      .map((c) => `- ${c.uid}: ${c.name} (${c.role}, ${c.status})`)
      .join("\n");

    const progressionStr = progression
      ? `Level: ${progression.level} | Rank: ${progression.rank} | Path: ${progression.activePath}`
      : "Level: 1 | Rank: F | Path: None";

    const fullSystem = [
      systemPresets,
      genreInstructions,
      `WORLD STATE:\n${worldStateStr}`,
      memorySummaries ? `RECENT MEMORIES:\n${memorySummaries}` : "",
      charRoster ? `ACTIVE CHARACTERS:\n${charRoster}` : "",
      `PROGRESSION:\n${progressionStr}`,
    ]
      .filter(Boolean)
      .join("\n\n---\n\n");

    const result = await InferenceService.infer({
      systemPrompt: fullSystem,
      userMessage: userAction || "Continue the story.",
      maxTokens: 1200,
      temperature: 0.85,
      onToken,
    });

    if (!result.success) return null;

    const parsed = parseModelOutput(result.text);

    // Persist the scene
    const scenes = await StorageService.getScenes(this.novel.id, this.novel.activeTimelineId);
    const sceneIndex = scenes.length;

    const scene: Scene = {
      id: StorageService.uid(),
      novelId: this.novel.id,
      timelineId: this.novel.activeTimelineId,
      chapterId: "",
      index: sceneIndex,
      content: parsed.bubbles.map((b) => b.text).join("\n"),
      rawOutput: result.text,
      location: parsed.location,
      interactionMode: parsed.interactionMode,
      choices: parsed.choices,
      userAction,
      createdAt: Date.now(),
    };
    await StorageService.saveScene(scene);

    // Save memory
    const memory: Memory = {
      id: StorageService.uid(),
      novelId: this.novel.id,
      timelineId: this.novel.activeTimelineId,
      sceneIndex,
      summary: parsed.bubbles
        .filter((b) => b.type === "narrator")
        .map((b) => b.text)
        .join(" ")
        .substring(0, 200),
      characters: parsed.bubbles.filter((b) => b.speakerUid).map((b) => b.speakerUid!),
      location: parsed.location,
      emotionalTone: parsed.emotionState ?? "neutral",
      createdAt: Date.now(),
    };
    await StorageService.saveMemory(memory);

    // Handle new characters
    for (const name of parsed.newCharacters) {
      const existingChars = await StorageService.getCharacters(this.novel.id);
      const uid = `char_${String(existingChars.length + 1).padStart(3, "0")}`;
      const colors = BUBBLE_COLORS;
      const color = colors[existingChars.length % colors.length];
      await StorageService.saveCharacter({
        id: StorageService.uid(),
        novelId: this.novel.id,
        uid,
        name,
        age: "Unknown",
        gender: "unknown",
        role: "character",
        status: "active",
        affiliation: "Unknown",
        relationship: "neutral",
        traits: [],
        secrets: [],
        firstAppeared: sceneIndex,
        portraitPath: "",
        bubbleColor: color,
        metadata: {},
      });
      await StorageService.setBubbleColor(this.novel.id, uid, color);
    }

    // Update world state
    const updatedWorld = { ...this.worldState };
    if (parsed.location !== "Unknown") {
      updatedWorld.currentLocation = parsed.location;
      const locations = (updatedWorld.establishedLocations as string[]) ?? [];
      if (!locations.includes(parsed.location)) {
        updatedWorld.establishedLocations = [...locations, parsed.location];
      }
    }
    updatedWorld.currentScene = sceneIndex;
    (updatedWorld.sceneCountSinceChapter as number) ? ((updatedWorld.sceneCountSinceChapter as number) + 1) : 1;
    if (parsed.worldEvents.length > 0) {
      updatedWorld.worldEvents = [
        ...((updatedWorld.worldEvents as string[]) ?? []),
        ...parsed.worldEvents,
      ];
    }
    this.worldState = updatedWorld;
    await StorageService.saveWorldState(this.novel.id, updatedWorld);

    return parsed;
  }

  async generateChapterSummary(scenesSummaries: string[]): Promise<{ title: string; summary: string }> {
    const result = await InferenceService.inferJSON(
      `Generate a chapter title and summary from these scene events:\n${scenesSummaries.join("\n")}\n\nOutput JSON: {"title": "Chapter X: Title", "summary": "2-3 sentence summary"}`
    );
    return {
      title: (result.title as string) ?? "Chapter",
      summary: (result.summary as string) ?? "",
    };
  }

  async generateSkill(genre: string, rarity?: string): Promise<Record<string, unknown>> {
    const genreDef = GENRE_MAP[genre];
    const genreName = genreDef?.name ?? genre;
    const result = await InferenceService.inferJSON(
      `Generate ONE unique skill for a ${genreName} story character. Output ONLY JSON:
{"name":"...","description":"...","effects":["effect1","effect2"],"rarity":"${rarity ?? "common"}","evolution_hint":"..."}`
    );

    if (!result.name) {
      const fallbacks = genreDef?.fallbackSkills ?? ["Survivor's Instinct"];
      const pick = fallbacks[Math.floor(Math.random() * fallbacks.length)];
      return {
        name: pick,
        description: `A powerful ${genreName} ability born of hardship.`,
        effects: ["Enhances combat effectiveness"],
        rarity: "common",
        evolution_hint: "Master this skill to unlock its true potential.",
      };
    }

    return result;
  }

  async selectPilotChoice(choices: string[], context: string): Promise<number> {
    const prompt = `${PresetService.getPilotPresets()}

Context: ${context}
Available choices:
${choices.map((c, i) => `${i}. ${c}`).join("\n")}

Which choice index best serves the narrative? Output ONLY a single integer (0-based index).`;

    const result = await InferenceService.infer({
      systemPrompt: PresetService.getPilotPresets(),
      userMessage: `Given the context, select a choice index (0-${choices.length - 1}): ${choices.map((c, i) => `[${i}] ${c}`).join(" | ")}`,
      maxTokens: 10,
    });

    const match = result.text.match(/\d+/);
    if (match) {
      const idx = parseInt(match[0], 10);
      if (idx >= 0 && idx < choices.length) return idx;
    }
    return 0;
  }

  async answerAskEden(question: string): Promise<string> {
    const memories = await StorageService.getMemories(this.novel.id, this.novel.activeTimelineId);
    const characters = await StorageService.getCharacters(this.novel.id);
    const chapters = await StorageService.getChapters(this.novel.id);

    const context = [
      `Novel: ${this.novel.title} (${this.novel.genre})`,
      `Chapters: ${chapters.map((c) => c.title).join(", ")}`,
      `Characters: ${characters.map((c) => `${c.name} (${c.role})`).join(", ")}`,
      `Recent events: ${memories.slice(0, 5).map((m) => m.summary).join("; ")}`,
    ].join("\n");

    const result = await InferenceService.infer({
      systemPrompt: PresetService.getAskEdenPresets() + "\n\nSTORY CONTEXT:\n" + context,
      userMessage: question,
      maxTokens: 400,
    });

    return result.text || "I don't have enough information to answer that yet.";
  }
}
