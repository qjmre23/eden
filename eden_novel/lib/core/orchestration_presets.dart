/// Folder-qualified preset paths (under `presets/` in the asset bundle).
/// Edit this list to expand orchestration without hardcoding prompt text in Dart.
class OrchestrationPresets {
  OrchestrationPresets._();

  /// Core stack for every scene generation call.
  ///
  /// [PresetManager.stackPresets] skips missing files, so this list can grow
  /// without breaking builds when new `.preset` assets are added.
  static List<String> sceneStack(String genre) => [
        'orchestration/orchestration_core.preset',
        'orchestration/context_builder.preset',
        'orchestration/world_state_reader.preset',
        'orchestration/dynamic_event_trigger.preset',
        'orchestration/preset_stacking.preset',
        'memory/memory_retrieval.preset',
        'memory/relevant_memory_injection.preset',
        'memory/story_compression.preset',
        'memory/narrative_state_validation.preset',
        'memory/retrieval_query.preset',
        'environment/environment_generation.preset',
        'world/procedural_lore_expansion.preset',
        'world/dynamic_world_evolution.preset',
        'dialogue/multi_character_dialogue.preset',
        'dialogue/speaker_selection.preset',
        'interaction/group_conversation.preset',
        'interaction/passive_dialogue_mode.preset',
        'interaction/cinematic_mode.preset',
        'formatting/cinematic_scene_formatting.preset',
        'formatting/dialogue_realism.preset',
        'formatting/anti_ai_generic_dialogue.preset',
        'character/crowd_npc.preset',
        'character/emotional_continuity.preset',
        'character/character_metadata_expansion.preset',
        'chapter/narrative_pacing.preset',
        'pilot/pilot_mode_core.preset',
        'pilot/pilot_autopilot_decision.preset',
        'relationship/relationship_system.preset',
        'formatting/structured_output_formatting.preset',
        'formatting/parser_safety_rules.preset',
        'genre/${genre}_genre.preset',
        'genre/world_state_schema.preset',
      ];
}
