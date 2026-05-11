import type { InteractionMode, ParsedTag } from "@/constants/tags";

export interface ParsedBubble {
  type: "narrator" | "character" | "choice" | "system";
  speakerUid?: string;
  text: string;
  style?: "bold" | "italic" | "whisper" | "thought" | "normal";
}

export interface ParsedScene {
  location: string;
  interactionMode: InteractionMode;
  bubbles: ParsedBubble[];
  choices: string[];
  levelUp: boolean;
  levelUpData?: Record<string, unknown>;
  newCharacters: string[];
  characterUpdates: Array<{ uid: string; field: string; value: string }>;
  chapterEnd: boolean;
  pilotPause?: string;
  skillUnlock?: string;
  worldEvents: string[];
  factionChanges: Array<{ name: string; value: string }>;
  relationshipUpdates: Array<{ uid: string; type: string; value: string }>;
  emotionState?: string;
}

const TAG_REGEX = /\/\*\*([^*]+)\*\*\//g;

function parseTagStr(tagStr: string): ParsedTag {
  const colonIdx = tagStr.indexOf(":");
  if (colonIdx === -1) return { type: tagStr.trim() };
  const type = tagStr.substring(0, colonIdx).trim();
  const value = tagStr.substring(colonIdx + 1).trim();
  const params = value.split(":").map((p) => p.trim());
  return { type, value: params[0], params };
}

export function parseModelOutput(raw: string): ParsedScene {
  const scene: ParsedScene = {
    location: "Unknown",
    interactionMode: "cinematic",
    bubbles: [],
    choices: [],
    levelUp: false,
    newCharacters: [],
    characterUpdates: [],
    chapterEnd: false,
    worldEvents: [],
    factionChanges: [],
    relationshipUpdates: [],
  };

  const lines = raw.split("\n");
  let currentSpeakerUid: string | undefined;
  let currentStyle: ParsedBubble["style"] = "normal";
  let insideScene = false;
  let pendingText = "";

  function flushPending() {
    const trimmed = pendingText.trim();
    if (!trimmed) { pendingText = ""; return; }
    if (currentSpeakerUid) {
      scene.bubbles.push({ type: "character", speakerUid: currentSpeakerUid, text: trimmed, style: currentStyle });
    } else {
      scene.bubbles.push({ type: "narrator", text: trimmed, style: "italic" });
    }
    pendingText = "";
  }

  for (const line of lines) {
    const tagMatches = [...line.matchAll(TAG_REGEX)];

    if (tagMatches.length === 0) {
      if (insideScene && line.trim()) {
        pendingText += (pendingText ? "\n" : "") + line.trim();
      }
      continue;
    }

    let lastIndex = 0;
    for (const match of tagMatches) {
      const beforeTag = line.substring(lastIndex, match.index).trim();
      if (beforeTag && insideScene) {
        pendingText += (pendingText ? "\n" : "") + beforeTag;
      }
      lastIndex = (match.index ?? 0) + match[0].length;

      const tag = parseTagStr(match[1]);

      switch (tag.type) {
        case "scene_start":
          insideScene = true;
          break;
        case "scene_end":
          flushPending();
          insideScene = false;
          break;
        case "location":
        case "location_change":
          flushPending();
          if (tag.value) scene.location = tag.value;
          break;
        case "interaction_mode":
          if (tag.value) scene.interactionMode = tag.value as InteractionMode;
          break;
        case "speaker_uid":
          flushPending();
          currentSpeakerUid = tag.value;
          currentStyle = "normal";
          break;
        case "choice": {
          const afterTag = line.substring(lastIndex).trim();
          if (afterTag) {
            scene.choices.push(afterTag);
            scene.bubbles.push({ type: "choice", text: afterTag });
          }
          lastIndex = line.length;
          break;
        }
        case "level_up":
          if (tag.value === "true") scene.levelUp = true;
          break;
        case "new_character":
          if (tag.value) scene.newCharacters.push(tag.value);
          break;
        case "character_update":
          if (tag.params && tag.params.length >= 3) {
            scene.characterUpdates.push({ uid: tag.params[0], field: tag.params[1], value: tag.params[2] });
          }
          break;
        case "chapter_end":
          scene.chapterEnd = true;
          break;
        case "pilot_pause":
          scene.pilotPause = tag.value;
          break;
        case "skill_unlock":
          scene.skillUnlock = tag.value;
          break;
        case "world_event":
          if (tag.value) scene.worldEvents.push(tag.value);
          break;
        case "faction_change":
          if (tag.params && tag.params.length >= 2) {
            scene.factionChanges.push({ name: tag.params[0], value: tag.params[1] });
          }
          break;
        case "relationship_update":
          if (tag.params && tag.params.length >= 3) {
            scene.relationshipUpdates.push({ uid: tag.params[0], type: tag.params[1], value: tag.params[2] });
          }
          break;
        case "emotion":
          scene.emotionState = tag.value;
          break;
        case "bold": currentStyle = "bold"; break;
        case "endbold": currentStyle = "normal"; break;
        case "italic": currentStyle = "italic"; break;
        case "enditalic": currentStyle = "normal"; break;
        case "whisper": currentStyle = "whisper"; break;
        case "endwhisper": currentStyle = "normal"; break;
        case "thought": currentStyle = "thought"; break;
        case "endthought": currentStyle = "normal"; break;
        default:
          break;
      }
    }

    const afterAll = line.substring(lastIndex).trim();
    if (afterAll && insideScene) {
      pendingText += (pendingText ? "\n" : "") + afterAll;
    }
  }

  if (pendingText.trim() && insideScene) {
    flushPending();
  }

  if (scene.choices.length === 0 && scene.interactionMode === "decision") {
    scene.interactionMode = "cinematic";
  }

  // Try to extract JSON level up data
  if (scene.levelUp) {
    const jsonMatch = raw.match(/\{[^}]*"rank_before"[^}]*\}/s);
    if (jsonMatch) {
      try {
        scene.levelUpData = JSON.parse(jsonMatch[0]);
      } catch {
        // ignore
      }
    }
  }

  return scene;
}
