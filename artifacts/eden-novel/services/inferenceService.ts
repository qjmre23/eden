import { StorageService } from "./storageService";

export interface InferenceOptions {
  systemPrompt: string;
  userMessage: string;
  maxTokens?: number;
  temperature?: number;
  onToken?: (token: string) => void;
}

export interface InferenceResult {
  text: string;
  success: boolean;
  error?: string;
}

// Genre-specific character name pools for the demo engine
const GENRE_CHARACTERS: Record<string, Array<{ name: string; role: string; gender: string; traits: string[]; affiliation: string; age: string }>> = {
  zombie: [
    { name: "Marcus Vane", role: "survivor leader", gender: "male", traits: ["ruthless", "pragmatic", "scarred"], affiliation: "The Compound", age: "38" },
    { name: "Sera Kolb", role: "medic", gender: "female", traits: ["cautious", "intelligent", "haunted"], affiliation: "The Compound", age: "29" },
    { name: "Dax", role: "scout", gender: "male", traits: ["reckless", "loyal", "fast"], affiliation: "Freelancer", age: "24" },
  ],
  cultivation: [
    { name: "Elder Jiang Wuchen", role: "sect elder", gender: "male", traits: ["mysterious", "ancient", "calculating"], affiliation: "Azure Sky Sect", age: "Several hundred years" },
    { name: "Yun Xia", role: "senior disciple", gender: "female", traits: ["proud", "talented", "competitive"], affiliation: "Azure Sky Sect", age: "19" },
    { name: "Old Li", role: "merchant", gender: "male", traits: ["jovial", "cunning", "well-connected"], affiliation: "Wandering Merchants Guild", age: "55" },
  ],
  school: [
    { name: "Kaito Mori", role: "student council president", gender: "male", traits: ["charismatic", "ambitious", "secretive"], affiliation: "Shinkawa Academy", age: "17" },
    { name: "Hana Ishida", role: "classmate", gender: "female", traits: ["kind", "observant", "artistic"], affiliation: "Class 2-B", age: "16" },
    { name: "Sensei Ryuken", role: "homeroom teacher", gender: "male", traits: ["stern", "fair", "perceptive"], affiliation: "Shinkawa Academy Faculty", age: "42" },
  ],
  cyberpunk: [
    { name: "Nyx", role: "netrunner", gender: "female", traits: ["paranoid", "brilliant", "augmented"], affiliation: "Ghost Cell", age: "26" },
    { name: "Dredd Solan", role: "fixer", gender: "male", traits: ["cool", "dangerous", "well-connected"], affiliation: "The Market", age: "41" },
    { name: "ARIA-7", role: "rogue AI construct", gender: "unknown", traits: ["analytical", "curious", "unpredictable"], affiliation: "None", age: "3 years active" },
  ],
  fantasy: [
    { name: "Seraphine Ashveil", role: "court mage", gender: "female", traits: ["brilliant", "cold", "secretive"], affiliation: "The Arcane Court", age: "34" },
    { name: "Borin Stoneback", role: "blacksmith", gender: "male", traits: ["gruff", "honest", "strong"], affiliation: "Ironhold Guild", age: "52" },
    { name: "Prince Cael", role: "crown prince", gender: "male", traits: ["idealistic", "conflicted", "brave"], affiliation: "Kingdom of Varen", age: "22" },
  ],
  mafia: [
    { name: "Don Salvatore Greco", role: "crime boss", gender: "male", traits: ["composed", "merciless", "cunning"], affiliation: "The Greco Family", age: "61" },
    { name: "Valentina Cruz", role: "consigliere", gender: "female", traits: ["sharp", "loyal", "dangerous"], affiliation: "The Greco Family", age: "38" },
    { name: "Tommy Ferraro", role: "enforcer", gender: "male", traits: ["volatile", "fearless", "protective"], affiliation: "The Greco Family", age: "30" },
  ],
  romance: [
    { name: "Elara Winslow", role: "love interest", gender: "female", traits: ["warm", "guarded", "independent"], affiliation: "Thornfield Publishing", age: "27" },
    { name: "Jin Soo-Hyun", role: "rival", gender: "male", traits: ["confident", "competitive", "hiding something"], affiliation: "Thornfield Publishing", age: "28" },
    { name: "Margot", role: "best friend", gender: "female", traits: ["outspoken", "funny", "protective"], affiliation: "None", age: "26" },
  ],
  horror: [
    { name: "Father Aldric", role: "priest", gender: "male", traits: ["terrified", "devout", "desperate"], affiliation: "Church of the Veil", age: "58" },
    { name: "Nora Slaine", role: "investigator", gender: "female", traits: ["skeptical", "brave", "haunted"], affiliation: "None", age: "33" },
    { name: "The Keeper", role: "entity", gender: "unknown", traits: ["ancient", "patient", "unknowable"], affiliation: "The Dark Between", age: "Unknown" },
  ],
  detective: [
    { name: "Vera Mace", role: "detective", gender: "female", traits: ["sharp", "cynical", "relentless"], affiliation: "NYPD Cold Case", age: "39" },
    { name: "Arlo Penn", role: "informant", gender: "male", traits: ["nervous", "knowledgeable", "untrustworthy"], affiliation: "Street network", age: "31" },
    { name: "Commissioner Hartwell", role: "superior officer", gender: "male", traits: ["political", "impatient", "under pressure"], affiliation: "NYPD", age: "55" },
  ],
  space_scifi: [
    { name: "Commander Zara Osei", role: "fleet commander", gender: "female", traits: ["decisive", "brilliant", "burdened"], affiliation: "Union Fleet", age: "43" },
    { name: "Krix", role: "alien navigator", gender: "unknown", traits: ["calm", "alien", "precise"], affiliation: "Xeth Collective", age: "Unknown" },
    { name: "Dr. Patel", role: "chief engineer", gender: "male", traits: ["nervous", "genius", "overworked"], affiliation: "Union Fleet", age: "36" },
  ],
  military_war: [
    { name: "Sergeant Holt", role: "squad leader", gender: "male", traits: ["hard", "experienced", "protective"], affiliation: "3rd Infantry Division", age: "35" },
    { name: "Private Adisa", role: "soldier", gender: "male", traits: ["young", "scared", "determined"], affiliation: "3rd Infantry Division", age: "19" },
    { name: "Colonel Raines", role: "commanding officer", gender: "female", traits: ["tactical", "cold", "mission-focused"], affiliation: "Command HQ", age: "48" },
  ],
  apocalypse: [
    { name: "Rook", role: "survivor", gender: "male", traits: ["cynical", "resourceful", "alone"], affiliation: "None", age: "34" },
    { name: "Mira Soto", role: "group leader", gender: "female", traits: ["determined", "moral", "exhausted"], affiliation: "The Settlement", age: "41" },
    { name: "Ghost", role: "raider", gender: "unknown", traits: ["unpredictable", "dangerous", "enigmatic"], affiliation: "The Reavers", age: "Unknown" },
  ],
  historical: [
    { name: "Lady Isolde of Vren", role: "noble", gender: "female", traits: ["intelligent", "political", "ambitious"], affiliation: "House Vren", age: "24" },
    { name: "Captain Aldus Fern", role: "knight", gender: "male", traits: ["honorable", "battle-worn", "loyal"], affiliation: "Royal Guard", age: "38" },
    { name: "Mirza Darab", role: "merchant", gender: "male", traits: ["shrewd", "wealthy", "traveling"], affiliation: "Eastern Trade Alliance", age: "47" },
  ],
  survival: [
    { name: "Petra Solano", role: "guide", gender: "female", traits: ["experienced", "pragmatic", "quiet"], affiliation: "None", age: "36" },
    { name: "Elan", role: "stranger", gender: "male", traits: ["injured", "mysterious", "grateful"], affiliation: "Unknown", age: "29" },
    { name: "The Old Hunter", role: "hermit", gender: "male", traits: ["wise", "weathered", "cryptic"], affiliation: "The Wilds", age: "67" },
  ],
  superpower: [
    { name: "Atlas", role: "hero", gender: "male", traits: ["powerful", "conflicted", "famous"], affiliation: "Hero Association Class S", age: "28" },
    { name: "Director Shae", role: "organization head", gender: "female", traits: ["calculating", "morally grey", "capable"], affiliation: "Division Zero", age: "45" },
    { name: "Fracture", role: "villain", gender: "unknown", traits: ["destructive", "philosophical", "dangerous"], affiliation: "Null Collective", age: "Unknown" },
  ],
  isekai: [
    { name: "Lirien", role: "elf guide", gender: "female", traits: ["ancient", "graceful", "mysterious"], affiliation: "Forest Kingdom of Sylvara", age: "312 years" },
    { name: "Gideon the Blackguard", role: "antagonist", gender: "male", traits: ["cruel", "powerful", "scheming"], affiliation: "Demon Continent", age: "Unknown" },
    { name: "Pip", role: "spirit companion", gender: "unknown", traits: ["cheerful", "informative", "loyal"], affiliation: "Bound to the protagonist", age: "Ageless" },
  ],
  vampire: [
    { name: "Countess Mireille", role: "ancient vampire", gender: "female", traits: ["elegant", "predatory", "amused"], affiliation: "Old Blood Council", age: "847 years" },
    { name: "Hunter Kael Dris", role: "vampire hunter", gender: "male", traits: ["scarred", "relentless", "bitter"], affiliation: "Order of the Stake", age: "32" },
    { name: "Darian", role: "thrall", gender: "male", traits: ["devoted", "broken", "half-aware"], affiliation: "Countess Mireille", age: "Unknown" },
  ],
  slice_of_life: [
    { name: "Tomo Arakawa", role: "neighbor", gender: "male", traits: ["cheerful", "forgetful", "kind"], affiliation: "Sunfield Apartments", age: "25" },
    { name: "Ms. Haruki", role: "café owner", gender: "female", traits: ["warm", "perceptive", "gentle"], affiliation: "Haruki's Corner Café", age: "50" },
    { name: "Ren Shioda", role: "childhood friend", gender: "female", traits: ["competitive", "honest", "nostalgic"], affiliation: "Sunfield District", age: "24" },
  ],
  thriller: [
    { name: "Handler Moss", role: "handler", gender: "male", traits: ["calculating", "trustworthy surface", "agenda hidden"], affiliation: "Agency", age: "47" },
    { name: "Lila Vex", role: "target", gender: "female", traits: ["frightened", "resourceful", "knows too much"], affiliation: "None", age: "31" },
    { name: "The Asset", role: "assassin", gender: "unknown", traits: ["professional", "silent", "patient"], affiliation: "Unknown", age: "Unknown" },
  ],
  crime_noir: [
    { name: "Mickey Dolan", role: "mob enforcer", gender: "male", traits: ["tired", "violent past", "code of honor"], affiliation: "The Dolan Outfit", age: "44" },
    { name: "Celeste Varo", role: "femme fatale", gender: "female", traits: ["beautiful", "dangerous", "lying"], affiliation: "Unknown", age: "29" },
    { name: "Chief Bauer", role: "corrupt police chief", gender: "male", traits: ["powerful", "corrupt", "politically protected"], affiliation: "City PD", age: "56" },
  ],
};

const FALLBACK_CHARACTERS = [
  { name: "Alder", role: "mysterious stranger", gender: "male", traits: ["quiet", "watchful"], affiliation: "Unknown", age: "Unknown" },
  { name: "Sera", role: "guide", gender: "female", traits: ["intelligent", "cautious"], affiliation: "Unknown", age: "Unknown" },
];

function extractGenreFromPrompt(systemPrompt: string): string {
  const match = systemPrompt.match(/GENRE:\s*([^\n]+)/);
  if (!match) return "fantasy";
  const genreLine = match[1].toLowerCase();
  const known = Object.keys(GENRE_CHARACTERS);
  return known.find((g) => genreLine.includes(g.replace("_", " ")) || genreLine.includes(g)) ?? "fantasy";
}

class InferenceServiceClass {
  private modelPath: string | null = null;
  private isLoaded = false;

  async initialize(): Promise<boolean> {
    const path = await StorageService.getModelPath();
    if (!path) return false;
    this.modelPath = path;
    this.isLoaded = true;
    return true;
  }

  isModelLoaded(): boolean {
    return this.isLoaded;
  }

  getModelPath(): string | null {
    return this.modelPath;
  }

  async infer(options: InferenceOptions): Promise<InferenceResult> {
    if (!this.isLoaded || !this.modelPath) {
      return { text: "", success: false, error: "No model loaded" };
    }

    // Demo mode: generate structured scenes that fully exercise the tag system.
    // Real GGUF inference would replace this body — the integration point is here.
    await new Promise((r) => setTimeout(r, 600 + Math.random() * 400));

    const demoText = this.generateDemoScene(options.systemPrompt, options.userMessage);

    if (options.onToken) {
      const words = demoText.split(" ");
      for (const word of words) {
        options.onToken(word + " ");
        await new Promise((r) => setTimeout(r, 25 + Math.random() * 15));
      }
    }

    return { text: demoText, success: true };
  }

  private generateDemoScene(systemPrompt: string, userMessage: string): string {
    const genre = extractGenreFromPrompt(systemPrompt);
    const pool = GENRE_CHARACTERS[genre] ?? FALLBACK_CHARACTERS;

    // Pick 2 characters for this scene
    const char1 = pool[0];
    const char2 = pool[1] ?? pool[0];

    const uid1 = "char_001";
    const uid2 = "char_002";

    const isFirst = userMessage.toLowerCase().includes("begin") || userMessage.toLowerCase().includes("start");
    const isDecision = !isFirst && Math.random() > 0.45;
    const mode = isDecision ? "decision" : "cinematic";

    const introBlock = isFirst
      ? `/**new_character:${char1.name}**/
{"uid":"${uid1}","name":"${char1.name}","gender":"${char1.gender}","role":"${char1.role}","age":"${char1.age}","traits":${JSON.stringify(char1.traits)},"affiliation":"${char1.affiliation}"}

/**new_character:${char2.name}**/
{"uid":"${uid2}","name":"${char2.name}","gender":"${char2.gender}","role":"${char2.role}","age":"${char2.age}","traits":${JSON.stringify(char2.traits)},"affiliation":"${char2.affiliation}"}

`
      : "";

    const scenes = this.getScenesForGenre(genre, char1.name, char2.name, uid1, uid2, mode);
    const picked = scenes[Math.floor(Math.random() * scenes.length)];

    return `/**scene_start**/
/**location:${picked.location}**/
/**interaction_mode:${mode}**/

${introBlock}${picked.narrator}

/**speaker_uid:${uid1}**/
${picked.line1}

/**speaker_uid:${uid2}**/
${picked.line2}

${picked.narrator2 ? picked.narrator2 + "\n\n" : ""}/**speaker_uid:${uid1}**/
${picked.line3}

${mode === "decision" ? `/**choice**/ ${picked.choices[0]}
/**choice**/ ${picked.choices[1]}
/**choice**/ ${picked.choices[2]}
/**choice**/ Custom action` : ""}

/**scene_end**/`;
  }

  private getScenesForGenre(
    genre: string,
    name1: string,
    name2: string,
    uid1: string,
    uid2: string,
    mode: string
  ) {
    const defaultChoices = [
      "Stand your ground and confront the situation directly",
      "Take a step back and observe before acting",
      "Reach out and try to build trust first",
    ];

    const byGenre: Record<string, Array<{
      location: string;
      narrator: string;
      line1: string;
      line2: string;
      narrator2?: string;
      line3: string;
      choices: string[];
    }>> = {
      zombie: [
        {
          location: "Fortified Overpass",
          narrator: "The wind carried the distant groans of the undead. Somewhere below, a horde shambled through the ruins of what used to be a shopping district.",
          line1: "You made it. I was starting to think the checkpoint was compromised.",
          line2: "Don't get comfortable. We spotted a large pack moving north — they'll reach us in under an hour.",
          narrator2: "The tension in the air was as thick as the smoke rising from the collapsed buildings below.",
          line3: "Whatever you decide, decide fast. Time's the one thing we don't have.",
          choices: ["Reinforce the barricades and prepare to hold the line", "Evacuate north and try to flank around the horde", "Send a scout to assess the horde's exact size and direction"],
        },
        {
          location: "Abandoned Hospital Ward",
          narrator: "Fluorescent lights flickered overhead, casting jagged shadows across rows of rusted beds. Something had been here recently.",
          line1: "Medical supplies. The good stuff — antibiotics, not just painkillers. First time in months.",
          line2: "I found something else. Room 14. You need to see it before we load up.",
          line3: "I've been doing this long enough to know when something is wrong. That room felt wrong.",
          choices: ["Investigate Room 14 immediately", "Prioritize loading supplies first — then investigate", "Leave. Whatever's in that room isn't worth the risk"],
        },
      ],
      cultivation: [
        {
          location: "Spirit Vein Cave",
          narrator: "Spiritual energy pooled in visible currents along the cave walls, ancient formations of crystallized Qi that hummed with barely-restrained power.",
          line1: "You feel it, don't you? The vein is active. More active than any elder has seen in three centuries.",
          line2: "Active — and unstable. If someone attempts to absorb it without proper foundation, the backlash would be fatal.",
          narrator2: "The Qi shifted around them, drawn toward the newcomer like a tide pulled by an unseen moon.",
          line3: "Your spiritual root... it resonates with the vein. This is not coincidence. This was destined.",
          choices: ["Attempt to absorb the Qi — embrace the risk", "Ask the elder to supervise and guide the absorption", "Refuse and learn more about what this destined connection means"],
        },
        {
          location: "Black Mountain Peak",
          narrator: "The peak sat above the clouds, cold and silent. The Sect's testing grounds. Many had climbed. Few had returned unchanged.",
          line1: "The outer disciples fear this place. They should. The mountain tests what you truly are — not what you pretend to be.",
          line2: "Three who came before you this season failed the ascent. Their cultivation shattered. They cannot practice anymore.",
          line3: "The trial begins when you step past that line. Are you certain you understand what you're risking?",
          choices: ["Step forward — you've prepared for this", "Ask what exactly the trial tests for", "Study the previous failures first before proceeding"],
        },
      ],
      school: [
        {
          location: "Rooftop Garden",
          narrator: "The school rooftop was technically off-limits after 4pm. The lock on the door disagreed with that policy.",
          line1: "I figured you'd find this place eventually. Everyone who needs space ends up here.",
          line2: "The Student Council has been watching you since last week. Don't look surprised — they watch everyone interesting.",
          narrator2: "The city sprawled below them, indifferent and vast.",
          line3: "The question is: what are you going to do about it?",
          choices: ["Ask why the Student Council is interested", "Brush it off — play it cool and give nothing away", "Confront the student council president directly"],
        },
      ],
      cyberpunk: [
        {
          location: "Neon District Sublevel 7",
          narrator: "Rain hammered the corrugated rooftops of Sublevel 7. Down here, the corp towers were just a glow above the smog — a reminder of who owned the sky.",
          line1: "You're late. In this business, late gets you slotted.",
          line2: "The job changed. There's a new player — corp-side, deep cover. Everything we thought we knew about the target needs to be reprocessed.",
          narrator2: "The data chip on the table between them pulsed faintly, encrypted and waiting.",
          line3: "What you do next determines whether we walk out of this together or not at all.",
          choices: ["Plug in and review the new data immediately", "Demand to know who changed the job and why", "Walk away — the new variables make this too dangerous"],
        },
      ],
      fantasy: [
        {
          location: "Ruined Tower of Arath",
          narrator: "The tower had stood for eight hundred years. Tonight, something inside it had woken up.",
          line1: "The wards failed at midnight. Every ward — simultaneously. Nothing natural does that.",
          line2: "I've studied the old magic my entire career. What's inside this tower is older than the Kingdom, older than the Arcane Court, older than anything I was taught to fear.",
          narrator2: "Something shifted in the dark above them. Stone grinding against stone.",
          line3: "We have three choices. And none of them are good.",
          choices: ["Ascend the tower — face whatever woke up", "Seal the entrance and send word to the Arcane Court", "Find the original wardstone — break it completely and collapse the tower"],
        },
      ],
      romance: [
        {
          location: "Moonlit Rooftop",
          narrator: "The city looked almost forgiving from up here — all soft lights and quiet distance, none of the sharp edges of daylight.",
          line1: "I didn't think you'd actually show up.",
          line2: "Neither did I, honestly. And yet here we are.",
          narrator2: "A long silence. The kind that says more than words would.",
          line3: "I need to tell you something. Something I probably should have said before now.",
          choices: ["Listen — give them your full attention", "Stop them — say what you've been holding back first", "Say nothing. Let the silence do what words can't"],
        },
      ],
      horror: [
        {
          location: "Abandoned Asylum",
          narrator: "The asylum had been closed for thirty years. The records said it burned. The building said otherwise.",
          line1: "I've investigated a hundred sites like this. I've never felt anything like what's in there.",
          line2: "The accounts from the survivors were consistent. Too consistent. Identical phrasing, identical sequence of events — people who never met each other.",
          narrator2: "Something knocked. Three times. From inside a room that should have been empty.",
          line3: "If we go in, we don't split up. Not for any reason.",
          choices: ["Agree — proceed together, carefully", "Investigate the knocking room first", "Pull back — this needs more preparation"],
        },
      ],
      mafia: [
        {
          location: "Corleone's Back Room",
          narrator: "The back room of Corleone's smelled of cigar smoke and old money. The kind of meeting that didn't appear in any calendar.",
          line1: "You've been noticed. That's both good and dangerous, depending on what comes next.",
          line2: "Three families are watching this sit-down. What you say in the next five minutes echoes for years.",
          narrator2: "The silence in the room was deliberate. Weighted.",
          line3: "So. What do you want?",
          choices: ["Make a direct ask — be bold, be specific", "Show respect first — let them lead", "Lay your cards on the table — you know more than they think"],
        },
      ],
    };

    const genreScenes = byGenre[genre];
    if (genreScenes && genreScenes.length > 0) {
      return genreScenes;
    }

    // Fallback for genres not yet specified above
    return [
      {
        location: "A Place Between Stories",
        narrator: `The world around you settled into focus. ${name1} was the first to speak.`,
        line1: "You're not from here. I can always tell.",
        line2: "Nobody is, really. Not anymore.",
        narrator2: "Something in the air shifted.",
        line3: "The question isn't where you came from. It's what you're willing to do now that you're here.",
        choices: defaultChoices,
      },
    ];
  }

  async inferJSON(prompt: string): Promise<Record<string, unknown>> {
    const result = await this.infer({
      systemPrompt: "Output ONLY valid JSON. No explanation. No markdown.",
      userMessage: prompt,
    });
    try {
      const jsonMatch = result.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
    } catch {
      // ignore
    }
    return {};
  }
}

export const InferenceService = new InferenceServiceClass();
