import 'package:sqflite/sqflite.dart';
import 'package:uuid/uuid.dart';

import '../database/database_helper.dart';

class MemoryService {
  MemoryService(this._db);

  final DatabaseHelper _db;
  final _uuid = const Uuid();

  Future<void> addSceneSummary({
    required String novelId,
    required String timelineId,
    required String summary,
  }) async {
    final db = await _db.database;
    await db.insert('memories', {
      'id': _uuid.v4(),
      'novel_id': novelId,
      'timeline_id': timelineId,
      'kind': 'scene_summary',
      'content': summary,
      'created_at': DateTime.now().millisecondsSinceEpoch,
    });
  }

  /// Short lines derived from [character_relationships] for prompts / Ask Eden.
  Future<List<String>> relationshipSummaries({
    required String novelId,
    int limit = 12,
  }) async {
    final db = await _db.database;
    final rows = await db.query(
      'character_relationships',
      where: 'novel_id = ?',
      whereArgs: [novelId],
      orderBy: 'rowid DESC',
      limit: limit,
    );
    return rows
        .map(
          (e) =>
              '${e['char_a']}-${e['char_b']}: ${e['rel_type']} (${e['value']})',
        )
        .toList();
  }

  Future<List<String>> lastSceneSummaries({
    required String novelId,
    required String timelineId,
    int limit = 5,
  }) async {
    final db = await _db.database;
    final rows = await db.query(
      'memories',
      where: 'novel_id = ? AND timeline_id = ? AND kind = ?',
      whereArgs: [novelId, timelineId, 'scene_summary'],
      orderBy: 'created_at DESC',
      limit: limit,
    );
    return rows.map((e) => e['content']! as String).toList();
  }

  /// Heuristic “importance” ranking: overlap with world arc/location/emotion + recency + drama cues.
  /// No embeddings — local-only scoring suitable for on-device runtime.
  Future<List<String>> rankedSceneSummaries({
    required String novelId,
    required String timelineId,
    required Map<String, dynamic> worldHint,
    int outputLimit = 8,
    int poolSize = 40,
  }) async {
    final db = await _db.database;
    final rows = await db.query(
      'memories',
      where: 'novel_id = ? AND timeline_id = ? AND kind = ?',
      whereArgs: [novelId, timelineId, 'scene_summary'],
      orderBy: 'created_at DESC',
      limit: poolSize,
    );
    if (rows.isEmpty) return const [];
    final pool = rows.map((e) => e['content']! as String).toList();
    final hint = _hintText(worldHint);
    final hintTokens = _tokens(hint);
    final scored = <({String text, double score})>[];
    for (var i = 0; i < pool.length; i++) {
      final s = pool[i];
      final tks = _tokens(s);
      var overlap = 0.0;
      for (final t in tks) {
        if (t.length < 4) continue;
        if (hintTokens.contains(t)) overlap += 1;
      }
      final recency = (pool.length - i).toDouble();
      final drama = _dramaWeight(s);
      scored.add((
        text: s,
        score: overlap * 3.2 + recency * 1.15 + drama,
      ));
    }
    scored.sort((a, b) => b.score.compareTo(a.score));
    final out = <String>[];
    for (final e in scored) {
      if (out.length >= outputLimit) break;
      if (!out.contains(e.text)) out.add(e.text);
    }
    return out;
  }

  static String _hintText(Map<String, dynamic> w) {
    final keys = [
      'current_arc',
      'current_location',
      'emotional_state',
      'narrative_pacing',
      'genre',
      'weather',
      'time_of_day',
    ];
    final buf = StringBuffer();
    for (final k in keys) {
      buf.write(' ');
      buf.write(w[k]?.toString() ?? '');
    }
    return buf.toString().toLowerCase();
  }

  static Set<String> _tokens(String s) {
    final re = RegExp(r'[a-z0-9_]{4,}', caseSensitive: false);
    return re.allMatches(s).map((m) => m.group(0)!.toLowerCase()).toSet();
  }

  static double _dramaWeight(String s) {
    final l = s.toLowerCase();
    const hot = [
      'kill',
      'death',
      'betray',
      'love',
      'fear',
      'blood',
      'promise',
      'secret',
      'gun',
      'knife',
      'kiss',
      'traitor',
      'trust',
      'alone',
      'last',
    ];
    var w = 0.0;
    for (final h in hot) {
      if (l.contains(h)) w += 1.4;
    }
    return w;
  }
}
