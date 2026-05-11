import type { InteractionMode, ParsedTag } from "@/constants/tags";

export interface ParsedBubble {
  type: "narrator" | "character" | "choice" | "system";
  speakerUid?: string;
  text: string;
  style?: "bold" | "italic" | "whisper" | "thought" | "normal";
}

export interface CharacterMeta {
  uid: string;
  name: string;
  gender: string;
  role: string;
  age: string;
  traits: string[];
  affiliation: string;
}

export interface ParsedScene {
  location: string;
  interactionMode: InteractionMode;
  bubbles: ParsedBubble[];
  choices: string[];
  levelUp: boolean;
  levelUpData?: Record<string, unknown>;
  /** Legacy: just names, from tags without JSON metadata */
  newCharacters: string[];
  /** Full character metadata parsed from JSON blocks after new_character tags */
  newCharacterMeta: CharacterMeta[];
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

/**
 * Tries to find and parse a JSON object anywhere in the given raw string.
 * Returns null if no valid JSON object is found.
 */
function extractFirstJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  if (start === -1) return null;
  // Walk forward to find a matching closing brace
  let depth = 0;
  let end = -1;
  for (let i = start; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}") {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  if (end === -1) return null;
  try {
    return JSON.parse(text.substring(start, end + 1));
  } catch {
    return null;
  }
}

export function parseModelOutput(raw: string): ParsedScene {
  const scene: ParsedScene = {
    location: "Unknown",
    interactionMode: "cinematic",
    bubbles: [],
    choices: [],
    levelUp: false,
    newCharacters: [],
    newCharacterMeta: [],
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
  // After seeing a new_character tag, we watch the next few lines for a JSON metadata block
  let pendingNewCharName: string | null = null;
  let pendingNewCharLineBuffer = "";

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

  function tryFlushNewCharMeta() {
    if (!pendingNewCharName) return;
    const json = extractFirstJson(pendingNewCharLineBuffer);
    if (json && json.uid) {
      scene.newCharacterMeta.push({
        uid: String(json.uid),
        name: String(json.name ?? pendingNewCharName),
        gender: String(json.gender ?? "unknown"),
        role: String(json.role ?? "character"),
        age: String(json.age ?? "Unknown"),
        traits: Array.isArray(json.traits) ? json.traits.map(String) : [],
        affiliation: String(json.affiliation ?? "Unknown"),
      });
    } else {
      // No JSON metadata found — record name only, uid will be auto-generated
      scene.newCharacters.push(pendingNewCharName);
    }
    pendingNewCharName = null;
    pendingNewCharLineBuffer = "";
  }

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const tagMatches = [...line.matchAll(TAG_REGEX)];

    // If we're collecting lines for a new_character JSON block
    if (pendingNewCharName !== null) {
      // Stop collecting if we hit another tag line (next scene element)
      const hasOtherTag = tagMatches.some((m) => {
        const t = parseTagStr(m[1]);
        return t.type !== "new_character";
      });
      if (hasOtherTag || pendingNewCharLineBuffer.length > 800) {
        tryFlushNewCharMeta();
        // Fall through to process this line normally
      } else {
        pendingNewCharLineBuffer += "\n" + line;
        // If this line contains a closing brace, try to parse now
        if (line.includes("}")) {
          const json = extractFirstJson(pendingNewCharLineBuffer);
          if (json && json.uid) {
            tryFlushNewCharMeta();
          }
        }
        continue;
      }
    }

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
          tryFlushNewCharMeta();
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
          // If pending new_char metadata, try to flush before switching speaker
          if (pendingNewCharName) tryFlushNewCharMeta();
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
          if (tag.value) {
            // Start collecting lines for JSON metadata
            pendingNewCharName = tag.value;
            // Include the rest of this line (JSON may start on same line)
            pendingNewCharLineBuffer = line.substring(lastIndex);
          }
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
  tryFlushNewCharMeta();

  if (scene.choices.length === 0 && scene.interactionMode === "decision") {
    scene.interactionMode = "cinematic";
  }

  // Extract JSON level up data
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
