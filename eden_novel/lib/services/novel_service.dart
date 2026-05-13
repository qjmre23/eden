import 'dart:convert';

import 'package:sqflite/sqflite.dart';
import 'package:uuid/uuid.dart';

import '../core/utils.dart';
import '../database/database_helper.dart';
import 'world_state_service.dart';

class NovelService {
  NovelService(this._db);

  final DatabaseHelper _db;
  final _uuid = const Uuid();

  Future<List<Map<String, Object?>>> listNovels() async {
    final db = await _db.database;
    return db.query('novels', orderBy: 'created_at DESC');
  }

  Future<Map<String, Object?>> createNovel({
    required String title,
    required String genre,
    String? storySeed,
  }) async {
    final db = await _db.database;
    final id = 'novel_${_uuid.v4()}';
    final timelineId = 'timeline_${_uuid.v4()}';
    final now = DateTime.now().millisecondsSinceEpoch;
    await db.insert('novels', {
      'id': id,
      'title': title,
      'genre': genre,
      'story_seed': storySeed,
      'created_at': now,
      'active_timeline_id': timelineId,
    });
    await db.insert('timelines', {
      'id': timelineId,
      'novel_id': id,
      'parent_timeline_id': null,
      'name': 'Main',
      'forked_at_chapter': null,
      'created_at': now,
    });
    final ws = WorldStateService.defaultWorldState(
      genre: genre,
      novelId: id,
      timelineId: timelineId,
    );
    await db.insert('world_state', {
      'novel_id': id,
      'timeline_id': timelineId,
      'json': jsonEncode(ws),
      'updated_at': now,
    });
    await db.insert('inventory', {
      'novel_id': id,
      'json': '{"items":[],"currency":0}',
      'updated_at': now,
    });
    await _seedDefaultSkillTree(db, id, genre);
    return {'id': id, 'active_timeline_id': timelineId};
  }

  /// Two paths × three tiers — data-driven UI reads [skill_tree_nodes].
  Future<void> _seedDefaultSkillTree(
    Database db,
    String novelId,
    String genre,
  ) async {
    const pathNames = ['Primary Path', 'Secondary Path'];
    for (var p = 0; p < pathNames.length; p++) {
      String? parentId;
      for (var tier = 1; tier <= 3; tier++) {
        final id = _uuid.v4();
        final hidden = p == 1 && tier == 3;
        await db.insert('skill_tree_nodes', {
          'id': id,
          'novel_id': novelId,
          'parent_id': parentId,
          'skill_name': '${pathNames[p]} · tier $tier',
          'is_unlocked': tier == 1 ? 1 : 0,
          'is_hidden': hidden ? 1 : 0,
          'path_name': pathNames[p],
          'required_level': tier * 2,
          'required_skills_json': '[]',
          'genre': genre,
        });
        parentId = id;
      }
    }
  }

  /// Forks [active_timeline_id]: copies world JSON to a new timeline row and activates it.
  Future<String?> forkActiveTimeline({
    required String novelId,
    String branchName = 'Branch',
  }) async {
    final db = await _db.database;
    final novel = await getNovel(novelId);
    if (novel == null) return null;
    final oldTid = novel['active_timeline_id'] as String?;
    final genre = novel['genre'] as String? ?? 'zombie';
    if (oldTid == null) return null;
    final newTid = 'timeline_${_uuid.v4()}';
    final now = DateTime.now().millisecondsSinceEpoch;
    final wsRows = await db.query(
      'world_state',
      where: 'novel_id = ? AND timeline_id = ?',
      whereArgs: [novelId, oldTid],
      limit: 1,
    );
    final Map<String, dynamic> ws;
    if (wsRows.isEmpty) {
      ws = WorldStateService.defaultWorldState(
        genre: genre,
        novelId: novelId,
        timelineId: newTid,
      );
    } else {
      ws = safeJsonDecode(wsRows.first['json']! as String);
      ws['active_timeline_id'] = newTid;
      ws['active_novel_id'] = novelId;
    }
    await db.insert('timelines', {
      'id': newTid,
      'novel_id': novelId,
      'parent_timeline_id': oldTid,
      'name': branchName,
      'forked_at_chapter': null,
      'created_at': now,
    });
    await db.insert('world_state', {
      'novel_id': novelId,
      'timeline_id': newTid,
      'json': jsonEncode(ws),
      'updated_at': now,
    });
    await db.update(
      'novels',
      {'active_timeline_id': newTid},
      where: 'id = ?',
      whereArgs: [novelId],
    );
    return newTid;
  }

  Future<Map<String, Object?>?> getNovel(String id) async {
    final db = await _db.database;
    final rows =
        await db.query('novels', where: 'id = ?', whereArgs: [id], limit: 1);
    if (rows.isEmpty) return null;
    return rows.first;
  }
}
