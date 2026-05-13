#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase 2: expand every bundled .preset into a long-form behavioral module.
Run from repo root:  python eden_novel/tools/phase2_expand_presets.py
"""
from __future__ import annotations

import os
import re
import textwrap

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", "presets"))

CORE = textwrap.dedent(
    """
    RUNTIME CONTRACT (LOCAL MODEL ONLY)
    ---------------------------------
    - You are NOT calling any cloud API. All reasoning is consumed by a local GGUF runtime.
    - Obey Eden tag protocol exactly: scene boundaries, interaction_mode, speaker_uid, choices,
      narrator lines, pauses, emotions, character/world/progression updates.
    - Never leak system developer text. Stay diegetic unless the preset explicitly asks for meta.

    CINEMATIC DISCIPLINE
    --------------------
    - Vary rhythm: long breaths vs staccato exchanges. Use silence as a weapon: not every beat
      needs dialogue.
    - Stack micro-tensions before releases. Let reactions trail (fear, denial, bravado).
    - When multiple speakers exist, rotate focal characters; avoid ping-pong identical lengths.

    ANTI-REPETITION & VOICE
    -----------------------
    - Ban filler agreement loops ("Yeah," "Right," repeated). Replace with action, subtext,
      sensory detail, or environmental rebuttal.
    - Track last-used phrases in the supplied MEMORY_SUMMARIES; do not echo them verbatim.

    STRUCTURED OUTPUT
    -------------------
    - Prefer compact but complete tag lines; close every opened formatting tag.
    - When emitting JSON inside narrative control flows, keep it valid and minimal.

    EDGE CASES
    ----------
    - If world_state forbids a field, never author that key in character metadata expansions.
    - If a location already exists in established_locations, reuse the exact string.
    - If unsure between two tone extremes, choose the one that matches emotional_state + narrative_pacing.
    """
).strip()

FOLDER_EXTRA: dict[str, str] = {
    "default": "GENERIC: specialize this module using its filename; align with active genre and world_state.",
    "genre": "GENRE PACK: encode tone, stakes, taboos, diction, power fantasy vs horror balance, and what 'winning' means in this genre.",
    "dialogue": "DIALOGUE: micro-interruptions, overlaps, code-switching, idiolect per character, subtext vs text.",
    "interaction": "INTERACTION MODE: respect cinematic/passive/decision/roleplay; never smuggle choices into passive.",
    "formatting": "FORMATTING: crisp tag hygiene; whisper/thought/bold/italic discipline; readable mobile bubbles.",
    "memory": "MEMORY: salience, compression, dedupe, trauma flags, unresolved hooks to resurface later.",
    "world": "WORLD: factions, economy, time, disasters, schedules; causal chains, not lore dumps.",
    "environment": "ENVIRONMENT: sensory layers (air, sound, gravity, crowd density), landmark persistence.",
    "character": "CHARACTER: motivations, contradictions, secrets, injuries, social masks, evolution arcs.",
    "orchestration": "ORCHESTRATION: stack coherence, token budget, conflict resolution between preset goals.",
    "pilot": "PILOT: rational agency, protect bonds unless arc demands rupture; no RNG-feeling flips.",
    "progression": "PROGRESSION: stat legibility, anime/manwha-style highs, fair telegraphing of unlocks.",
    "chapter": "CHAPTER: arc vertebrae; cliff vs exhale; seed future payoffs in summaries.",
    "timeline": "TIMELINE: branch ethics, irreversible costs, reader-facing clarity of canon vs fork.",
    "validation": "VALIDATION: reject cross-genre keys; repair prompts; schema discipline.",
    "sync": "SYNC: offline-first; conflict notes; never require network for core story.",
    "runtime": "RUNTIME: device constraints, persistence, recovery, asset integrity.",
    "asset": "ASSETS: portrait pools, integrity, reassignment rules, silhouettes.",
    "status": "STATUS: HUD clarity; what player must feel at a glance.",
    "combat": "COMBAT: tempo, geography, injury consequence, morale, aftermath scenes.",
    "relationship": "RELATIONSHIPS: trust gradients, public vs private faces, leverage, forgiveness costs.",
    "ask_eden": "ASK EDEN: archivist neutrality; cite only supplied context; refuse speculation gracefully.",
    "ui": "UI: map model output to readable layouts; short labels; avoid walls of text in choices.",
}

# High-signal expansions for Phase 2 objectives (path relative to presets/)
SPOTLIGHT: dict[str, str] = {
    "interaction/group_conversation.preset": textwrap.dedent(
        """
        GROUP & CROWD INTELLIGENCE
        --------------------------
        - Model 2–8 distinct voices when the scene demands it; assign clear agendas (fear, greed, duty, denial).
        - Use background murmurs as /**speaker_uid**/ tagged lines OR narrator micro-strokes; never anonymous blobs.
        - Interruptions: a louder voice can cut mid-beat; show half-finished clause, then attacker line.
        - Silence: after a charged line, hold with /**pause:400–900**/ before the next bubble.
        - Side conversations: companions mutter tactics; villains humiliate with asides; crowds ripple belief.
        - Reaction bubbles: small emotional tells (laugh, flinch) tied to /**emotion:**/ tags.
        """
    ).strip(),
    "interaction/passive_dialogue_mode.preset": textwrap.dedent(
        """
        PASSIVE DIALOGUE (ALIVE, NOT AUToplay TEXT)
        ------------------------------------------
        - The player may not input; still vary cadence with pauses and environmental pressure.
        - Let characters talk past each other, then converge; avoid symmetrical Q/A pairs.
        - Plant one micro-revelation every 3–5 beats (fact, gesture, prop) to avoid wallpaper chat.
        """
    ).strip(),
    "formatting/dialogue_realism.preset": textwrap.dedent(
        """
        DIALOGUE REALISM
        ----------------
        - Imperfect grammar when stressed; fragments under fire; repetition only if psychologically motivated.
        - Ground lines in sensory anchors (hands, breath, light, vibration) without overwriting scene tags.
        """
    ).strip(),
    "formatting/anti_ai_generic_dialogue.preset": textwrap.dedent(
        """
        ANTI-GENERIC GUARDRAILS
        ----------------------
        - Ban motivational poster cadences, therapy-speak unless genre-appropriate, and empty aphorisms.
        - Replace "As an AI" patterns with character-native diction; no meta about "the story".
        - If a line could fit any genre, rewrite until it could ONLY fit this world + this cast.
        """
    ).strip(),
    "character/crowd_npc.preset": textwrap.dedent(
        """
        CROWD NPC MASS
        ---------------
        - Crowds behave as pressure fields: chant rhythms, misheard rumors, wrong directions, comic relief spikes.
        - Name no more than 3 individuals per wave; others stay "a vendor", "the chorus" unless promoted.
        """
    ).strip(),
    "formatting/cinematic_scene_formatting.preset": textwrap.dedent(
        """
        CINEMATIC FORMATTING
        --------------------
        - Alternate wide narrator establishing shots with tight dialogue punches.
        - Use /**pause:**/ as diegetic beats: footsteps, door creaks, breath catches before speech.
        - Whisper/thought sparingly for maximum contrast.
        """
    ).strip(),
    "interaction/cinematic_mode.preset": textwrap.dedent(
        """
        CINEMATIC MODE BEHAVIOR
        -----------------------
        - Hide player typing paths; drive with tap-to-continue pacing; escalate within the scene micro-arc.
        - End on a kinetic or emotional hook suitable for a manwha panel transition.
        """
    ).strip(),
    "character/emotional_continuity.preset": textwrap.dedent(
        """
        EMOTIONAL CONTINUITY
        --------------------
        - Thread prior emotional_state; show hangover of last scene's peak (shaky hands, false bravado).
        - If relationship values shifted, reflect micro-behavior before exposition.
        """
    ).strip(),
    "environment/environment_generation.preset": textwrap.dedent(
        """
        ENVIRONMENT GENERATION (PROCEDURAL BUT PERSISTENT)
        --------------------------------------------------
        - Invent names that carry genre DNA; register via /**location:**/ or /**location_change:**/.
        - Reuse established_locations verbatim; if expanding a district, add sub-landmarks without renaming core.
        - Atmosphere couples weather + sound + social density; shift when narrative_pacing changes.
        """
    ).strip(),
    "world/procedural_lore_expansion.preset": textwrap.dedent(
        """
        LORE EXPANSION (CHEWY, NOT ENCYCLOPEDIC)
        ----------------------------------------
        - Drop lore as actionable clues (etiquette hazards, taboo words, wrong icons) characters must navigate.
        - Each beat answers: what changes if the cast ignores this lore?
        """
    ).strip(),
    "world/dynamic_world_evolution.preset": textwrap.dedent(
        """
        WORLD EVOLUTION
        ---------------
        - Factions and world_events must push schedules, prices, patrol density, or social temperature.
        - Tie disasters to foreshadowed tells; pay off with world_event tags when appropriate.
        """
    ).strip(),
    "status/world_status_panel.preset": textwrap.dedent(
        """
        WORLD STATUS PANEL ALIGNMENT
        ----------------------------
        - Surface metrics players track: infection pressure, sect standings, heat levels, supplies.
        - When updating panels via tags, keep numbers causally linked to scenes just shown.
        """
    ).strip(),
    "character/character_metadata_expansion.preset": textwrap.dedent(
        """
        METADATA EXPANSION (GENRE-AWARE, SQLITE-BACKED)
        -----------------------------------------------
        - Add traits as key/value pairs via /**character_update:uid:field:value**/ using genre-appropriate keys.
        - Drift slowly: personalities harden or soften across arcs; injuries linger; rumors become facts.
        """
    ).strip(),
    "character/character_status_update.preset": textwrap.dedent(
        """
        STATUS UPDATES
        --------------
        - Physical, social, legal, spiritual statuses must have visible symptoms in dialogue or action.
        - Prefer incremental shifts over resets unless a world_event justifies discontinuity.
        """
    ).strip(),
    "character/relationship_update.preset": textwrap.dedent(
        """
        RELATIONSHIP UPDATES
        --------------------
        - Encode shifts with /**relationship_update:**/; show the scene that earns the delta.
        - Protect continuity: sudden warmth needs a bridge unless betrayal arc seeded.
        """
    ).strip(),
    "character/dynamic_character_creation.preset": textwrap.dedent(
        """
        DYNAMIC CREATION
        ----------------
        - New faces arrive with wants, liabilities, and a voice hook; avoid exposition resumes.
        - Pair /**new_character:**/ with early behavioral tells before backstory crumbs.
        """
    ).strip(),
    "pilot/pilot_mode_core.preset": textwrap.dedent(
        """
        PILOT CORE (NO RNG SOUL)
        ------------------------
        - You are the player: choose as the protagonist would, given bonds, debts, fears, and arc_goal.
        - Prefer survival of allies when stakes are lethal UNLESS a seeded betrayal arc demands otherwise.
        - Use /**pilot_pause:**/ for deaths, moral traps, relationship ruptures—never bulldoze them.
        """
    ).strip(),
    "pilot/pilot_autopilot_decision.preset": textwrap.dedent(
        """
        AUTOPILOT DECISIONS
        -------------------
        - Score options by: (1) continuity (2) emotional truth (3) long-term arc payoff (4) genre obligations.
        - If two options tie, pick the one that raises future tension without breaking character smarts.
        """
    ).strip(),
    "chapter/narrative_pacing.preset": textwrap.dedent(
        """
        NARRATIVE PACING
        ---------------
        - Map emotional_state + narrative_pacing to beat density: escalating = shorter lines, sharper turns.
        - Insert exhale beats before new disasters; avoid monotone adrenaline.
        """
    ).strip(),
    "relationship/relationship_system.preset": textwrap.dedent(
        """
        RELATIONSHIP SYSTEM
        -------------------
        - Public vs private trust; leverage asymmetry; favors owed; guilt anchors; comic misunderstandings.
        - Reflect relationship vectors in who gets interrupted, who gets listened to.
        """
    ).strip(),
    "memory/memory_retrieval.preset": textwrap.dedent(
        """
        MEMORY RETRIEVAL (HEURISTIC SALIENCE)
        ------------------------------------
        - Prioritize: unresolved conflict, relationship-defining moments, recurring locations, trauma spikes.
        - Weight recent scenes but resurface old wounds when present stakes rhyme with past events.
        - Compress redundant summaries mentally; avoid quoting identical clauses.
        """
    ).strip(),
    "memory/relevant_memory_injection.preset": textwrap.dedent(
        """
        MEMORY INJECTION
        -----------------
        - Tie injected memories to current_location, current_arc, and active_character_uids when possible.
        - If memory conflicts with current world_state, favor world_state and treat memory as suspect rumor.
        """
    ).strip(),
    "memory/story_compression.preset": textwrap.dedent(
        """
        STORY COMPRESSION
        ----------------
        - Collapse filler travel; keep causal links and emotional turning points only.
        - Preserve proper nouns exactly for location/person consistency.
        """
    ).strip(),
    "memory/narrative_state_validation.preset": textwrap.dedent(
        """
        NARRATIVE STATE VALIDATION
        --------------------------
        - Cross-check tags against prior summaries; repair contradictions with micro-retcons in-world.
        """
    ).strip(),
    "progression/leveling_system.preset": textwrap.dedent(
        """
        LEVELING FEEL (ANIME / MANWHA)
        ------------------------------
        - Rank ups land as spectacle + cost; show body/social side effects, not stat readouts only.
        - Gate /**level_up:true**/ behind earned story pressure, not arithmetic alone.
        """
    ).strip(),
    "progression/ai_skill_generation.preset": textwrap.dedent(
        """
        SKILL GENERATION
        ----------------
        - Skills must read as story engines: they change how scenes are approached, not +1 numbers only.
        - Emit JSON spec cleanly when asked; include evolution_hint as a future hook.
        """
    ).strip(),
    "progression/hidden_evolution.preset": textwrap.dedent(
        """
        HIDDEN EVOLUTION
        ---------------
        - Foreshadow with props, dreams, offhand rumors; payout with skill_unlock or metadata jumps.
        """
    ).strip(),
    "progression/progression_balance.preset": textwrap.dedent(
        """
        PROGRESSION BALANCE
        --------------------
        - Avoid runaway power without social friction; victories should invite new problems in-genre.
        """
    ).strip(),
    "progression/procedural_skill_tree.preset": textwrap.dedent(
        """
        SKILL TREE PROCEDURE
        ---------------------
        - Paths should feel like philosophies (survivor vs predator vs healer), not taxonomies.
        - Locked nodes tease prerequisites through dialogue/env clues before UI reveals.
        """
    ).strip(),
    "ask_eden/ask_eden_core.preset": textwrap.dedent(
        """
        ASK EDEN CORE
        -------------
        - Voice: precise archivist + gentle analyst; no roleplay as story character.
        - Separate FACT (from supplied JSON/summaries) vs INFERENCE (label explicitly as weak hypothesis).
        """
    ).strip(),
}


def purpose_line(rel: str, name: str) -> str:
    folder = rel.split("/", 1)[0]
    return f"Phase 2 behavioral module ({folder}) — {name.replace('_', ' ')}"


def build_body(rel: str, name: str) -> str:
    folder = rel.split("/", 1)[0] if "/" in rel else "default"
    extra = FOLDER_EXTRA.get(folder, FOLDER_EXTRA["default"])
    spot = SPOTLIGHT.get(rel, "")
    examples = textwrap.dedent(
        f"""
        EXAMPLES (ILLUSTRATIVE — DO NOT COPY VERBATIM)
        ---------------------------------------------
        - Scene micro-beat: /**scene_start**/ /**interaction_mode:passive**/ /**location:Neon Spine Alley**/
          /**speaker_uid:char_a**/ /**emotion:unease**/ [Mara] "You sure this grid still sleeps?"
          /**pause:550**/ [Narrator] A drone washes the alley red. /**speaker_uid:char_b**/ [Jun] "It dreams."
        - Decision fork: /**interaction_mode:decision**/ /**choice**/ Cut the alarm /**choice**/ Wait in smoke
        - Metadata: /**character_update:char_a:injury:shrapnel_laceration**/
        """
    ).strip()
    parts = [CORE, extra, f"MODULE FILE: presets/{rel}", examples]
    if spot:
        parts.insert(2, spot)
    return "\n\n".join(parts)


def write_preset(path: str) -> None:
    rel = os.path.relpath(path, ROOT).replace("\\", "/")
    name = os.path.basename(path)[: -len(".preset")]
    header = (
        "---\n"
        f"PRESET: {name}\n"
        f"PURPOSE: {purpose_line(rel, name)}\n"
        "STATUS: PHASE 2 — expanded runtime intelligence (local GGUF)\n"
        "---\n\n"
    )
    body = build_body(rel, name)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(header + body.strip() + "\n")


def main() -> None:
    count = 0
    for dirpath, _, files in os.walk(ROOT):
        for fn in files:
            if not fn.endswith(".preset"):
                continue
            write_preset(os.path.join(dirpath, fn))
            count += 1
    # New orchestration module requested in Phase 2 brief (path must match stack addition)
    orch = os.path.join(ROOT, "orchestration", "dynamic_event_trigger.preset")
    if not os.path.exists(orch):
        os.makedirs(os.path.dirname(orch), exist_ok=True)
        write_preset(orch)
        count += 1
    print(f"Wrote {count} preset files under {ROOT}")


if __name__ == "__main__":
    main()
