import 'dart:convert';

import 'package:sqflite/sqflite.dart';

import '../core/utils.dart';
import '../database/database_helper.dart';

class WorldStateService {
  WorldStateService(this._db);

  final DatabaseHelper _db;

  static Map<String, dynamic> defaultWorldState({
    required String genre,
    required String novelId,
    required String timelineId,
  }) {
    return {
      'genre': genre,
      'active_novel_id': novelId,
      'active_timeline_id': timelineId,
      'current_chapter': 1,
      'current_scene': 1,
      'scene_count_since_chapter': 0,
      'current_location': 'loc_001',
      'current_arc': 'Opening arc',
      'time_of_day': 'Day',
      'day_number': 1,
      'weather': 'Clear',
      'allowed_fields': <String>[],
      'forbidden_fields': <String>[],
      'enabled_systems': ['leveling', 'relationships'],
      'established_locations': <String>[],
      'active_factions': <String>[],
      'world_events': <String>[],
      'emotional_state': 'neutral',
      'narrative_pacing': 'steady',
      'pilot_mode_active': false,
      'progression_state': {
        'current_level': 1,
        'current_rank': 'Bronze Rank I',
        'unspent_points': 0,
        'active_path': 'Core',
      },
      'active_character_uids': <String>[],
      'character_metadata_registry': <String, dynamic>{},
    };
  }

  Future<Map<String, dynamic>> load(
    String novelId,
    String timelineId,
  ) async {
    final db = await _db.database;
    final rows = await db.query(
      'world_state',
      where: 'novel_id = ? AND timeline_id = ?',
      whereArgs: [novelId, timelineId],
      limit: 1,
    );
    if (rows.isEmpty) {
      final novel = await db.query(
        'novels',
        columns: ['genre'],
        where: 'id = ?',
        whereArgs: [novelId],
        limit: 1,
      );
      final genre =
          novel.isEmpty ? 'zombie' : (novel.first['genre'] as String? ?? 'zombie');
      return defaultWorldState(
        genre: genre,
        novelId: novelId,
        timelineId: timelineId,
      );
    }
    final map = safeJsonDecode(rows.first['json']! as String);
    if (map['character_metadata_registry'] == null) {
      map['character_metadata_registry'] = <String, dynamic>{};
    }
    return map;
  }

  Future<void> save(
    String novelId,
    String timelineId,
    Map<String, dynamic> state,
  ) async {
    final db = await _db.database;
    await db.insert(
      'world_state',
      {
        'novel_id': novelId,
        'timeline_id': timelineId,
        'json': jsonEncode(state),
        'updated_at': DateTime.now().millisecondsSinceEpoch,
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }
}
