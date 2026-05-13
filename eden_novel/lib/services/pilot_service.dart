import '../parsers/metadata_parser.dart';
import 'model_service.dart';
import 'world_state_service.dart';
import 'memory_service.dart';

/// Autopilot: always uses the local model (no [Random]) to pick a choice.
class PilotService {
  PilotService(
    this._model,
    this._world,
    this._memory,
  );

  final ModelService _model;
  final WorldStateService _world;
  final MemoryService _memory;

  Future<int> pickChoiceIndex({
    required String novelId,
    required String timelineId,
    required String genre,
    required List<String> choices,
    required String mcEmotionalState,
    required String arcGoal,
  }) async {
    if (choices.isEmpty) {
      return 0;
    }
    final ws = await _world.load(novelId, timelineId);
    final mem = await _memory.rankedSceneSummaries(
      novelId: novelId,
      timelineId: timelineId,
      worldHint: ws,
      outputLimit: 5,
      poolSize: 24,
    );
    final rel = await _memory.relationshipSummaries(novelId: novelId, limit: 8);
    final prompt = '''
You are Pilot Mode for a $genre interactive story.
Pick the single best choice index (0-based) from the list using story coherence.
Output ONLY JSON: { "index": <int> }

Genre: $genre
Ranked scene summaries: ${mem.join(' | ')}
Relationship snapshot: ${rel.join(' | ')}
World JSON keys: ${ws.keys.join(', ')}
MC emotional state: $mcEmotionalState
Arc goal: $arcGoal

Choices:
${choices.asMap().entries.map((e) => '${e.key}: ${e.value}').join('\n')}
''';
    final out = await _model.complete(prompt, maxTokens: 120);
    final j = MetadataParser.tryParseJsonObject(out);
    final idx = j['index'];
    if (idx is int && idx >= 0 && idx < choices.length) return idx;
    if (idx is num && idx >= 0 && idx < choices.length) return idx.toInt();
    final m = RegExp(r'"index"\s*:\s*(\d+)').firstMatch(out);
    if (m != null) {
      final parsed = int.tryParse(m.group(1)!);
      if (parsed != null &&
          parsed >= 0 &&
          parsed < choices.length) {
        return parsed;
      }
    }
    return 0;
  }
}
