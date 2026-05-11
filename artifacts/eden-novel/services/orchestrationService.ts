import { StorageService, type Novel, type Scene, type Memory, type ProgressionData } from "./storageService";
import { InferenceService } from "./inferenceService";
import { PresetService } from "./presetService";
import { parseModelOutput, type ParsedScene, type CharacterMeta } from "./tagParser";
import { GENRE_MAP } from "@/constants/genres";
import { BUBBLE_COLORS } from "@/constants/bubbleColors";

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
      .map((m) => `[Scene ${m.sceneIndex}] ${m.summary}`)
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
      characters: [...new Set(parsed.bubbles.filter((b) => b.speakerUid).map((b) => b.speakerUid!))],
      location: parsed.location,
      emotionalTone: parsed.emotionState ?? "neutral",
      createdAt: Date.now(),
    };
    await StorageService.saveMemory(memory);

    // Handle new characters — prefer full metadata from JSON, fall back to name-only entries
    await this.processNewCharacters(parsed.newCharacterMeta, parsed.newCharacters);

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
    const sceneCount = ((updatedWorld.sceneCountSinceChapter as number) ?? 0) + 1;
    updatedWorld.sceneCountSinceChapter = sceneCount;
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

  /**
   * Process new characters from model output.
   * Priority: full metadata (with uid from model) > name-only (auto-generate uid)
   */
  private async processNewCharacters(
    metaList: CharacterMeta[],
    nameOnlyList: string[]
  ): Promise<void> {
    const existingChars = await StorageService.getCharacters(this.novel.id);
    const existingUids = new Set(existingChars.map((c) => c.uid));
    const colorList = BUBBLE_COLORS;

    // Process full-metadata characters first
    for (const meta of metaList) {
      if (existingUids.has(meta.uid)) continue; // Already exists — skip

      const charCount = existingChars.length + [...existingUids].filter((u) => !existingChars.find((c) => c.uid === u)).length;
      const color = colorList[existingChars.length % colorList.length];

      await StorageService.saveCharacter({
        id: StorageService.uid(),
        novelId: this.novel.id,
        uid: meta.uid,
        name: meta.name,
        age: meta.age,
        gender: meta.gender,
        role: meta.role,
        status: "active",
        affiliation: meta.affiliation,
        relationship: "neutral",
        traits: meta.traits,
        secrets: [],
        firstAppeared: 0,
        portraitPath: this.resolvePortrait(meta.gender, meta.role),
        bubbleColor: color,
        metadata: {},
      });
      await StorageService.setBubbleColor(this.novel.id, meta.uid, color);
      existingUids.add(meta.uid);
      existingChars.push({} as any); // Bump count for color cycling
    }

    // Process name-only characters (no UID in model output — auto-generate)
    for (const name of nameOnlyList) {
      // Check if a character with this name already exists
      const exists = existingChars.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (exists) continue;

      const uid = `char_${String(existingUids.size + 1).padStart(3, "0")}`;
      const color = colorList[existingChars.length % colorList.length];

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
        firstAppeared: 0,
        portraitPath: "",
        bubbleColor: color,
        metadata: {},
      });
      await StorageService.setBubbleColor(this.novel.id, uid, color);
      existingUids.add(uid);
      existingChars.push({} as any);
    }
  }

  private resolvePortrait(gender: string, role: string): string {
    // Returns path into assets/genres/<genre>/<subfolder>/
    // Actual portrait files would be placed by the user
    const g = gender.toLowerCase();
    if (g === "female") return "placeholder_female";
    if (g === "male") return "placeholder_male";
    return "";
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
