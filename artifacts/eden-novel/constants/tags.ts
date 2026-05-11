export const TAGS = {
  SCENE_START: "scene_start",
  SCENE_END: "scene_end",
  LOCATION: "location",
  LOCATION_CHANGE: "location_change",
  INTERACTION_MODE: "interaction_mode",
  SPEAKER_UID: "speaker_uid",
  CHOICE: "choice",
  LEVEL_UP: "level_up",
  NEW_CHARACTER: "new_character",
  CHARACTER_UPDATE: "character_update",
  CHAPTER_END: "chapter_end",
  PILOT_PAUSE: "pilot_pause",
  EMOTION: "emotion",
  PAUSE: "pause",
  BOLD: "bold",
  ENDBOLD: "endbold",
  ITALIC: "italic",
  ENDITALIC: "enditalic",
  WHISPER: "whisper",
  ENDWHISPER: "endwhisper",
  THOUGHT: "thought",
  ENDTHOUGHT: "endthought",
  RELATIONSHIP_UPDATE: "relationship_update",
  SKILL_UNLOCK: "skill_unlock",
  WORLD_EVENT: "world_event",
  FACTION_CHANGE: "faction_change",
} as const;

export type InteractionMode = "cinematic" | "decision" | "roleplay" | "passive";

export interface ParsedTag {
  type: string;
  value?: string;
  params?: string[];
}
