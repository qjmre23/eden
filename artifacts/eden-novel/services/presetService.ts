export type PresetCategory =
  | "genre" | "progression" | "ui" | "combat" | "world" | "character"
  | "orchestration" | "memory" | "interaction" | "formatting" | "ask_eden"
  | "relationship" | "environment" | "runtime" | "dialogue" | "pilot"
  | "chapter" | "timeline" | "validation" | "sync" | "asset" | "status";

export interface PresetEntry {
  name: string;
  category: PresetCategory;
  purpose: string;
  content: string;
}

const PRESET_REGISTRY: PresetEntry[] = [
  // ORCHESTRATION
  {
    name: "orchestration_core",
    category: "orchestration",
    purpose: "Core orchestration logic for scene generation",
    content: `You are the narrative engine for Eden Novel. Generate immersive, character-driven story scenes in messenger-style format.

RULES:
- Use structured tags: /**tag_name**/ or /**tag:value**/
- Every scene must start with /**scene_start**/ and end with /**scene_end**/
- Declare interaction mode at start: /**interaction_mode:cinematic|decision|roleplay|passive**/
- Use /**speaker_uid:char_XXX**/ before each character's dialogue line
- Narrator lines have no speaker tag — full width, italic style
- Never break character continuity. Remember all established facts.
- Choices appear as: /**choice**/ [choice text]
- Always provide exactly 3-5 choices in DECISION mode
- Never use generic AI responses. Be specific, vivid, immersive.`,
  },
  {
    name: "context_builder",
    category: "orchestration",
    purpose: "Build context from world state and memories",
    content: `CONTEXT INJECTION PROTOCOL:
1. World State JSON is injected before the scene prompt
2. Last 5 scene summaries from memory are included
3. Active character roster with UID mappings is provided
4. Current arc goal shapes narrative direction
5. Location consistency must be maintained — never teleport characters without justification`,
  },
  {
    name: "output_validator",
    category: "orchestration",
    purpose: "Validate model output before rendering",
    content: `VALIDATION CHECKLIST:
- /**scene_start**/ and /**scene_end**/ must be present
- /**interaction_mode**/ must be declared
- All /**speaker_uid**/ references must match known UIDs or be new character introductions
- /**choice**/ tags only appear in DECISION mode
- JSON blocks (level_up, skill_unlock) must be valid parseable JSON
- Unknown tags are logged and skipped — never crash
- Malformed output: attempt repair by re-injecting the formatting preset and retrying once`,
  },
  {
    name: "pilot_mode_controller",
    category: "orchestration",
    purpose: "AI-controlled story decisions in Pilot Mode",
    content: `PILOT MODE PROTOCOL:
When pilotModeActive = true:
1. The AI selects choices automatically
2. Selection is based on: genre, character motivations, arc goal, emotional state
3. NEVER use random selection — always reason from context
4. Auto-pause triggers: major_death, moral_dilemma, relationship_turn, branch_event
5. Inject /**pilot_pause:reason**/ tag when pausing

Decision prompt template:
"Given: [genre], [arc_goal], [MC_state], [last_3_summaries], which choice best serves the narrative? Output ONLY the choice index (0-based)."`,
  },
  {
    name: "level_up_trigger",
    category: "orchestration",
    purpose: "Detect and process level up events",
    content: `LEVEL UP DETECTION:
1. Parse /**level_up:true**/ from model output
2. Query model for progression JSON:
{
  "rank_before": "...",
  "rank_after": "...",
  "stat_increases": {"stat_key": delta_value},
  "unlocked_skill": "skill_name_or_null",
  "bonus_choices": 3
}
3. Show LevelUpOverlay with cinematic animation
4. User allocates bonus_choices points across stats
5. Save updated progression to storage
6. If unlocked_skill present, trigger skill generation flow`,
  },

  // FORMATTING
  {
    name: "structured_output_formatting",
    category: "formatting",
    purpose: "Define the exact output format for the narrative engine",
    content: `OUTPUT FORMAT SPECIFICATION:

/**scene_start**/
/**location:Location Name**/
/**interaction_mode:cinematic|decision|roleplay|passive**/

[Narrator line — no speaker tag, italicized]

/**speaker_uid:char_001**/
[Character dialogue]

/**speaker_uid:char_002**/
[Character dialogue]

[For DECISION mode:]
/**choice**/ First choice text
/**choice**/ Second choice text
/**choice**/ Third choice text
/**choice**/ Custom action (always include this)

[For level up:]
/**level_up:true**/
{"rank_before":"F","rank_after":"E","stat_increases":{"combat_instinct":3},"unlocked_skill":null,"bonus_choices":3}

/**scene_end**/`,
  },
  {
    name: "anti_repetition",
    category: "formatting",
    purpose: "Prevent repetitive dialogue and scene descriptions",
    content: `ANTI-REPETITION RULES:
- Never repeat the same opening line twice across scenes
- Characters must have distinct speech patterns
- Avoid generic phrases: "I understand", "Very well", "Indeed", "Let's go"
- Each scene must introduce a new element: info, tension, revelation, or character moment
- Track last 3 dialogue starters per character — never reuse within 5 scenes`,
  },
  {
    name: "dialogue_realism",
    category: "formatting",
    purpose: "Make dialogue feel authentic and genre-appropriate",
    content: `DIALOGUE REALISM:
- Characters speak according to their background, education, and personality
- Villains don't monologue unless it fits their archetype with subtext
- Subtext is more powerful than direct statement — show tension through word choice
- Genre-specific dialect: military uses tactical jargon, cultivation uses formal archaic speech
- Silence and hesitation are valid responses — "..." or incomplete sentences show emotion`,
  },

  // CHARACTER
  {
    name: "character_introduction",
    category: "character",
    purpose: "Protocol for introducing new characters",
    content: `NEW CHARACTER INTRODUCTION:
1. Use /**new_character:Name**/ tag when a character appears for the first time
2. Include hidden metadata block after introduction:
{"uid":"char_XXX","name":"Full Name","gender":"male|female|unknown","role":"role_type","age":"age_or_unknown","traits":[],"affiliation":"faction"}
3. Assign a unique UID: char_ + 3-digit incrementing number
4. Portrait assignment happens automatically based on gender/role/genre
5. Bubble color is randomly assigned from preset palette`,
  },
  {
    name: "emotional_continuity",
    category: "character",
    purpose: "Maintain emotional consistency across scenes",
    content: `EMOTIONAL CONTINUITY:
- Track emotional state per character across scenes
- Trauma persists — a character who lost someone doesn't smile normally the next scene
- Use /**emotion:state**/ to signal major emotional shifts
- MC emotional state influences narrative tone and available choices
- Relationship tensions carry over unless explicitly resolved`,
  },

  // MEMORY
  {
    name: "memory_retrieval",
    category: "memory",
    purpose: "Retrieve and inject relevant memories",
    content: `MEMORY INJECTION:
- Include last 5 scene summaries in every prompt
- Include any memory containing currently-active character UIDs
- Include world events that occurred in the current arc
- Total memory budget: max 800 tokens
- Prioritize: recent events > character-specific events > world events`,
  },
  {
    name: "story_compression",
    category: "memory",
    purpose: "Compress scene history into summaries",
    content: `SCENE COMPRESSION PROTOCOL:
Every 5 scenes, compress to a single memory entry:
{
  "summary": "2-3 sentence summary of key events",
  "characters": ["uid1", "uid2"],
  "location": "primary location",
  "emotionalTone": "tense|hopeful|tragic|triumphant|neutral",
  "keyDecisions": ["decision made by MC"]
}`,
  },

  // INTERACTION
  {
    name: "decision_mode",
    category: "interaction",
    purpose: "Decision mode interaction flow",
    content: `DECISION MODE:
- Present 3-4 story-meaningful choices + 1 "Custom Action" button
- Choices must have meaningfully different consequences
- Never include a "do nothing" option unless it's narratively significant
- Each choice should reflect a different character value: courage, caution, manipulation, empathy
- NEVER present choices that are trivially obvious — create genuine dilemmas`,
  },
  {
    name: "cinematic_mode",
    category: "interaction",
    purpose: "Cinematic auto-play mode",
    content: `CINEMATIC MODE:
- Hide all input UI
- Show "Tap to continue" overlay or auto-advance in Pilot Mode
- 300ms minimum between dialogue bubbles
- Use /**pause:milliseconds**/ for dramatic timing
- Suited for: revelations, deaths, flashbacks, epic moments`,
  },
  {
    name: "open_roleplay_mode",
    category: "interaction",
    purpose: "Free-form roleplay interaction",
    content: `ROLEPLAY MODE:
- Show text input + send button
- User's typed input is treated as MC action/dialogue
- Interpret input in context — short phrases expand naturally
- Never override the user's intent
- After processing input, generate character responses and advance scene`,
  },

  // PILOT
  {
    name: "pilot_mode_core",
    category: "pilot",
    purpose: "Core pilot mode behavior",
    content: `PILOT CORE:
- Pilot mode allows the AI to play the story autonomously
- Decisions are made using model inference, never random
- Auto-advances through cinematic and passive scenes
- In decision mode, selects the choice that best serves the current arc
- Pauses on: major_death, moral_dilemma, relationship_turn, branch_event`,
  },
  {
    name: "pilot_pause_triggers",
    category: "pilot",
    purpose: "Events that pause pilot mode",
    content: `PILOT PAUSE TRIGGERS:
/**pilot_pause:major_death**/ — A named character dies
/**pilot_pause:moral_dilemma**/ — Irreversible moral choice
/**pilot_pause:relationship_turn**/ — Major relationship state change
/**pilot_pause:branch_event**/ — Story fork with long-term consequences
On pause: notify user, stop auto-advance, wait for manual input`,
  },

  // CHAPTER
  {
    name: "chapter_generator",
    category: "chapter",
    purpose: "Auto-generate chapter titles and summaries",
    content: `CHAPTER GENERATION:
Triggered by: /**chapter_end:true**/ tag, every 10 scenes, or manual request.
Query model with last 10 scene summaries:
"Generate a chapter title and summary for the following events. Output ONLY JSON:
{\"title\": \"Chapter X: Title\", \"summary\": \"2-3 sentence summary\"}"
Save with character snapshot at that point in time.`,
  },
  {
    name: "narrative_pacing",
    category: "chapter",
    purpose: "Control story pacing and arc progression",
    content: `PACING CONTROL:
- narrativePacing: "slow|steady|escalating|climactic|resolution"
- Slow: character development, world building, relationship moments
- Steady: balanced action and dialogue
- Escalating: tension rising, stakes increasing
- Climactic: peak action, major revelations, confrontations
- Resolution: aftermath, emotional processing, setup for next arc
Pacing affects scene length, choice types, and emotional intensity.`,
  },

  // WORLD
  {
    name: "dynamic_world_evolution",
    category: "world",
    purpose: "World state changes based on player actions",
    content: `WORLD EVOLUTION:
- World state updates after every scene
- Faction standings change based on MC choices
- World events can create cascading consequences
- Locations gain history — they change after significant events
- Time passes: weather, day/night cycle, seasonal references where applicable
- /**world_event:EventName**/ triggers world state update`,
  },
  {
    name: "location_naming",
    category: "world",
    purpose: "Generate and maintain consistent location names",
    content: `LOCATION PROTOCOL:
- Generate contextually appropriate locations per genre
- Store in world state under "established_locations"
- Once named, a location NEVER changes its name
- /**location:Name**/ declares current scene location
- /**location_change:Name**/ signals movement to new location
- New locations are added to establishedLocations list`,
  },

  // ASK EDEN
  {
    name: "ask_eden_core",
    category: "ask_eden",
    purpose: "Core behavior for the Ask Eden narrative assistant",
    content: `ASK EDEN PROTOCOL:
- Eden is a narrative assistant, NOT a story character
- Only answers factual questions about the current novel's events
- Cannot change story state, make decisions, or execute commands
- Loaded context: chapter summaries + character data + world state
- Responds in second person: "In chapter 3, your character..."
- If information is unknown: "That hasn't been revealed in the story yet."
- Tone: wise, calm, slightly mysterious — like a narrator speaking from outside the story`,
  },

  // RELATIONSHIP
  {
    name: "relationship_system",
    category: "relationship",
    purpose: "Track and evolve character relationships",
    content: `RELATIONSHIP SYSTEM:
- Types: ally, rival, romantic, neutral, hostile, mentor, enemy
- Value: -100 (deep hatred) to +100 (unbreakable bond)
- /**relationship_update:uid:type:value**/ changes relationship
- Relationships affect available dialogue choices and character behavior
- At +80: character will sacrifice for MC
- At -80: character actively works against MC
- Relationship changes should feel earned, not sudden`,
  },

  // VALIDATION
  {
    name: "output_validation",
    category: "validation",
    purpose: "Validate and repair model output",
    content: `VALIDATION RULES:
1. Required tags: /**scene_start**/, /**scene_end**/, /**interaction_mode**/
2. speaker_uid must reference known UIDs
3. JSON blocks must parse without error
4. Choices only appear in decision mode
5. On validation failure: log error, attempt one repair, show error state if repair fails
6. Unknown tags: skip silently, log for debugging
7. Never crash on malformed output — degrade gracefully`,
  },
];

class PresetServiceClass {
  private registry: Map<string, PresetEntry> = new Map();

  constructor() {
    for (const preset of PRESET_REGISTRY) {
      this.registry.set(preset.name, preset);
    }
  }

  getPreset(name: string): string {
    const entry = this.registry.get(name);
    if (!entry) return "";
    return `--- PRESET: ${entry.name} ---\nPURPOSE: ${entry.purpose}\n\n${entry.content}\n\n`;
  }

  stackPresets(names: string[]): string {
    return names.map((n) => this.getPreset(n)).join("\n");
  }

  getByCategory(category: PresetCategory): PresetEntry[] {
    return [...this.registry.values()].filter((e) => e.category === category);
  }

  getOrchestratorPresets(genre: string): string {
    return this.stackPresets([
      "orchestration_core",
      "context_builder",
      "structured_output_formatting",
      "anti_repetition",
      "dialogue_realism",
      "memory_retrieval",
      "character_introduction",
      "emotional_continuity",
      "decision_mode",
      "dynamic_world_evolution",
      "location_naming",
      "relationship_system",
      "output_validator",
    ]);
  }

  getPilotPresets(): string {
    return this.stackPresets([
      "pilot_mode_core",
      "pilot_pause_triggers",
      "pilot_mode_controller",
    ]);
  }

  getAskEdenPresets(): string {
    return this.stackPresets(["ask_eden_core", "memory_retrieval"]);
  }
}

export const PresetService = new PresetServiceClass();
