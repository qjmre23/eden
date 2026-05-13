$ErrorActionPreference = "Stop"
# Project root: parent of this scripts/ folder (eden_novel/)
$root = Split-Path -Parent $PSScriptRoot
$presetsRoot = Join-Path $root "presets"
$genresRoot = Join-Path (Join-Path $root "assets") "genres"

$presetHeader = @'
---
PRESET: {0}
PURPOSE: {1}
STATUS: EMPTY — paste your instructions here
---

'@

$folders = @{
  "genre" = @(
    "zombie_genre","cultivation_genre","school_genre","cyberpunk_genre","fantasy_genre","mafia_genre","romance_genre","horror_genre","detective_genre","space_scifi_genre","military_war_genre","apocalypse_genre","historical_genre","survival_genre","superpower_genre","isekai_genre","vampire_genre","slice_of_life_genre","thriller_genre","crime_noir_genre","genre_selection","genre_pack_validation","world_state_schema"
  )
  "progression" = @(
    "leveling_system","skill_tree","ai_skill_generation","progression_balance","stat_growth","hidden_evolution","point_allocation","rank_system","class_system","evolution_system","relationship_progression","reputation_progression","zombie_progression","school_progression","fantasy_progression","cyberpunk_progression","romance_progression","cultivation_progression","military_progression","isekai_progression","universal_progression_logic","progression_trigger_detection","hidden_progression_paths","procedural_skill_tree"
  )
  "ui" = @(
    "level_up_screen","skill_tree_ui","stat_allocation_ui","cinematic_overlay","messenger_bubble_ui","character_panel_ui","world_panel_ui","status_panel_ui","inventory_ui","chapter_history_ui","novel_select_ui","ask_eden_ui","skill_card_ui","progression_bar_ui","timeline_branch_ui","genre_picker_ui","model_setup_ui"
  )
  "combat" = @(
    "combat_scene","battle_flow","attack_sequence","tactical_moment","group_combat","boss_encounter","stealth_combat","magical_combat","cyberpunk_combat","zombie_combat","survival_combat","combat_outcome","injury_system"
  )
  "world" = @(
    "procedural_lore_expansion","dynamic_world_evolution","environment_generation","location_naming","world_state_persistence","faction_system","political_system","economy_currency","npc_schedule","world_event_generator","time_progression","disaster_event","war_state"
  )
  "character" = @(
    "character_metadata_expansion","emotional_continuity","relationship_update","character_introduction","character_exit_death","character_relationship_update","character_status_update","character_lore_generator","character_portrait_assignment","dynamic_character_creation","dynamic_label_generation","character_encyclopedia","character_uid_mapping","companion_system","villain_behavior","crowd_npc","mc_status"
  )
  "orchestration" = @(
    "orchestration_core","context_builder","token_optimization","world_state_reader","preset_stacking","event_scheduling","narrative_controller","scene_mode_selector","branch_tracker","output_validator","parser_repair","pilot_mode_controller","autopilot_decision_logic","level_up_trigger","skill_unlock_trigger"
  )
  "memory" = @(
    "story_compression","long_term_archive","memory_retrieval","relevant_memory_injection","retrieval_query","narrative_state_validation","prompt_boundary_protection","memory_conflict_resolver","context_window_budget","short_term_cache","chapter_state_snapshot"
  )
  "interaction" = @(
    "decision_mode","open_roleplay_mode","cinematic_mode","passive_dialogue_mode","combat_interaction","negotiation_interaction","romance_interaction","betrayal_moment","emotional_breakdown","flashback_scene","time_skip","villain_pov","group_conversation"
  )
  "formatting" = @(
    "structured_output_formatting","ui_tag_output","hidden_metadata_output","message_bubble_formatting","interaction_mode_output","button_choice_output","emotional_formatting","parser_safety_rules","anti_repetition","anti_ai_generic_dialogue","vulgar_mature_dialogue","dialogue_realism","cinematic_scene_formatting"
  )
  "ask_eden" = @(
    "ask_eden_core","ask_eden_lore_explanation","ask_eden_character_summary","ask_eden_timeline_explanation","ask_eden_relationship_analysis","ask_eden_event_recap","ask_eden_world_explanation","ask_eden_system_explainer"
  )
  "relationship" = @(
    "relationship_system","trust_system","romance_progression","rivalry_system","loyalty_system","faction_standing","relationship_panel","reputation_system","fear_system","hatred_tracking"
  )
  "environment" = @(
    "environment_generation","place_name_generator","location_consistency","isekai_environment","zombie_environment","school_environment","cultivation_environment","cyberpunk_environment","fantasy_environment","survival_environment","atmospheric_description"
  )
  "runtime" = @(
    "local_llm_runtime","sqlite_persistence","mongodb_sync","cloud_sync","sync_conflict_resolution","preset_versioning","offline_runtime","session_recovery","save_restore","genre_asset_loader","asset_pool_assignment","model_loader","model_inference_config"
  )
  "dialogue" = @(
    "multi_character_dialogue","speaker_selection","interruption_system","crowd_response","side_character_banter","companion_dialogue","antagonist_dialogue","whisper_system","internal_monologue","radio_chatter","negotiation_dialogue"
  )
  "pilot" = @(
    "pilot_mode_core","pilot_autopilot_decision","pilot_pause_triggers","pilot_cinematic_continuation","pilot_character_autonomy","pilot_narrative_coherence"
  )
  "chapter" = @(
    "chapter_generator","chapter_title","chapter_summary","chapter_bootstrap","story_initialization","chapter_continuation","narrative_pacing","arc_completion_detection","chapter_transition"
  )
  "timeline" = @(
    "story_replay","read_only_replay","divergent_replay","timeline_branching","timeline_override","alternate_reality","canon_continuity","story_consistency_checker"
  )
  "validation" = @(
    "output_validation","genre_pack_validation","world_state_validation","character_field_validation","metadata_integrity_check","schema_registry","malformed_output_repair"
  )
  "sync" = @(
    "sqlite_write","mongodb_mirror","cross_device_sync","conflict_resolution","backup_recovery","restore_history"
  )
  "asset" = @(
    "portrait_pool_loader","portrait_assignment_logic","genre_folder_scanner","random_portrait_selector","portrait_persistence","asset_integrity_check"
  )
  "status" = @(
    "user_status_panel","world_status_panel","inventory_update","quest_objective","achievement_system","faction_control","infection_system","survival_resource","school_reputation","gang_territory","cultivation_realm_progression","political_influence"
  )
}

$readme = @"
Place portrait images here (PNG format, portrait orientation recommended).
Images will be randomly assigned to matching character types in this genre.
"@

$genreMap = @{
  "zombie" = @("mc","female","male","enemies","bosses","npcs","soldiers","survivors","elites","companions","villains","faction_leaders","side_characters","scientists","doctors","infected","mutants","raiders","refugees","militia")
  "cultivation" = @("mc","female","male","enemies","bosses","npcs","elites","companions","villains","faction_leaders","side_characters","teachers","spirits","beasts","demons","angels","sect_elders","disciples","merchants","alchemists","array_masters")
  "school" = @("mc","female","male","npcs","companions","villains","side_characters","teachers","classmates","principals","club_members","rivals","bullies","love_interests","staff","parents","transfer_students")
  "cyberpunk" = @("mc","female","male","enemies","bosses","npcs","elites","companions","villains","faction_leaders","side_characters","hackers","officers","robots","corp_agents","netrunners","street_gangs","mercs","scientists")
  "fantasy" = @("mc","female","male","enemies","bosses","npcs","elites","companions","villains","faction_leaders","side_characters","spirits","beasts","demons","angels","nobles","merchants","mages","knights","priests","royalty","assassins","dragons")
  "mafia" = @("mc","female","male","enemies","bosses","npcs","companions","villains","faction_leaders","side_characters","gang_members","criminals","informants","enforcers","underbosses","police","lawyers","corrupt_officials")
  "romance" = @("mc","female","male","npcs","companions","side_characters","love_interests","rivals","family","friends","exes","mentors")
  "horror" = @("mc","female","male","enemies","bosses","npcs","companions","villains","side_characters","monsters","cultists","paranormal","investigators","victims","possessed")
  "detective" = @("mc","female","male","npcs","companions","villains","side_characters","detectives","criminals","suspects","witnesses","police","lawyers","informants","victims")
  "space_scifi" = @("mc","female","male","enemies","bosses","npcs","companions","villains","faction_leaders","side_characters","aliens","robots","scientists","officers","pilots","engineers","soldiers","diplomats","merchants")
  "military_war" = @("mc","female","male","enemies","bosses","npcs","companions","villains","faction_leaders","side_characters","soldiers","officers","generals","medics","snipers","civilians","spies","prisoners")
  "apocalypse" = @("mc","female","male","enemies","bosses","npcs","companions","villains","faction_leaders","side_characters","survivors","raiders","refugees","leaders","scientists","children","cultists")
  "historical" = @("mc","female","male","enemies","bosses","npcs","companions","villains","faction_leaders","side_characters","nobles","royalty","soldiers","merchants","priests","scholars","servants","assassins")
  "survival" = @("mc","female","male","enemies","bosses","npcs","companions","villains","side_characters","survivors","wildlife","traders","hunters","scouts","scientists")
  "superpower" = @("mc","female","male","enemies","bosses","npcs","companions","villains","faction_leaders","side_characters","heroes","antiheroes","organization_agents","scientists","civilians","trainers")
  "isekai" = @("mc","female","male","enemies","bosses","npcs","companions","villains","faction_leaders","side_characters","spirits","beasts","demons","angels","nobles","merchants","royalty","gods","heroes","guides","summoners")
  "vampire" = @("mc","female","male","enemies","bosses","npcs","companions","villains","faction_leaders","side_characters","vampires","hunters","thralls","nobles","werewolves","witches","humans","half_bloods")
  "slice_of_life" = @("mc","female","male","npcs","companions","side_characters","family","friends","coworkers","neighbors","love_interests","mentors","shopkeepers")
  "thriller" = @("mc","female","male","enemies","bosses","npcs","companions","villains","side_characters","agents","informants","targets","assassins","police","politicians","witnesses")
  "crime_noir" = @("mc","female","male","enemies","bosses","npcs","companions","villains","side_characters","detectives","criminals","lawyers","corrupt_officials","informants","femme_fatales","witnesses","victims")
}

foreach ($kv in $folders.GetEnumerator()) {
  $dir = Join-Path $presetsRoot $kv.Key
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  foreach ($name in $kv.Value) {
    $base = if ($name.EndsWith(".preset")) { $name } else { "$name.preset" }
    $path = Join-Path $dir $base
    $display = $base -replace '\.preset$',''
    $purpose = "Guidance bundle for $display in Eden Novel."
    $content = $presetHeader -f $display, $purpose
    Set-Content -LiteralPath $path -Value $content -Encoding utf8
  }
}

foreach ($g in $genreMap.GetEnumerator()) {
  foreach ($sub in $g.Value) {
    $d = Join-Path (Join-Path $genresRoot $g.Key) $sub
    New-Item -ItemType Directory -Force -Path $d | Out-Null
    Set-Content -LiteralPath (Join-Path $d "README.md") -Value $readme.Trim() -Encoding utf8
  }
}

$pngB64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
$pngBytes = [Convert]::FromBase64String($pngB64)
$ui = Join-Path (Join-Path $root "assets") "ui"
New-Item -ItemType Directory -Force -Path $ui | Out-Null
foreach ($n in @("placeholder_male.png","placeholder_female.png","placeholder_unknown.png")) {
  [IO.File]::WriteAllBytes((Join-Path $ui $n), $pngBytes)
}

$count = (Get-ChildItem -Path $presetsRoot -Recurse -Filter *.preset).Count
Write-Host "Preset files: $count"
Write-Host "Done."
