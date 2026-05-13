import 'dart:convert';

import '../database/database_helper.dart';
import 'memory_service.dart';
import 'model_service.dart';
import 'preset_manager.dart';
import 'world_state_service.dart';

/// Factual recap assistant — read-only; does not mutate story state here.
class AskEdenService {
  AskEdenService(
    this._model,
    this._memory,
    this._world,
    this._db,
    this._presets,
  );

  final ModelService _model;
  final MemoryService _memory;
  final WorldStateService _world;
  final DatabaseHelper _db;
  final PresetManager _presets;

  static const _presetStack = [
    'ask_eden/ask_eden_core.preset',
    'ask_eden/ask_eden_lore_explanation.preset',
    'ask_eden/ask_eden_character_summary.preset',
    'ask_eden/ask_eden_relationship_analysis.preset',
    'ask_eden/ask_eden_timeline_explanation.preset',
    'ask_eden/ask_eden_event_recap.preset',
    'ask_eden/ask_eden_world_explanation.preset',
    'ask_eden/ask_eden_system_explainer.preset',
  ];

  Future<String> answer({
    required String novelId,
    required String timelineId,
    required String question,
  }) async {
    if (!_model.isLoaded) {
      return 'Ask Eden requires the local model to be loaded (open Story first after model setup).';
    }
    final ws = await _world.load(novelId, timelineId);
    final summaries = await _memory.rankedSceneSummaries(
      novelId: novelId,
      timelineId: timelineId,
      worldHint: ws,
      outputLimit: 14,
      poolSize: 48,
    );
    final db = await _db.database;

    final chapters = await db.query(
      'chapters',
      columns: ['number', 'title', 'summary'],
      where: 'novel_id = ? AND timeline_id = ?',
      whereArgs: [novelId, timelineId],
      orderBy: 'number ASC',
      limit: 20,
    );
    final rels = await db.query(
      'character_relationships',
      where: 'novel_id = ?',
      whereArgs: [novelId],
      limit: 40,
    );
    final chars = await db.query(
      'characters',
      columns: ['uid', 'display_name', 'metadata_json', 'role_tag'],
      where: 'novel_id = ?',
      whereArgs: [novelId],
      limit: 48,
    );

    final presetBlock = _presets.stackPresets(_presetStack);
    final prompt = '''
$presetBlock

You are Ask Eden, a narrative assistant. Answer ONLY using the provided context.
Do not invent new plot events. If unknown, say you do not have that information.

World state (JSON): ${jsonEncode(ws)}
Ranked / salient scene summaries (local heuristic retrieval):
${summaries.join('\n---\n')}
Chapters (JSON): ${jsonEncode(chapters)}
Relationships (JSON): ${jsonEncode(rels)}
Characters (JSON): ${jsonEncode(chars)}

Question: $question
''';
    return _model.complete(prompt, maxTokens: 400);
  }
}
